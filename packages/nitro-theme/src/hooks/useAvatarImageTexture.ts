/** Renders avatar figures (`AvatarImageWidget`, including its cropped mode) as shared Pixi textures. */
import { AvatarGenderType, AvatarScaleType, AvatarSetType, IAvatarImage } from '@nitrodevco/nitro-api';
import { GetAvatarRenderManager, TexturePool, TextureUtils } from '@nitrodevco/nitro-renderer';
import { RenderTexture, Texture } from 'pixi.js';
import { useSyncExternalStore } from 'react';

export interface AvatarImageTexture {
    texture: Texture | undefined;
    width: number;
    height: number;
    /** Drawn as the placeholder figure (`IAvatarImage.isPlaceholder`) while the figure's libraries download; redrawn when they land. */
    placeholder: boolean;
}

const EMPTY: AvatarImageTexture = { texture: undefined, width: 0, height: 0, placeholder: false };

interface AvatarRenderRequest {
    figure: string;
    /** Undefined draws the figure as given, without the gender's mandatory parts filled in (Flash's `null`). */
    gender: AvatarGenderType | undefined;
    headOnly: boolean;
    cropped: boolean;
    direction: number;
    scale: number;
}

interface AvatarRender {
    request: AvatarRenderRequest;
    result: AvatarImageTexture;
    avatarImage: IAvatarImage | undefined;
    reduced: RenderTexture | undefined;
    subscribers: Set<() => void>;
    disposed: boolean;
}

const renders = new Map<string, AvatarRender>();

const renderKey = ({ figure, gender, headOnly, cropped, direction, scale }: AvatarRenderRequest) => `${figure}|${gender}|${headOnly ? 1 : 0}|${cropped ? 1 : 0}|${direction}|${scale}`;

const releaseRender = (render: AvatarRender) => {
    if (render.reduced) TexturePool.releaseTexture(render.reduced);

    render.avatarImage?.dispose();
    render.avatarImage = undefined;
    render.reduced = undefined;
};

/** (Re)draws a render - on first use, and again whenever its libraries or effect finish loading. */
const drawRender = (key: string, render: AvatarRender) => {
    releaseRender(render);

    const { figure, gender, headOnly, cropped, direction, scale } = render.request;
    // The imager calls back when a download it started lands; the render is redrawn then, once
    // the current call has returned, and only while someone is still showing it.
    const redraw = () => queueMicrotask(() => {
        if (render.disposed) return;

        drawRender(key, render);

        for (const subscriber of render.subscribers) subscriber();
    });

    const avatarImage = GetAvatarRenderManager().createAvatarImage(figure, AvatarScaleType.Large, gender, { resetFigure: redraw }, { resetEffect: redraw });

    render.avatarImage = avatarImage;

    if (!avatarImage) {
        render.result = EMPTY;

        return;
    }

    const setType = headOnly ? AvatarSetType.Head : AvatarSetType.Full;

    avatarImage.setDirection(setType, direction);

    const full = cropped ? avatarImage.getCroppedImage(setType, false, 1) : avatarImage.getImage(setType, false, 1);

    render.reduced = (full && scale !== 1) ? TextureUtils.createReducedTexture(full, scale) : undefined;

    const texture = (scale !== 1) ? render.reduced : full;

    render.result = texture ? { texture, width: texture.width, height: texture.height, placeholder: avatarImage.isPlaceholder() } : EMPTY;
};

const subscribeRender = (request: AvatarRenderRequest, onChange: () => void) => {
    const key = renderKey(request);
    let render = renders.get(key);

    if (!render) {
        render = { request, result: EMPTY, avatarImage: undefined, reduced: undefined, subscribers: new Set(), disposed: false };
        renders.set(key, render);
        drawRender(key, render);
    }

    const current = render;

    current.subscribers.add(onChange);

    return () => {
        current.subscribers.delete(onChange);

        // Released a moment later, so a component that resubscribes at once (StrictMode's double
        // effect) keeps its render.
        queueMicrotask(() => {
            if (current.subscribers.size || current.disposed) return;

            current.disposed = true;
            renders.delete(key);
            releaseRender(current);
        });
    };
};

/**
 * Renders a figure and hands back the `IAvatarImage.getImage()` texture directly, with no read back
 * off the GPU.
 *
 * The `AvatarImage` owns that texture and its body-part cache, so it is disposed once nothing shows
 * the render; otherwise memory climbs with every figure change. Components showing the same figure
 * the same way share one render, counted by subscription.
 *
 * A `scale` other than 1 gives a reduced copy (`TextureUtils.createReducedTexture`, shrunk as Flash
 * does), also owned here. Stretching the sprite would drop pixel rows and look squashed.
 */
export const useAvatarImageTexture = (
    figure: string | undefined,
    gender: AvatarGenderType | undefined,
    { headOnly = false, cropped = false, direction = 0, scale = 1 }: { headOnly?: boolean; cropped?: boolean; direction?: number; scale?: number } = {},
): AvatarImageTexture => {
    const subscribe = (onChange: () => void) => (figure ? subscribeRender({ figure, gender, headOnly, cropped, direction, scale }, onChange) : () => {});

    // Nothing is drawn by reading: the first render shows nothing until the subscription has drawn it.
    const getSnapshot = () => (figure ? (renders.get(renderKey({ figure, gender, headOnly, cropped, direction, scale }))?.result ?? EMPTY) : EMPTY);

    return useSyncExternalStore(subscribe, getSnapshot);
};
