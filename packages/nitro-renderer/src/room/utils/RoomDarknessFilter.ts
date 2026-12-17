import { defaultFilterVert, Filter, GlProgram, GpuProgram, Texture, TextureSource, UniformGroup } from 'pixi.js';

/** Where the light is and how it falls off: what build 140's `UnknownClass_6a3629.unk_ddf874` draws its gradient from. */
export interface RoomDarknessLight {
    x: number;
    y: number;
    radiusX: number;
    radiusY: number;
    /** Of 255: how far out the light is still whole. */
    innerRatio: number;
}

const FRAGMENT = `
precision highp float;
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform sampler2D uSilhouettes;
uniform vec4 uInputSize;
uniform vec4 uOutputFrame;
uniform vec4 uLight;
uniform vec4 uShape;

void main()
{
    vec2 position = vTextureCoord * uInputSize.xy + uOutputFrame.xy;
    float dark = 1.0;

    if (uLight.z > 0.0 && uLight.w > 0.0) {
        float progress = clamp((length((position - uLight.xy) / uLight.zw) * 255.0 - uShape.x) / (255.0 - uShape.x), 0.0, 1.0);

        dark = progress * progress * progress * (progress * (progress * 6.0 - 15.0) + 10.0);
        dark = min(dark, 1.0 - texture(uSilhouettes, position / uShape.zw).r * uShape.y);
    }

    finalColor = vec4(0.0, 0.0, 0.0, dark * texture(uTexture, vTextureCoord).a);
}
`;

const WGSL = `
struct GlobalFilterUniforms {
    uInputSize: vec4<f32>,
    uInputPixel: vec4<f32>,
    uInputClamp: vec4<f32>,
    uOutputFrame: vec4<f32>,
    uGlobalFrame: vec4<f32>,
    uOutputTexture: vec4<f32>,
};

struct DarknessUniforms {
    uLight: vec4<f32>,
    uShape: vec4<f32>,
};

@group(0) @binding(0) var<uniform> gfu: GlobalFilterUniforms;
@group(0) @binding(1) var uTexture: texture_2d<f32>;
@group(0) @binding(2) var uSampler: sampler;
@group(1) @binding(0) var<uniform> darknessUniforms: DarknessUniforms;
@group(1) @binding(1) var uSilhouettes: texture_2d<f32>;
@group(1) @binding(2) var uSilhouettesSampler: sampler;

struct VSOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) uv: vec2<f32>,
};

@vertex
fn mainVertex(@location(0) aPosition: vec2<f32>) -> VSOutput {
    var position = aPosition * gfu.uOutputFrame.zw + gfu.uOutputFrame.xy;

    position.x = position.x * (2.0 / gfu.uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * gfu.uOutputTexture.z / gfu.uOutputTexture.y) - gfu.uOutputTexture.z;

    return VSOutput(vec4<f32>(position, 0.0, 1.0), aPosition * (gfu.uOutputFrame.zw * gfu.uInputSize.zw));
}

@fragment
fn mainFragment(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let position = uv * gfu.uInputSize.xy + gfu.uOutputFrame.xy;
    let light = darknessUniforms.uLight;
    let shape = darknessUniforms.uShape;
    let silhouette = textureSample(uSilhouettes, uSilhouettesSampler, position / shape.zw).r * shape.y;
    let opacity = textureSample(uTexture, uSampler, uv).a;
    var dark = 1.0;

    if (light.z > 0.0 && light.w > 0.0) {
        let progress = clamp((length((position - light.xy) / light.zw) * 255.0 - shape.x) / (255.0 - shape.x), 0.0, 1.0);

        dark = min(progress * progress * progress * (progress * (progress * 6.0 - 15.0) + 10.0), 1.0 - silhouette);
    }

    return vec4<f32>(0.0, 0.0, 0.0, dark * opacity);
}
`;

/**
 * The darkness of build 140's cinematic camera (`UnknownClass_6a3629.unk_ddf874` and `unk_5601e3`) as
 * a filter on a rectangle over the room: black but for an elliptical light with a smootherstep edge,
 * and but for the silhouettes of the lit objects (`RoomSilhouetteMask`), each as light as it was
 * drawn - the lighter of the two wherever both fall. The opacity is the rectangle's own.
 */
export class RoomDarknessFilter extends Filter {
    private readonly _uniforms: { uLight: Float32Array; uShape: Float32Array };

    constructor() {
        const darknessUniforms = new UniformGroup({
            uLight: { value: new Float32Array(4), type: 'vec4<f32>' },
            uShape: { value: new Float32Array([ 0, 0, 1, 1 ]), type: 'vec4<f32>' },
        });

        super({
            glProgram: GlProgram.from({ vertex: defaultFilterVert, fragment: FRAGMENT, name: 'room-darkness-filter' }),
            gpuProgram: GpuProgram.from({
                vertex: { source: WGSL, entryPoint: 'mainVertex' },
                fragment: { source: WGSL, entryPoint: 'mainFragment' },
            }),
            resources: {
                darknessUniforms,
                uSilhouettes: Texture.EMPTY.source,
                uSilhouettesSampler: Texture.EMPTY.source.style,
            },
        });

        this._uniforms = darknessUniforms.uniforms;
    }

    /** No light is all dark. `silhouettes` is as large as the view, in view pixels from its corner. */
    public setLight(light: RoomDarknessLight | undefined, width: number, height: number, silhouettes?: Texture): void {
        this._uniforms.uLight.set(light ? [ light.x, light.y, light.radiusX, light.radiusY ] : [ 0, 0, 0, 0 ]);
        // At 254 the edge is a single step of the 255: the gradient's last two stops.
        this._uniforms.uShape.set([ Math.min(254, Math.round(light?.innerRatio ?? 0)), silhouettes ? 1 : 0, Math.max(1, width), Math.max(1, height) ]);
        this.setSilhouettes((silhouettes ?? Texture.EMPTY).source);
    }

    /** Lets go of the silhouettes before their texture is destroyed. */
    public clearSilhouettes(): void {
        this._uniforms.uShape[1] = 0;
        this.setSilhouettes(Texture.EMPTY.source);
    }

    private setSilhouettes(source: TextureSource): void {
        if (this.resources.uSilhouettes === source) return;

        this.resources.uSilhouettes = source;
        this.resources.uSilhouettesSampler = source.style;
    }
}
