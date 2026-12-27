import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IFlatController } from './IFlatController';

/** Rights holders and banned users are the same pair on the wire. */
export const FlatControllerParser = (wrapper: IMessageDataWrapper): IFlatController => ({
    userId: wrapper.readInt(),
    userName: wrapper.readString(),
});
