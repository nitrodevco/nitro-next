// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The song id an official song's code stands for; the code is read first and the id after it. The
 * catalogue's song disk widget asks for it (`GetOfficialSongIdMessageComposer`) when a disk's extra
 * parameter is not a number.
 */
export type OfficialSongIdMessageType = {
    officialSongId: string;
    songId: number;
};

export class OfficialSongIdMessage implements IIncomingPacket<OfficialSongIdMessageType> {
    public parse(wrapper: IMessageDataWrapper): OfficialSongIdMessageType {
        const officialSongId = wrapper.readString();
        const songId = wrapper.readInt();

        return { officialSongId, songId };
    }
}
