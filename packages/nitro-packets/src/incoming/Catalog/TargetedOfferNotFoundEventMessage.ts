// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket } from '@nitrodevco/nitro-api';

export type TargetedOfferNotFoundEventMessageType = object;

export class TargetedOfferNotFoundEventMessage implements IIncomingPacket<TargetedOfferNotFoundEventMessageType> {
    public parse(): TargetedOfferNotFoundEventMessageType {
        return {};
    }
}
