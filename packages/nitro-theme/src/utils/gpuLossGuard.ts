/**
 * Handles the client renderer losing the GPU (a lost WebGPU device or WebGL context).
 *
 * Pixi restores either and re-creates buffers, textures and pipelines, but what was only drawn on
 * the GPU (render textures: room planes, avatars, generated text and icons) comes back empty and is
 * never redrawn, so the room is black. Under WebGPU, frames drawn on the lost device throw on the
 * first new buffer, which stops the shared ticker for good; after repeated crashes no adapter
 * returns at all.
 *
 * So from device loss until `contextChange` brings a new one, `render` does nothing and the ticker
 * keeps running. A lost WebGL context's calls do not throw. Each loss calls `onLost`, for the app to
 * start again, with what the browser said and the GPU name read at install, as a lost context
 * answers nothing.
 */
import { Renderer, RendererType, WebGLRenderer, WebGPURenderer } from 'pixi.js';

/** The reason is `unknown` or `destroyed` under WebGPU. */
export type GpuLoss = { gpu?: string; reason?: string; message?: string };

/** From `WEBGL_debug_renderer_info`, else the browser's name. */
const glGpuName = (gl: WebGLRenderingContext | WebGL2RenderingContext): string | undefined => {
    try {
        const info = gl.getExtension('WEBGL_debug_renderer_info');

        return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '') || undefined;
    } catch {
        return undefined;
    }
};

/** As far as the browser says. */
const gpuAdapterName = (adapter: GPUAdapter | undefined): string | undefined => {
    const info = adapter?.info;

    return info ? ([ info.vendor, info.architecture, info.device, info.description ].filter(Boolean).join(' ') || undefined) : undefined;
};

export const guardGpuLoss = (renderer: Renderer, onLost?: (loss: GpuLoss) => void): void => {
    const report = (loss: GpuLoss) => onLost?.(loss);

    if (Number(renderer.type) === Number(RendererType.WEBGL)) {
        const glRenderer = renderer as WebGLRenderer;
        const canvas = glRenderer.canvas;
        const gpu = glGpuName(glRenderer.gl);
        const handleContextLost = (event: Event) => {
            // A requested loss, which Pixi restores at once.
            if ((glRenderer.context as unknown as { _contextLossForced?: boolean })._contextLossForced) return;

            report({ gpu, message: (event as WebGLContextEvent).statusMessage || undefined });
        };

        canvas.addEventListener('webglcontextlost', handleContextLost);
        // Pixi's own destroy loses the context too.
        glRenderer.runners.destroy.add({ destroy: () => canvas.removeEventListener('webglcontextlost', handleContextLost) });

        return;
    }

    if (Number(renderer.type) !== Number(RendererType.WEBGPU)) return;

    const gpuRenderer = renderer as WebGPURenderer;
    let lost = false;
    let gpu = gpuAdapterName(gpuRenderer.gpu.adapter);

    const watch = (device: GPUDevice) => {
        void device.lost.then((info) => {
            // The renderer destroyed its own device (`GpuDeviceSystem.destroy` clears `gpu`).
            if (!(gpuRenderer.device as unknown as { gpu?: unknown }).gpu) return;
            // A device lost after Pixi had already moved on to a new one.
            if (gpuRenderer.gpu?.device !== device) return;

            lost = true;
            report({ gpu, reason: info.reason, message: info.message || undefined });
        });
    };

    watch(gpuRenderer.gpu.device);

    // After Pixi's own systems: they took the new device first.
    gpuRenderer.runners.contextChange.add({
        contextChange: (context: { adapter: GPUAdapter; device: GPUDevice }) => {
            lost = false;
            gpu = gpuAdapterName(context.adapter);
            watch(context.device);
        },
    });

    const render = gpuRenderer.render.bind(gpuRenderer);

    gpuRenderer.render = ((...args: Parameters<WebGPURenderer['render']>) => {
        if (lost) return;

        return render(...args);
    }) as WebGPURenderer['render'];
};
