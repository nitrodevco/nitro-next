// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IPlayListData } from './IPlayListData';

export const PlayListDataParser = (wrapper: IMessageDataWrapper): IPlayListData => ({
    id: wrapper.readInt(),
    length: wrapper.readInt(),
    songName: wrapper.readString(),
    creator: wrapper.readString(),
});
