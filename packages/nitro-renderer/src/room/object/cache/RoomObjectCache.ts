import {
    type IRoomObjectSprite,
    type IRoomObjectSpriteData,
    RoomObjectSpriteData,
    RoomObjectSpriteTypeEnum,
    RoomObjectVariableEnum,
} from '@nitrodevco/nitro-api';

import { TextureUtils } from '../../../utils';
import { SortableSprite } from '../../utils';
import { RoomObjectCacheItem } from './RoomObjectCacheItem';

/** Port of Flash `RoomObjectCache`. */
export class RoomObjectCache {
    private static MAX_SIZE_FOR_AVG_COLOR: number = 200;

    private _data: Map<number, RoomObjectCacheItem> = new Map();
    private _accurateZVariable: RoomObjectVariableEnum | undefined;

    /** `RoomObjectCache(roomObjectVariableAccurateZ)`: the model variable each item's location reads. */
    constructor(accurateZVariable?: RoomObjectVariableEnum) {
        this._accurateZVariable = accurateZVariable;
    }

    public dispose(): void {
        if (this._data) {
            for (const [ key, item ] of this._data.entries()) {
                if (!item) continue;

                this._data.delete(key);

                item.dispose();
            }

            this._data = null!;
        }
    }

    public getObjectCache(key: number): RoomObjectCacheItem {
        let existing = this._data.get(key);

        if (!existing) {
            existing = new RoomObjectCacheItem(this._accurateZVariable);

            this._data.set(key, existing);
        }

        return existing;
    }

    public removeObjectCache(key: number): void {
        const existing = this._data.get(key);

        if (!existing) return;

        this._data.delete(key);

        existing.dispose();
    }

    public getSortableSpriteList(): IRoomObjectSpriteData[] {
        const spriteData: IRoomObjectSpriteData[] = [];

        for (const item of this._data.values()) {
            if (!item) continue;

            const sprites = item.sprites && item.sprites.sprites;

            if (!sprites || !sprites.length) continue;

            for (const sprite of sprites) {
                if (!sprite) continue;

                // `RoomObjectCache.getSortableSpriteList`: the sprites with a library asset name, by it.
                if (sprite.sprite.spriteType !== RoomObjectSpriteTypeEnum.RoomPlane && !!sprite.sprite.libraryAssetName) {
                    const data = new RoomObjectSpriteData();

                    data.objectId = item.objectId;
                    // Flash's canvas draws a flipped sprite from a mirrored copy of its bitmap, so its x is where the picture
                    // starts; here it is mirrored in place (`scale -1`) and reaches back a width from the sprite's x.
                    data.x = Math.round(sprite.x) - (sprite.sprite.flipH ? sprite.sprite.width : 0);
                    data.y = Math.round(sprite.y);
                    data.z = sprite.z;
                    data.name = sprite.sprite.libraryAssetName;
                    data.flipH = sprite.sprite.flipH;
                    data.alpha = sprite.sprite.alpha;
                    data.color = sprite.sprite.color.toString();
                    data.blendMode = sprite.sprite.blendMode.toString();
                    data.width = sprite.sprite.width;
                    data.height = sprite.sprite.height;
                    data.type = sprite.sprite.type;
                    data.posture = sprite.sprite.posture ?? '';

                    const isSkewed = this.isSkewedSprite(sprite.sprite);

                    if (isSkewed) data.skew = sprite.sprite.direction % 4 === 0 ? -0.5 : 0.5;

                    if (
                        (isSkewed
                            || data.name.indexOf('%image.library.url%') >= 0
                            || data.name.indexOf('%group.badge.url%') >= 0)
                        && data.width <= RoomObjectCache.MAX_SIZE_FOR_AVG_COLOR
                        && data.height <= RoomObjectCache.MAX_SIZE_FOR_AVG_COLOR
                    ) {
                        data.color = TextureUtils.getAverageColor(sprite.sprite.texture).toString();

                        if (data.type.indexOf('external_image_wallitem') === 0) {
                            data.frame = true;
                        }
                    }

                    spriteData.push(data);
                }
            }
        }

        return spriteData;
    }

    private isSkewedSprite(sprite: IRoomObjectSprite): boolean {
        if (!sprite.type) return false;

        if (sprite.type.indexOf('external_image_wallitem') === 0 && sprite.tag === 'THUMBNAIL') return true;

        if (sprite.type.indexOf('guild_forum') === 0 && sprite.tag === 'THUMBNAIL') return true;

        return false;
    }

    public getPlaneSortableSprites(): SortableSprite[] {
        const sprites: SortableSprite[] = [];

        for (const item of this._data.values()) {
            for (const sprite of item.sprites.sprites) {
                if (sprite.sprite.spriteType === RoomObjectSpriteTypeEnum.RoomPlane) sprites.push(sprite);
            }
        }

        return sprites;
    }
}
