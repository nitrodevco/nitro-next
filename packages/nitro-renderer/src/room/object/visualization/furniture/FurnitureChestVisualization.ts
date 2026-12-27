import { RoomGeometryScaleType, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

import { AnimatedFurnitureVisualization } from './AnimatedFurnitureVisualization';

/**
 * The wired trading chests: an animated furni whose `wired_emblem` layer only shows while the chest
 * has wired enabled. The coins chest is this class as it is; `FurnitureFurniChestVisualization` adds
 * the furni chest's floating icons.
 */
export class FurnitureChestVisualization extends AnimatedFurnitureVisualization {
    private static WIRED_EMBLEM_TAG: string = 'wired_emblem';

    private _isWiredEnabled: boolean = false;

    protected override updateModel(scale: RoomGeometryScaleType): boolean {
        let updated = super.updateModel(scale);

        const isWiredEnabled = (this.object?.model.getValue<number>(RoomObjectVariableEnum.FurnitureChestIsWiredEnabled) === 1);

        if (isWiredEnabled !== this._isWiredEnabled) {
            this._isWiredEnabled = isWiredEnabled;

            updated = true;
        }

        return updated;
    }

    protected override getLayerAlpha(scale: RoomGeometryScaleType, direction: number, layerId: number): number {
        if (!this._isWiredEnabled && this.getLayerTag(scale, direction, layerId) === FurnitureChestVisualization.WIRED_EMBLEM_TAG) return 0;

        return super.getLayerAlpha(scale, direction, layerId);
    }
}
