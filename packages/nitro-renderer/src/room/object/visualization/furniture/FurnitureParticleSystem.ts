import {
    type IAdvancedMap,
    type IGraphicAsset,
    type IParticleSystem,
    type IRoomObjectSprite,
    RoomGeometryScaleType,
    Vector3d,
} from '@nitrodevco/nitro-api';
import { AdvancedMap } from '@nitrodevco/nitro-api';
import { Container, Sprite, Texture } from 'pixi.js';

import { ExtendedSprite, TextureUtils } from '../../../../utils';
import { AnimatedFurnitureVisualization } from './AnimatedFurnitureVisualization';
import { FurnitureParticleSystemEmitter } from './FurnitureParticleSystemEmitter';

/**
 * Port of Flash `FurnitureParticleSystem`: a furniture's particles, drawn onto the sprite of its
 * canvas layer. Every frame the canvas is filled with `bgColor` - or, with a `blend` under 1, has it
 * drawn over at that alpha, which leaves the frames before to fade out as trails - and the
 * particles go on top, at whole pixels.
 */
export class FurnitureParticleSystem {
    private _emitters: IAdvancedMap<number, FurnitureParticleSystemEmitter> = new AdvancedMap();
    private _visualization: AnimatedFurnitureVisualization;
    private _size: RoomGeometryScaleType;
    private _canvasId: number = -1;
    private _offsetY: number = 0;
    private _currentEmitter: FurnitureParticleSystemEmitter | undefined = undefined;
    private _canvasTexture: Texture | undefined = undefined;
    private _roomSprite: IRoomObjectSprite | undefined = undefined;
    private _hasIgnited: boolean = false;
    private _centerX: number = 0;
    private _centerY: number = 0;
    private _scaleMultiplier: number = 1;
    private _blend: number = 1;
    /** `0xAARRGGBB`. Opaque black adds nothing on an `ADD` layer, which is what Habbo's fireworks draw on. */
    private _bgColor: number = 0xFF000000;
    /** Draws nothing: a render of it only clears. */
    private _emptyLayer: Container = new Container();
    /** `bgColor` over the whole canvas at `blend`, under the particles: what Flash draws from a second bitmap through a colour transform. */
    private _fadeSprite: Sprite = new Sprite(Texture.WHITE);
    /**
     * One pooled sprite per live particle, drawn into the canvas in a single render pass a frame.
     * Drawing each particle with its own render (and a fade filter on top) cost a gift's 150-particle
     * burst ~150 render passes a frame.
     */
    private _particleLayer: Container = new Container();
    private _particleSprites: Sprite[] = [];
    /** Frames drawn since the last particle went (`trailFrames`). */
    private _framesSinceLast: number = 0;
    /** Nitro's own: nothing on the canvas changes any more, so it is not drawn again (Flash fills it for good). */
    private _isDone: boolean = false;

    constructor(visualization: AnimatedFurnitureVisualization) {
        this._visualization = visualization;
        this._particleLayer.addChild(this._fadeSprite);
    }

    public dispose(): void {
        for (const emitter of this._emitters.getValues()) emitter.dispose();

        this._emitters.reset();

        this.destroyCanvas();

        this._emptyLayer.destroy();
        this._particleLayer.destroy({ children: true });
        this._particleSprites = [];
    }

    /**
     * Frees the canvas, source and all: a plain `destroy()` kept the source - a room-sized render
     * target - alive on every resize, zoom and removal. The room sprite lets go of it first, as a
     * texture whose source is gone cannot be drawn.
     */
    private destroyCanvas(): void {
        if (!this._canvasTexture) return;

        if (this._roomSprite && (this._roomSprite.texture === this._canvasTexture)) this._roomSprite.texture = Texture.EMPTY;

        TextureUtils.destroyTexture(this._canvasTexture);

        this._canvasTexture = undefined;
    }

    public reset(): void {
        if (this._currentEmitter) this._currentEmitter.reset();

        this._currentEmitter = undefined;
        this._hasIgnited = false;
        this._framesSinceLast = 0;
        this._isDone = false;

        this.updateCanvas();
    }

    public setAnimation(id: number): void {
        if (this._currentEmitter) this._currentEmitter.reset();

        this._currentEmitter = this._emitters.getValue(id);
        this._hasIgnited = false;
        this._framesSinceLast = 0;
        this._isDone = false;

        this.updateCanvas();
    }

    private updateCanvas(): void {
        if (!this._currentEmitter || this._canvasId < 0) return;

        this._roomSprite = this._visualization.getSprite(this._canvasId);

        if (this._roomSprite && this._roomSprite.texture) {
            if (this._roomSprite.width <= 1 || this._roomSprite.height <= 1) return;

            if (
                this._canvasTexture
                && (this._canvasTexture.width !== this._roomSprite.width
                    || this._canvasTexture.height !== this._roomSprite.height)
            ) {
                this.destroyCanvas();
            }

            if (!this._canvasTexture) this._canvasTexture = TextureUtils.createRenderTexture(this._roomSprite.width, this._roomSprite.height);

            this.fillCanvas(this._bgColor);

            this._centerX = -this._roomSprite.offsetX;
            this._centerY = -this._roomSprite.offsetY;

            if (this._canvasTexture) this._roomSprite.texture = this._canvasTexture;
        }
    }

    public getLayerYOffset(scale: RoomGeometryScaleType, direction: number, layerId: number): number {
        if (this._currentEmitter && this._currentEmitter.roomObjectSpriteId === layerId) {
            return Math.trunc(this._currentEmitter.y * this._scaleMultiplier);
        }

        return 0;
    }

    public controlsSprite(k: number): boolean {
        if (this._currentEmitter) return this._currentEmitter.roomObjectSpriteId == k;

        return false;
    }

    public updateSprites(): void {
        if (!this._currentEmitter || !this._roomSprite) return;

        if (this._canvasTexture && this._roomSprite.texture !== this._canvasTexture) {
            this._roomSprite.texture = this._canvasTexture;
        }

        if (this._hasIgnited) {
            if (this._currentEmitter.roomObjectSpriteId >= 0) {
                const sprite = this._visualization.getSprite(this._currentEmitter.roomObjectSpriteId);
                if (sprite) sprite.visible = false;
            }
        }
    }

    private getParticleSprite(index: number): Sprite {
        let sprite = this._particleSprites[index];

        if (!sprite) {
            sprite = new Sprite(Texture.EMPTY);

            this._particleSprites.push(sprite);
            this._particleLayer.addChild(sprite);
        }

        return sprite;
    }

    public updateAnimation(): void {
        if (!this._currentEmitter || !this._roomSprite || this._isDone) return;

        const k = 10;

        if (!this._hasIgnited && this._currentEmitter.hasIgnited) this._hasIgnited = true;

        const offsetY = Math.trunc(this._offsetY * this._scaleMultiplier);

        this._currentEmitter.update();

        if (this._hasIgnited) {
            if (this._currentEmitter.roomObjectSpriteId >= 0) {
                const sprite = this._visualization.getSprite(this._currentEmitter.roomObjectSpriteId);
                if (sprite) sprite.visible = false;
            }

            if (!this._canvasTexture) this.updateCanvas();

            const particles = this._currentEmitter.particles;

            for (let i = 0; i < particles.length; i++) {
                const particle = particles[i];
                // Flash keeps both in an `int`.
                const tx = Math.trunc(this._centerX + (((particle.x - particle.z) * k) / 10) * this._scaleMultiplier);
                const ty = Math.trunc(
                    this._centerY
                    - offsetY
                    + (((particle.y + (particle.x + particle.z) / 2) * k) / 10) * this._scaleMultiplier,
                );
                const asset = particle.getAsset();
                const sprite = this.getParticleSprite(i);

                if (asset) {
                    sprite.visible = !!asset.texture;
                    sprite.texture = asset.texture ?? Texture.EMPTY;
                    sprite.scale.set(1);
                    sprite.position.set(tx + asset.offsetX, ty + asset.offsetY);
                    // The fade is Flash's alpha-only colour transform: on one sprite that is its alpha.
                    sprite.alpha = (particle.fade && particle.alphaMultiplier < 1) ? particle.alphaMultiplier : 1;
                } else {
                    // With no image to show, a particle is a white point of 2 x 2 pixels, which never fades.
                    sprite.visible = true;
                    sprite.texture = Texture.WHITE;
                    sprite.scale.set(2);
                    sprite.position.set(tx - 1, ty - 1);
                    sprite.alpha = 1;
                }
            }

            for (let i = particles.length; i < this._particleSprites.length; i++) this._particleSprites[i].visible = false;

            this.drawCanvas();

            // A burst can die out before the next one, so no particles is not the end until the last is out.
            if (!particles.length && this._currentEmitter.hasReleasedAll) this.finishTrails();
        }
    }

    /** The background - filled, or drawn over the last frame at `blend` - and every particle, in the one pass. */
    private drawCanvas(): void {
        if (!this._canvasTexture) return;

        const fills = this._blend === 1;

        this._fadeSprite.visible = !fills;

        if (!fills) {
            this._fadeSprite.setSize(this._canvasTexture.width, this._canvasTexture.height);
            this._fadeSprite.tint = this._bgColor & 0xFFFFFF;
            this._fadeSprite.alpha = this.fadeAlpha;
        }

        TextureUtils.writeToTexture(this._particleLayer, this._canvasTexture, fills, undefined, FurnitureParticleSystem.clearColorOf(this._bgColor));
        ExtendedSprite.removeHitmap(this._canvasTexture.source);
    }

    private fillCanvas(color: number): void {
        if (!this._canvasTexture) return;

        TextureUtils.writeToTexture(this._emptyLayer, this._canvasTexture, true, undefined, FurnitureParticleSystem.clearColorOf(color));
        ExtendedSprite.removeHitmap(this._canvasTexture.source);
    }

    /** `0xAARRGGBB` as Pixi clears with it: 0 to 1, premultiplied. */
    private static clearColorOf(color: number): [ number, number, number, number ] {
        const alpha = (color >>> 24) / 255;

        return [ (((color >> 16) & 0xFF) / 255) * alpha, (((color >> 8) & 0xFF) / 255) * alpha, ((color & 0xFF) / 255) * alpha, alpha ];
    }

    /** How much of the background each frame lays over the one before; nothing of a clear one. */
    private get fadeAlpha(): number {
        return Math.max(this._blend, 0) * ((this._bgColor >>> 24) / 255);
    }

    /**
     * The particles are over: a filled canvas is empty already, trails still take some frames to go
     * under half a colour step. The canvas is then filled once, as its 8-bit colours can stop fading
     * a step or two short. Trails under a clear background never fade, and stay as they are.
     */
    private finishTrails(): void {
        if ((this._blend !== 1) && (this.fadeAlpha > 0)) {
            const trailFrames = (this.fadeAlpha < 1) ? Math.ceil(Math.log(1 / 512) / Math.log(1 - this.fadeAlpha)) : 0;

            if (this._framesSinceLast++ < trailFrames) return;

            this.fillCanvas((0xFF000000 | this._bgColor) >>> 0);
        }

        this._isDone = true;
    }

    public parseData(particleSystem: IParticleSystem): void {
        this._size = particleSystem.size;
        this._canvasId = particleSystem.canvasId !== undefined ? particleSystem.canvasId : -1;
        this._offsetY = particleSystem.offsetY !== undefined ? particleSystem.offsetY : 10;
        this._scaleMultiplier = this._size / 64;
        this._blend = particleSystem.blend !== undefined ? particleSystem.blend : 1;
        this._blend = Math.min(this._blend, 1);

        // A colour written without its alpha (the presents' `ffffff`) is a clear one, as in Flash.
        this._bgColor = particleSystem.bgColor !== undefined ? ((parseInt(particleSystem.bgColor, 16) || 0) >>> 0) : 0xFF000000;

        if (!particleSystem.emitters || !particleSystem.emitters.length) return;

        for (const emitter of particleSystem.emitters) {
            const emitterId = emitter.id;

            if (emitterId === undefined) continue;

            const emitterName = emitter.name;
            const emitterSpriteId = emitter.spriteId;
            const particleEmitter = new FurnitureParticleSystemEmitter(emitterName, emitterSpriteId);

            this._emitters.add(emitterId, particleEmitter);

            if (emitter.particles && emitter.particles.length > 0)
                for (const particle of emitter.particles) {
                    const lifeTime = particle.lifeTime ?? 0;
                    const isEmitter = particle.isEmitter ?? false;
                    const fade = particle.fade ?? false;
                    const frames: (IGraphicAsset | undefined)[] = [];

                    if (particle.frames && particle.frames.length > 0)
                        // A name with no asset keeps its turn, as in Flash: the particle is a point then.
                        for (const name of particle.frames) frames.push(this._visualization.asset?.getAsset(name));

                    particleEmitter.configureParticle(lifeTime, isEmitter, frames, fade);
                }

            particleEmitter.setup(
                emitter.maxNumParticles ?? 0,
                emitter.particlesPerFrame ?? 0,
                emitter.simulation?.force ?? 0,
                new Vector3d(0, emitter.simulation?.direction ?? 0, 0),
                emitter.simulation?.gravity ?? 0,
                emitter.simulation?.airFriction ?? 0,
                emitter.simulation?.shape ?? '',
                emitter.simulation?.energy ?? 0,
                emitter.fuseTime ?? 0,
                emitter.burstPulse ?? 1,
            );
        }
    }

    public copyStateFrom(particleSystem: FurnitureParticleSystem): void {
        let emitterId = 0;

        if (particleSystem._emitters && particleSystem._currentEmitter) {
            const key = particleSystem._emitters.getKey(
                particleSystem._emitters.getValues().indexOf(particleSystem._currentEmitter),
            );

            if (key !== undefined) emitterId = key;
        }

        this.setAnimation(emitterId);

        if (this._currentEmitter && particleSystem._currentEmitter)
            this._currentEmitter.copyStateFrom(particleSystem._currentEmitter, particleSystem._size / this._size);

        this.destroyCanvas();
    }
}
