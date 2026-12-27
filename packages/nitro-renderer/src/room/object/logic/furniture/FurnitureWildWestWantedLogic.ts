import { FriendFurniEngravingWidgetType } from '@nitrodevco/nitro-api';

import { FurnitureFriendFurniLogic } from './FurnitureFriendFurniLogic';

/**
 * The wild west wanted poster (`furniture_wildwest_wanted`), a friend furni like the love lock whose
 * locked engraving opens `WildWestEngravingView` (`engravingDialogType` 3).
 */
export class FurnitureWildWestWantedLogic extends FurnitureFriendFurniLogic {
    public override get engravingDialogType(): number {
        return FriendFurniEngravingWidgetType.WILD_WEST_WANTED;
    }
}
