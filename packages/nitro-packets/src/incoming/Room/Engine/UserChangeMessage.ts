// Body filled by hand: the packet sync must not replace it.
import { IAvatarCollectibles, IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AvatarCollectiblesParser } from './Data/AvatarCollectiblesParser';

export type UserChangeMessageType = {
    objectId: number;
    figure: string;
    gender: string;
    customInfo: string;
    achievementScore: number;
    /** What the user wears that is a collectible. */
    collectibles: IAvatarCollectibles;
    badgesRank: number;
};

/**
 * Between the score and the badges rank the server sends a string and a list of int triples: the
 * worn collectibles (`AvatarCollectiblesParser`), which the Flash AS3 reads and throws away. The
 * layout is the same for every session (no feature of the hello changes it), so the block is always
 * read, or the rank is read from the middle of the list.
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
