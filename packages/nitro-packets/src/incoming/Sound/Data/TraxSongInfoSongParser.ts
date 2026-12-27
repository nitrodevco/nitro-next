// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ITraxSongInfoSong } from './ITraxSongInfoSong';

export const TraxSongInfoSongParser = (wrapper: IMessageDataWrapper): ITraxSongInfoSong => ({
    id: wrapper.readInt(),
    code: wrapper.readString(),
    songName: wrapper.readString(),
    data: wrapper.readString(),
    length: wrapper.readInt(),
    creator: wrapper.readString(),
});
