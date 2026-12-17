import { IRoomRenderingCanvas } from '@nitrodevco/nitro-api';
import { Container, Sprite, Texture } from 'pixi.js';

import { ExtendedSprite, TextureUtils } from '../../utils';

/** Drawn as its texture's shape in its tint (`AdditiveBatcher`). */
class SilhouetteSprite extends Sprite {
    public readonly batchSilhouette = true;
}

/**
 * Build 140's `RoomSpriteCanvas.unk_7c0eb2`: the room drawn as flat silhouettes on black, back to
 * front - each sprite in the grey of its object's level (0 black, 1 white), so an object in front of
 * a lit one hides it. Lights (additive sprites) cast no silhouette.
 */
export class RoomSilhouetteMask {
    private readonly _container: Container = new Container({ eventMode: 'none', interactiveChildren: false });
    private readonly _sprites: SilhouetteSprite[] = [];

    constructor() {
        // Its sprites borrow the room's textures; one destroyed must not stay in a cached batch.
        TextureUtils.watchBatches(this._container);
    }

    /** Draws the canvas as it stands into `target`, with the level of each object by its instance id; an object without one is black. */
    public draw(canvas: IRoomRenderingCanvas, levels: ReadonlyMap<number, number>, target: Texture): void {
        const display = canvas.display;

        if (!display) return;

        let count = 0;

        for (const child of display.children) {
            if (!(child instanceof ExtendedSprite) || !child.visible || (child.alpha === 0) || child.batchAdditive || (child.blendMode === 'add') || (child.texture === Texture.EMPTY)) continue;

            const sprite = this.getSprite(count++);
            const level = Math.round((levels.get(Number(child.label)) ?? 0) * 255);

            sprite.visible = true;
            sprite.texture = child.texture;
            sprite.anchor.copyFrom(child.anchor);
            sprite.position.copyFrom(child.position);
            sprite.pivot.copyFrom(child.pivot);
            sprite.scale.copyFrom(child.scale);
            sprite.rotation = child.rotation;
            sprite.alpha = child.alpha;
            sprite.tint = (level << 16) | (level << 8) | level;
        }

        for (let i = count; i < this._sprites.length; i++) {
            this._sprites[i].visible = false;
            this._sprites[i].texture = Texture.EMPTY;
        }

        this._container.position.copyFrom(display.position);
        this._container.scale.copyFrom(display.scale);

        TextureUtils.getRenderer().render({ target, container: this._container, clear: true, clearColor: [ 0, 0, 0, 1 ] });
    }

    public dispose(): void {
        TextureUtils.unwatchBatches(this._container);
        this._container.destroy({ children: true });
        this._sprites.length = 0;
    }

    private getSprite(index: number): SilhouetteSprite {
        let sprite = this._sprites[index];

        if (!sprite) {
            sprite = new SilhouetteSprite(Texture.EMPTY);

            this._sprites.push(sprite);
            this._container.addChild(sprite);
        }

        return sprite;
    }
}
