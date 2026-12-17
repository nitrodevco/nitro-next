// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type BanInfoMessageType = {
    /** Read and never used, in Flash too. */
    target: number;
    reason: string;
    /** Seconds until the ban ends; -1 for one that does not. */
    banExpirySeconds: number;
    /** The server's own text for the whole notice, `{expiryDate}` where the end goes; empty for the client's. */
    localizedReason: string;
};

export class BanInfoMessage implements IIncomingPacket<BanInfoMessageType> {
    public parse(wrapper: IMessageDataWrapper): BanInfoMessageType {
        const packet: BanInfoMessageType = {
            target: wrapper.readShort(),
            reason: wrapper.readString(),
            banExpirySeconds: wrapper.readInt(),
            localizedReason: wrapper.readString(),
        };

        return packet;
    }
}
