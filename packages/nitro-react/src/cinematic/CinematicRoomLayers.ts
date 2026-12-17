/**
 * What the cinematic camera draws on the room itself, under the UI (build 140's
 * `UnknownClass_6a3629.unk_21a376` and `unk_84b999`): the blur effect on the room's canvas, and the
 * darkness in a layer right over it. Flash blurs a quarter-size copy laid over the room and fades it
 * in; here the canvas itself is blurred with the same box blur, which looks the same without the copy.
 * Nothing is attached while neither shows, and the room is left as it was found.
 */
import { IRoom } from '@nitrodevco/nitro-api';
import { FlashFilter, GetRenderer, RoomDarknessFilter, RoomSilhouetteMask } from '@nitrodevco/nitro-renderer';
import { Filter, RenderTexture, Sprite, Texture } from 'pixi.js';

import type { CinematicDarknessFrame, CinematicLayers } from './CinematicCamera';

/** Flash's medium blur: two passes. */
const BLUR_QUALITY = 2;

export const createCinematicRoomLayers = (room: IRoom): CinematicLayers => {
    const master = room.canvas?.master;
    const ownFilters = [ ...(master?.filters ?? []) ];
    // One per size it fades through: a Flash blur's size is set as it is made, and the passes share their shaders.
    const blurs = new Map<number, FlashFilter>();
    let blurred: Filter | undefined = undefined;
    let layer: Sprite | undefined = undefined;
    let filter: RoomDarknessFilter | undefined = undefined;
    let mask: RoomSilhouetteMask | undefined = undefined;
    let silhouettes: RenderTexture | undefined = undefined;

    const setBlur = (blur: number) => {
        if (!master || master.destroyed) return;

        const size = Math.round(blur);
        let next: FlashFilter | undefined = undefined;

        // A box of one pixel is no blur.
        if (size > 1) {
            next = blurs.get(size);

            if (!next) {
                next = new FlashFilter({ blurX: size, blurY: size, quality: BLUR_QUALITY });
                blurs.set(size, next);
            }
        }

        if (next === blurred) return;

        blurred = next;
        master.filters = [ ...ownFilters, ...(next ? [ next ] : []) ];
    };

    const dropSilhouettes = () => {
        filter?.clearSilhouettes();
        silhouettes?.destroy(true);
        silhouettes = undefined;
        mask?.dispose();
        mask = undefined;
    };

    const drawSilhouettes = (levels: ReadonlyMap<number, number>, width: number, height: number) => {
        if (!room.canvas) return undefined;

        if (!silhouettes || (silhouettes.width !== width) || (silhouettes.height !== height)) {
            filter?.clearSilhouettes();
            silhouettes?.destroy(true);
            silhouettes = RenderTexture.create({ width, height });
        }

        mask ??= new RoomSilhouetteMask();
        mask.draw(room.canvas, levels, silhouettes);

        return silhouettes;
    };

    const setDarkness = (darkness: CinematicDarknessFrame | undefined) => {
        if (!darkness || !master?.parent) {
            if (layer) layer.visible = false;

            dropSilhouettes();

            return;
        }

        if (!layer || !filter) {
            filter = new RoomDarknessFilter();
            layer = new Sprite({ texture: Texture.WHITE, label: 'cinematic-darkness', eventMode: 'none', filters: [ filter ] });
        }

        const stage = master.parent;
        const width = Math.ceil(GetRenderer().screen.width);
        const height = Math.ceil(GetRenderer().screen.height);

        // Right over the room, and under whatever else lies on it (a dimmer's colour).
        if ((layer.parent !== stage) || (stage.getChildIndex(layer) !== (stage.getChildIndex(master) + 1))) {
            layer.removeFromParent();
            stage.addChildAt(layer, stage.getChildIndex(master) + 1);
        }

        if (!darkness.levels) dropSilhouettes();

        layer.setSize(width, height);
        layer.alpha = darkness.opacity;
        layer.visible = true;
        filter.setLight(darkness.light, width, height, darkness.levels && drawSilhouettes(darkness.levels, width, height));
    };

    return {
        render: (blur, darkness) => {
            setBlur(blur);
            setDarkness(darkness);
        },
        dispose: () => {
            if (master && !master.destroyed && blurred) master.filters = ownFilters;

            for (const blur of blurs.values()) blur.destroy();

            blurs.clear();
            blurred = undefined;
            dropSilhouettes();
            layer?.destroy();
            filter?.destroy();
            layer = undefined;
            filter = undefined;
        },
    };
};
