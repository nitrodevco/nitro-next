import { IRoomGeometry, RoomGeometryScaleType, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

import { FurnitureVisualization } from './FurnitureVisualization';

/**
 * Port of Flash `FurnitureGiftWrappedVisualization`, the visualization
 * `RoomObjectVisualizationFactory` builds for `furniture_gift_wrapped`.
 */
export class FurnitureGiftWrappedVisualization extends FurnitureVisualization {
    private _packetType: number = 0;
    private _ribbonType: number = 0;

    public override update(geometry: IRoomGeometry, time: number, update: boolean, skipUpdate: boolean): void {
        this.updatePresentWrap();

        super.update(geometry, time, update, skipUpdate);
    }

    private updatePresentWrap(): void {
        if (!this.object) return;

        const extras = this.object.model.getValue<number>(RoomObjectVariableEnum.FurnitureExtras) || 0;

        const local3 = 1000;

        this._packetType = Math.floor(extras / local3);
        this._ribbonType = extras % local3;
    }

    public override getFrameNumber(scale: RoomGeometryScaleType, layerId: number): number {
        if (layerId <= 1) return this._packetType;

        return this._ribbonType;
    }

    public override getSpriteAssetName(scale: RoomGeometryScaleType, layerId: number): string {
        const size = this.getValidSize(scale);

        let assetName = this._type;
        let layerCode = '';

        if (layerId !== this._shadowLayerIndex) {
            layerCode = String.fromCharCode('a'.charCodeAt(0) + layerId);
        } else {
            layerCode = 'sd';
        }

        const frameNumber = this.getFrameNumber(scale, layerId);

        assetName = assetName + ('_' + size + '_' + layerCode + '_' + this.direction);
        assetName = assetName + ('_' + frameNumber);

        return assetName;
    }
}
