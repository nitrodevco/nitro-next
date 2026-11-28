// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** What a paid name change costs the user and whether they may make one now - build 116's `_ownOffer`. */
export interface IPaidNameChangeOffer {
    /** `obf_S2`: the whole days before the user may change their name again; 0 when they may now. */
    cooldownDays: number;
    /** `unk_617a53`: how many reserved names the user may hold before a change is refused; 0 for no limit. */
    reservedNamesLimit: number;
    credits: number;
    /** `currency`: the price in activity points of `activityPointType`. */
    activityPoints: number;
    /** `unk_75a959`. */
    activityPointType: number;
    /** `unk_68e082`: the account may not change its name at all. */
    banned: boolean;
}

/**
 * Build 116's `UnknownMessageEvent_a1a1e9` (parser `UnknownClass_c59cc4`): the paid name change's
 * offer, which the server pushes to a client that announced `paid_name_change` - the client never
 * asks for it. Its one listener is the paid name change controller (`UnknownClass_865deb`), which
 * keeps it as it arrives. The header is the port's own (7730).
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
