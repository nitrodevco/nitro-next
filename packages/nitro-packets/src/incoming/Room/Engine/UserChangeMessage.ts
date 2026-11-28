// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IAvatarCollectibles, IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AvatarCollectiblesParser } from './Data/AvatarCollectiblesParser';

export type UserChangeMessageType = {
    objectId: number;
    figure: string;
    gender: string;
    customInfo: string;
    achievementScore: number;
    /** Build 116's `UserChangeMessageParser.collectibles`: what the user wears that is a collectible. */
    collectibles: IAvatarCollectibles;
    badgesRank: number;
};

/**
 * Flash `UserChangeMessageParser`. Between the score and the badges rank the server sends a
 * string and a list of int triples. Flash reads them and throws them away; Habbo's build 116 keeps
 * them as the user's worn collectibles (`Ere`, here `AvatarCollectiblesParser`). The layout is the
 * same for every session - no feature of the hello changes it - so the block is always read, or
 * the rank is read from the middle of the list.
 */
export class UserChangeMessage implements IIncomingPacket<UserChangeMessageType> {
    public parse(wrapper: IMessageDataWrapper): UserChangeMessageType {
        return {
            objectId: wrapper.readInt(),
            figure: wrapper.readString(),
            gender: wrapper.readString().toUpperCase(),
            customInfo: wrapper.readString(),
            achievementScore: wrapper.readInt(),
            collectibles: AvatarCollectiblesParser(wrapper),
            badgesRank: wrapper.readInt(),
        };
    }
}
