// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetHabbiconShopDataComposerType = object;

/** Asks for `HabbiconShopData`. */
export class GetHabbiconShopDataComposer implements IOutgoingPacket<GetHabbiconShopDataComposerType> {
    public constructor(private params: GetHabbiconShopDataComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
