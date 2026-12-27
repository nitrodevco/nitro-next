import { IRoomObjectModel, RoomObjectRoomAdEvent, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';

import { FurnitureRoomBrandingLogic } from './FurnitureRoomBrandingLogic';

/**
 * A branding furni whose click goes to the `clickUrl` of its map data (`furniture_branding_url`)
 * rather than the room ad url.
 */
export class FurnitureRoomBillboardLogic extends FurnitureRoomBrandingLogic {
    constructor() {
        super();

        this._hasClickUrl = true;
    }

    protected override getAdClickUrl(model: IRoomObjectModel): string | undefined {
        return model.getValue<string>(RoomObjectVariableEnum.FurnitureBrandingUrl);
    }

    protected override handleAdClick(objectId: number, objectType: string, clickUrl: string): void {
        // As in Flash, a web address is opened from here and anything else goes to
        // `RoomObjectEventHandler` as an in-client link.
        if (clickUrl.indexOf('http') === 0) {
            window.open(clickUrl, 'habboMain');

            return;
        }

        this.handleRoomObjectEvent(
            new RoomObjectRoomAdEvent(RoomObjectRoomAdEvent.ROOM_AD_FURNI_CLICK, this.object, '', clickUrl),
        );
    }
}
