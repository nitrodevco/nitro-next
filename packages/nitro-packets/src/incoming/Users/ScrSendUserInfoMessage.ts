// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The user's subscription, for the purse. `minutesSinceLastModified` was added later and is read
 * only while bytes remain, as in Flash (0 otherwise).
 */
export type ScrSendUserInfoMessageType = {
    productName: string;
    daysToPeriodEnd: number;
    memberPeriods: number;
    periodsSubscribedAhead: number;
    /** 1-4: the catalogue is rebuilt on 2 and the purse marked expiring on 3. */
    responseType: number;
    hasEverBeenMember: boolean;
    isVIP: boolean;
    pastClubDays: number;
    pastVipDays: number;
    minutesUntilExpiration: number;
    minutesSinceLastModified: number;
};

export class ScrSendUserInfoMessage implements IIncomingPacket<ScrSendUserInfoMessageType> {
    public parse(wrapper: IMessageDataWrapper): ScrSendUserInfoMessageType {
        const packet: ScrSendUserInfoMessageType = {
            productName: wrapper.readString(),
            daysToPeriodEnd: wrapper.readInt(),
            memberPeriods: wrapper.readInt(),
            periodsSubscribedAhead: wrapper.readInt(),
            responseType: wrapper.readInt(),
            hasEverBeenMember: wrapper.readBoolean(),
            isVIP: wrapper.readBoolean(),
            pastClubDays: wrapper.readInt(),
            pastVipDays: wrapper.readInt(),
            minutesUntilExpiration: wrapper.readInt(),
            minutesSinceLastModified: 0,
        };

        if (wrapper.bytesAvailable) packet.minutesSinceLastModified = wrapper.readInt();

        return packet;
    }
}
