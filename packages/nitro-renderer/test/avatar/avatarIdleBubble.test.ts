/**
 * The "zz" over a sleeping avatar (`FloatingIdleZAddition`). The avatar is redrawn on any change to
 * its model, such as a blink, and the frames drawn before the next 41 ms tick must show it too.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AvatarActionStateType, IAvatarImage, IRoomGeometry, IRoomObjectController, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';
import { Texture } from 'pixi.js';

import { GetAssetManager } from '../../src/assets';
import { RoomObjectModel } from '../../src/room/object/RoomObjectModel';
import { AvatarVisualization } from '../../src/room/object/visualization/avatar/AvatarVisualization';
import { AvatarVisualizationData } from '../../src/room/object/visualization/avatar/AvatarVisualizationData';
import { GetTicker } from '../../src/utils';

const FRAME_MS = 1000 / 60;
/** After the figure and its shadow. */
const IDLE_SPRITE_INDEX = 2;

const FRAME_NAMES = [ 'left_1', 'left_2', 'right_1', 'right_2' ].map(name => `avatar_addition_user_idle_${name}`);

for (const name of FRAME_NAMES) GetAssetManager().setTexture(name, new Texture({ source: Texture.EMPTY.source }));

class SleeperData extends AvatarVisualizationData {
    public override createAvatarImage(): IAvatarImage {
        return {
            initActionAppends: () => { },
            appendAction: () => true,
            endActionAppends: () => { },
            setDirectionAngle: () => { },
            isPlaceholder: () => false,
            isBlocked: () => false,
            isAnimating: () => false,
            updateAnimationByFrames: () => { },
            disposeInactiveActionCache: () => { },
            getCanvasOffsets: () => [ 0, 0, 0 ],
            getImageWithCroppedTop: () => Texture.EMPTY,
            getDirection: () => 2,
            getSprites: () => [],
            avatarSpriteData: undefined,
        } as unknown as IAvatarImage;
    }
}

/** The idle sprite in each frame of `duration` ms at 60 fps, `change` altering the model before each frame. */
const drawnFrames = (duration: number, change: (model: RoomObjectModel, frame: number) => void) => {
    const model = new RoomObjectModel();
    const visualization = new AvatarVisualization();
    const geometry = { scale: 64, updateId: 0, direction: new Vector3d(0, 0, 0) } as unknown as IRoomGeometry;
    const frames: { name: string; shown: boolean }[] = [];

    model.setValue(RoomObjectVariableEnum.Figure, 'hd-180-1');
    model.setValue(RoomObjectVariableEnum.FigurePosture, AvatarActionStateType.Stand);
    model.setValue(RoomObjectVariableEnum.FigureSleep, 1);

    GetTicker().lastTime = 0;

    visualization.object = { model, updateCounter: 0, getDirection: () => new Vector3d(90, 0, 0) } as unknown as IRoomObjectController;
    visualization.initialize(new SleeperData());

    for (let frame = 0; (frame * FRAME_MS) < duration; frame++) {
        GetTicker().lastTime = frame * FRAME_MS;

        change(model, frame);
        visualization.update(geometry, frame * FRAME_MS, true, false);

        const sprite = visualization.getSprite(IDLE_SPRITE_INDEX);

        frames.push({ name: sprite?.texture.label ?? '', shown: !!sprite && sprite.visible && (sprite.alpha === 255) });
    }

    return frames;
};

const hiddenFrames = (frames: { shown: boolean }[]) => frames.flatMap((frame, index) => (frame.shown ? [] : [ index ]));

void test('the zz stays shown through a blink', () => {
    const frames = drawnFrames(1000, (model, frame) => model.setValue(RoomObjectVariableEnum.FigureBlink, ((frame >= 20) && (frame < 27)) ? 1 : 0));

    assert.deepEqual(hiddenFrames(frames), []);
});

void test('the zz stays shown while the model changes every frame', () => {
    const frames = drawnFrames(1000, (model, frame) => model.setValue(RoomObjectVariableEnum.HeadDirection, frame % 8));

    assert.deepEqual(hiddenFrames(frames), []);
});

void test('the zz changes picture every two seconds, whatever the model does', () => {
    const frames = drawnFrames(7900, (model, frame) => model.setValue(RoomObjectVariableEnum.HeadDirection, frame % 8));
    const names = frames.map(frame => frame.name).filter((name, index, all) => name !== all[index - 1]);

    assert.deepEqual(names, [ 'left_2', 'left_1', 'left_2', 'left_1' ].map(name => `avatar_addition_user_idle_${name}`));
});
