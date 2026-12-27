// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** What a paid name change costs the user and whether they may make one now. */
export interface IPaidNameChangeOffer {
    /** The whole days before the user may change their name again; 0 when they may now. */
    cooldownDays: number;
    /** How many reserved names the user may hold before a change is refused; 0 for no limit. */
    reservedNamesLimit: number;
    credits: number;
    /** The price in activity points of `activityPointType`. */
    activityPoints: number;
    activityPointType: number;
    /** The account may not change its name at all. */
    banned: boolean;
}

/**
 * The paid name change's offer, which the server pushes to a client that announced
 * `paid_name_change`; the client never asks for it. The header is the port's own (7730).
 */
export type PaidNameChangeOfferMessageType = {
    offer: IPaidNameChangeOffer;
};

export class PaidNameChangeOfferMessage implements IIncomingPacket<PaidNameChangeOfferMessageType> {
    public parse(wrapper: IMessageDataWrapper): PaidNameChangeOfferMessageType {
        return {
            offer: {
                cooldownDays: wrapper.readInt(),
                reservedNamesLimit: wrapper.readInt(),
                credits: wrapper.readInt(),
                activityPoints: wrapper.readInt(),
                activityPointType: wrapper.readInt(),
                banned: wrapper.readBoolean(),
            },
        };
    }
}
