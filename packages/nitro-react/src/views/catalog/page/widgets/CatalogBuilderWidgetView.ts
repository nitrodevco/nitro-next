import { IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { BUILDER_FURNI_PLACEABLE_STATUS_FURNI_LIMIT_REACHED, BUILDER_FURNI_PLACEABLE_STATUS_GUILD_ROOM, BUILDER_FURNI_PLACEABLE_STATUS_MISSING_OFFER, BUILDER_FURNI_PLACEABLE_STATUS_NOT_IN_ROOM, BUILDER_FURNI_PLACEABLE_STATUS_NOT_ROOM_OWNER_OR_GROUP_ADMIN, BUILDER_FURNI_PLACEABLE_STATUS_OKAY, BUILDER_FURNI_PLACEABLE_STATUS_VISITORS_IN_ROOM, getBuilderFurniPlaceableStatusForOffer, requestSelectedItemToMover } from '#base/commands';
import { CatalogWidgetEventEnum, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useCatalogWidgetEvent } from '#base/hooks';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { useCatalogWidgetView } from '../catalogWidgetView';

/** The error icon and message for each refusing status; `MISSING_OFFER` hides the error instead. */
const ERRORS: Readonly<Record<number, { icon: string; message: string }>> = {
    [BUILDER_FURNI_PLACEABLE_STATUS_FURNI_LIMIT_REACHED]: { icon: 'icons_builder_error_furnilimit', message: 'builder.placement_widget.error.limit_reached' },
    [BUILDER_FURNI_PLACEABLE_STATUS_NOT_IN_ROOM]: { icon: 'icons_builder_error_notroom', message: 'builder.placement_widget.error.not_in_room' },
    [BUILDER_FURNI_PLACEABLE_STATUS_NOT_ROOM_OWNER_OR_GROUP_ADMIN]: { icon: 'icons_builder_error_room', message: 'builder.placement_widget.error.not_group_admin' },
    [BUILDER_FURNI_PLACEABLE_STATUS_GUILD_ROOM]: { icon: 'icons_builder_error_grouproom', message: 'builder.placement_widget.error.group_room' },
    [BUILDER_FURNI_PLACEABLE_STATUS_VISITORS_IN_ROOM]: { icon: 'icons_builder_error_userinroom', message: 'builder.placement_widget.error.visitors' },
};

/**
 * The placement bar of a Builders Club furni page (`builderWidget` in `layout_default_3x3`): the
 * hint, the place one and place many buttons, and an error strip saying why the selected offer
 * cannot be placed. On a normal catalogue page it is hidden and listens to nothing.
 *
 * After `YouAreOwner`, "not the owner or a group admin" counts as placeable, as the rights packet
 * that says so may not have landed yet.
 */
export const CatalogBuilderWidgetView = ({ page }: CatalogWidgetProps) => {
    const store = useCatalogStoreApi();
    const youAreOwnerSerial = useCatalogStore(x => x.youAreOwnerSerial);
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const [ status, setStatus ] = useState(BUILDER_FURNI_PLACEABLE_STATUS_MISSING_OFFER);
    const [ seenYouAreOwnerSerial, setSeenYouAreOwnerSerial ] = useState(youAreOwnerSerial);

    const getStatus = (forOffer: IPurchasableOffer | undefined, youAreOwner: boolean) => {
        const placeableStatus = getBuilderFurniPlaceableStatusForOffer(store, forOffer);

        return ((placeableStatus === BUILDER_FURNI_PLACEABLE_STATUS_NOT_ROOM_OWNER_OR_GROUP_ADMIN) && youAreOwner) ? BUILDER_FURNI_PLACEABLE_STATUS_OKAY : placeableStatus;
    };

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        if (!page.isBuilderPage) return;

        setOffer(event.offer);
        setStatus(getStatus(event.offer, false));
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.ROOM_CHANGED, () => {
        if (page.isBuilderPage) setStatus(getStatus(offer, false));
    });

    // Each new `YouAreOwnerMessage` the catalogue's handler counted.
    if (youAreOwnerSerial !== seenYouAreOwnerSerial) {
        setSeenYouAreOwnerSerial(youAreOwnerSerial);

        if (page.isBuilderPage) setStatus(getStatus(offer, true));
    }

    const placeable = (status === BUILDER_FURNI_PLACEABLE_STATUS_OKAY);
    const error = ERRORS[status];

    /** Hands the offer to the object mover, repeating for `place_many`. */
    const placeOffer = (repeat: boolean) => {
        if (offer) requestSelectedItemToMover(store, undefined, offer, repeat);
    };

    useCatalogWidgetView(page.isBuilderPage
        ? {
                template: 'builderWidget',
                bindings: {
                    place_one: { disabled: !placeable, onPointerTap: () => placeOffer(false) },
                    place_many: { disabled: !placeable, onPointerTap: () => placeOffer(true) },
                    error_container: { visible: !placeable && !!error },
                    error_icon: error ? { asset: `habbo-window-manager-com-${error.icon}` } : {},
                    error_message: error ? { caption: `\${${error.message}}` } : {},
                },
            }
        : { bindings: { '': { visible: false } } });

    return null;
};
