import { RoomWidgetEnum } from '@nitrodevco/nitro-api';

import { FurnitureLogic } from './FurnitureLogic';

/**
 * A video screen (`furniture_vimeo`) whose use opens the `RWE_VIMEO` widget. The video it plays is
 * the `videoId` of its map stuff data.
 */
export class FurnitureVimeoLogic extends FurnitureLogic {
    public override get widget(): string {
        return RoomWidgetEnum.VIMEO;
    }
}
