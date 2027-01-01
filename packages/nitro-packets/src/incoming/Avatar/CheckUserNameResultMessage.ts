// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type CheckUserNameResultMessageType = {
    resultCode: number;
    name: string;
    nameSuggestions: string[];
    /** The check was for the paid name change (`CheckUserNameComposer`'s flag). */
    paidNameChange: boolean;
};

export class CheckUserNameResultMessage implements IIncomingPacket<CheckUserNameResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): CheckUserNameResultMessageType {
        const packet: CheckUserNameResultMessageType = {
            resultCode: 0,
            name: '',
            nameSuggestions: [],
            paidNameChange: false,
        };

        packet.resultCode = wrapper.readInt();
        packet.name = wrapper.readString();
        let v1 = wrapper.readInt();
        while (v1 > 0) {
            packet.nameSuggestions.push(wrapper.readString());
            v1--;
        }

        if (wrapper.bytesAvailable) packet.paidNameChange = wrapper.readBoolean();

        return packet;
    }
}
