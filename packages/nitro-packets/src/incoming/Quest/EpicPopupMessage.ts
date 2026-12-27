import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

// Body filled by hand: the packet sync must not replace it.
export type EpicPopupMessageType = {
    /** The picture the popup shows. */
    imageUri: string;
};

export class EpicPopupMessage implements IIncomingPacket<EpicPopupMessageType> {
    public parse(wrapper: IMessageDataWrapper): EpicPopupMessageType {
        return { imageUri: wrapper.readString() };
    }
}
