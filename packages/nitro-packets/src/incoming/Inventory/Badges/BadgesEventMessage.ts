// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** One badge of the inventory. */
export interface IInventoryBadge {
    badgeId: number;
    badgeCode: string;
    /** How many users own the badge. */
    ownerCount: number;
    badgeRarityId: number;
}

export type BadgesEventMessageType = {
    totalFragments: number;
    fragmentNo: number;
    /** Badge code by badge id. */
    fragment: Map<number, string>;
    /** The same badges with their ownership count and rarity. */
    badges: IInventoryBadge[];
};

export class BadgesEventMessage implements IIncomingPacket<BadgesEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): BadgesEventMessageType {
        const packet: BadgesEventMessageType = {
            totalFragments: wrapper.readInt(),
            fragmentNo: wrapper.readInt(),
            fragment: new Map<number, string>(),
            badges: [],
        };

        let count = wrapper.readInt();

        while (count > 0) {
            const badge: IInventoryBadge = {
                badgeId: wrapper.readInt(),
                badgeCode: wrapper.readString(),
                ownerCount: wrapper.readInt(),
                badgeRarityId: wrapper.readInt(),
            };

            packet.fragment.set(badge.badgeId, badge.badgeCode);
            packet.badges.push(badge);

            count--;
        }

        return packet;
    }
}
