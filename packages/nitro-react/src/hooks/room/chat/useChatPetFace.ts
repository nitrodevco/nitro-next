import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetAssetManager, PetFigureData, renderPetFigureTexture } from '@nitrodevco/nitro-renderer';
import { renderChatPetFace } from '@nitrodevco/nitro-theme/chat';
import { Texture } from 'pixi.js';
import { useLayoutEffect, useSyncExternalStore } from 'react';

import { useRoom } from '#base/context/room';
import { destroyOwnedTexture } from '#base/utils';

import { createPetFaceStore } from './petFaceStore';

/** How big and which way round a whole pet is wanted. */
export interface PetFaceOptions {
    scale: RoomGeometryScaleType;
    /** In eighths of a turn, as the room counts directions. */
    direction: number;
}

export interface ChatPetFace {
    texture: Texture | undefined;
    /** The pet figure's own colour, used the way an avatar's chest colour is. */
    color: number | undefined;
}

const EMPTY: ChatPetFace = { texture: undefined, color: undefined };

/** Bounds the faces kept - the least recently shown pet is dropped past this many. */
const MAX_CACHED_FACES = 64;

const faceKey = (cacheKey: string): string => `chat:pet:${cacheKey}`;

const storeFace = (cacheKey: string, texture: Texture) => GetAssetManager().setTexture(faceKey(cacheKey), texture);

const freeFace = (cacheKey: string, texture: Texture) => {
    if (GetAssetManager().getTexture(faceKey(cacheKey)) === texture) GetAssetManager().removeTexture(faceKey(cacheKey));

    destroyOwnedTexture(texture);
};

/**
 * Least recently used past the cap, but never a face something on screen still shows: destroyed
 * under a bubble, it stops the ticker.
 */
const faces = createPetFaceStore<Texture>(MAX_CACHED_FACES, storeFace, freeFace);

/**
 * A pet drawn by the room engine, cached across everything that shows one. Without `options` it is
 * the face a chat bubble shows; with a scale and a direction it is the whole pet, a different cache
 * entry. A pet still downloading shows the engine's placeholder until the finished render replaces
 * it.
 */
export const useChatPetFace = (figure: string | undefined, posture: string | undefined, options?: PetFaceOptions): ChatPetFace => {
    const room = useRoom();
    const cacheKey = `${figure}|${posture ?? ''}|${options ? `${options.scale}|${options.direction}` : 'chat'}`;
    const canRender = !!room && !!figure;

    // A hit is moved to the back, the most recent end.
    const getSnapshot = () => {
        if (!canRender) return undefined;

        return faces.get(cacheKey);
    };

    // Subscribing is what starts the render.
    const subscribe = (onChange: () => void) => {
        if (!canRender) return () => {};

        const unwatch = faces.watch(cacheKey, onChange);

        const data = new PetFigureData(figure);

        faces.request(cacheKey, listener => (options
            ? renderPetFigureTexture(data, { direction: options.direction * 45, scale: options.scale, posture: posture ?? '', listener })
            : renderChatPetFace(data, posture ?? '', listener)));

        return unwatch;
    };

    const texture = useSyncExternalStore(subscribe, getSnapshot);

    // Held while shown, so the cache cannot destroy it under whatever draws it.
    useLayoutEffect(() => {
        if (!texture) return;

        faces.retain(texture);

        return () => faces.release(texture);
    }, [ texture ]);

    if (!canRender) return EMPTY;

    return { texture, color: new PetFigureData(figure).color };
};
