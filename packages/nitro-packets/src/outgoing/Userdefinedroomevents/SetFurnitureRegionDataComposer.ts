import { FurnitureRegionData, IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Nothing in the Flash client sends this; it is here so the protocol is complete. */
export class SetFurnitureRegionDataComposer implements IOutgoingPacket<FurnitureRegionData> {
    public constructor(private params: FurnitureRegionData) { }

    public compose(): (number | string | boolean)[] {
        const { furnitureId, title, description, xOffset, yOffset, minWidth, minHeight, color, areas } = this.params;

        return [
            furnitureId,
            title,
            description,
            xOffset,
            yOffset,
            minWidth,
            minHeight,
            color,
            areas.length,
            ...areas.flatMap(area => [ Math.trunc(area.x), Math.trunc(area.y), Math.trunc(area.width), Math.trunc(area.height) ]),
        ];
    }
}
