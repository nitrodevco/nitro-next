import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPlayListData } from './Data/IPlayListData';
import { PlayListDataParser } from './Data/PlayListDataParser';

/** The song a sound machine's list just gained. */
export type PlayListSongAddedMessageType = {
    entry: IPlayListData;
};

export class PlayListSongAddedMessage implements IIncomingPacket<PlayListSongAddedMessageType> {
    public parse(wrapper: IMessageDataWrapper): PlayListSongAddedMessageType {
        const packet: PlayListSongAddedMessageType = {
            entry: PlayListDataParser(wrapper),
        };

        return packet;
    }
}
