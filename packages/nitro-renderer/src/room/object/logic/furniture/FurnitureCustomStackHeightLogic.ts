import { IAssetData, RoomObjectVariableEnum, RoomWidgetEnum } from '@nitrodevco/nitro-api';

import { FurnitureMultiStateLogic } from './FurnitureMultiStateLogic';

export class FurnitureCustomStackHeightLogic extends FurnitureMultiStateLogic {
    public override get widget(): string {
        return RoomWidgetEnum.CUSTOM_STACK_HEIGHT;
    }

    public override initialize(asset: IAssetData | undefined): void {
        super.initialize(asset);

        this.object.model.setValue(RoomObjectVariableEnum.FurnitureAlwaysStackable, 1);
    }
}
