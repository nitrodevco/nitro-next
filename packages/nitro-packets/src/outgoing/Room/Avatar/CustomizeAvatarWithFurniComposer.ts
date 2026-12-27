// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CustomizeAvatarWithFurniComposerType = {
    /** The furni doing the dressing; what it puts on you is its own business. */
    itemId: number;
};

export class CustomizeAvatarWithFurniComposer implements IOutgoingPacket<CustomizeAvatarWithFurniComposerType> {
    public constructor(private params: CustomizeAvatarWithFurniComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.itemId,
        ];
    }
}
