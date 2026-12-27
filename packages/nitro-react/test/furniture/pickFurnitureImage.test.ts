import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IGetImageListener, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { Texture } from 'pixi.js';

import { pickFurnitureImage } from '../../src/hooks/room/images/pickFurnitureImage';

const MAX = { width: 140, height: 200 };
const texture = (width: number, height: number) => {
    const picture = { width, height, destroyed: false, destroy: () => void (picture.destroyed = true) };

    return picture as unknown as Texture;
};
const nothing: IGetImageListener = { imageReady: () => undefined, imageFailed: () => undefined, textureReady: () => undefined };

/** An engine that draws that picture at 64 and an icon at scale 1, keeping the scales asked for and the listener of the 64. */
const engine = (picture: Texture | undefined) => {
    const icon = texture(30, 30);
    const scales: RoomGeometryScaleType[] = [];
    const state: { listener?: IGetImageListener } = {};

    return {
        icon,
        scales,
        state,
        draw: (scale: RoomGeometryScaleType, listener?: IGetImageListener) => {
            scales.push(scale);

            if (scale === RoomGeometryScaleType.Icon) return Promise.resolve(icon);

            state.listener = listener;

            return Promise.resolve(picture);
        },
    };
};

// `InfoStandWidgetHandler.handleGetFurniInfoMessage`: `data == null || data.width > 140 || data.height > 200`.
void test('a picture of at most 140 by 200 is kept, a larger one or none is the icon', async () => {
    const fits = texture(140, 200);
    const kept = engine(fits);

    assert.equal(await pickFurnitureImage(kept.draw, MAX, nothing), fits);
    assert.deepEqual(kept.scales, [ RoomGeometryScaleType.ZoomedIn ]);

    for (const picture of [ texture(141, 10), texture(10, 201), undefined ]) {
        const { draw, icon } = engine(picture);

        assert.equal(await pickFurnitureImage(draw, MAX, nothing), icon);
        assert.equal(picture?.destroyed ?? true, true, 'nobody shows the picture that was too large');
    }
});

void test('a furni still downloading is judged again by its finished picture', async () => {
    const placeholder = texture(20, 20);
    const { draw, icon, state } = engine(placeholder);
    const ready: Texture[] = [];

    assert.equal(await pickFurnitureImage(draw, MAX, { ...nothing, textureReady: picture => void ready.push(picture) }), placeholder);

    const small = texture(60, 60);

    state.listener?.textureReady?.(small);
    state.listener?.textureReady?.(texture(300, 60));
    state.listener?.imageFailed();
    await new Promise(resolve => setTimeout(resolve, 0));

    assert.equal(ready.length, 3);
    assert.ok(ready.includes(small));
    assert.equal(ready.filter(picture => picture === icon).length, 2);
});
