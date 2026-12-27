import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { closeEcotronBox, ECOTRONBOX_OPENED_WIDGET, EcotronBoxOpenedData } from '#base/commands';
import { useRoomWidget } from '#base/context/room';
import { useSystemStore } from '#base/context/system';
import { FurnitureEcotronBoxView } from '#base/views/room-widgets/furniture/FurnitureEcotronBoxView';

/**
 * What came out of a recycler prize box. Floor furni (`s`) is shown as its furni icon, wall furni
 * (`i`) as its wall icon, each with its furni name; anything else shows nothing. It is drawn on the
 * box's own card, which close takes down with the open.
 */
export const FurnitureEcotronBoxOpenedWidget = () => {
    const request = useRoomWidget<EcotronBoxOpenedData>(ECOTRONBOX_OPENED_WIDGET);
    const floorItems = useSystemStore(x => x.floorItems);
    const wallItems = useSystemStore(x => x.wallItems);

    const data = request?.data;
    const contents = data?.contents;

    if (!data || !contents) return null;

    let iconUrl: string | undefined;
    let name: string | undefined;

    switch (contents.itemType) {
        case 's':
            iconUrl = GetRoomEngine().getFurnitureFloorIconUrl(contents.classId);
            name = floorItems[contents.classId]?.localizedName;
            break;
        case 'i':
            iconUrl = GetRoomEngine().getFurnitureWallIconUrl(contents.classId, undefined);
            name = wallItems[contents.classId]?.localizedName;
            break;
    }

    if (!iconUrl) return null;

    return (
        <FurnitureEcotronBoxView
            furniTypeName={data.furniTypeName}
            date=""
            canOpen={false}
            prize={{ name: name ?? '', iconUrl }}
            onClose={closeEcotronBox}
        />
    );
};
