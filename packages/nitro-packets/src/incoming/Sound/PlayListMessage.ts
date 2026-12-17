// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { IPlayListData } from './Data/IPlayListData';
import { PlayListDataParser } from './Data/PlayListDataParser';

export type PlayListMessageType = {
    /**
     * Milliseconds the machine has played its list for: `SoundMachinePlayListController.onPlayListMessage`
     * takes it modulo the list's total length to find the song and the point in it the room is at.
     */
    synchronizationCount: number;
    playList: IPlayListData[];
    /**
     * The sound machine whose list it is, from a server told that the client reads it
     * (`trax_playlist_machine_id`); -1 when the packet ends on the songs.
     */
    furniId: number;
};

export class PlayListMessage implements IIncomingPacket<PlayListMessageType> {
    public parse(wrapper: IMessageDataWrapper): PlayListMessageType {
        const packet: PlayListMessageType = {
            synchronizationCount: wrapper.readInt(),
            playList: ParseArray(wrapper, PlayListDataParser),
            furniId: wrapper.bytesAvailable ? wrapper.readInt() : -1,
        };

        return packet;
    }
}
