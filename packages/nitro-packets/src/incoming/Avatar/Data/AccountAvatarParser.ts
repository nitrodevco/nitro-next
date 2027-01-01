import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IAccountAvatar } from './IAccountAvatar';

export const AccountAvatarParser = (wrapper: IMessageDataWrapper): IAccountAvatar => ({
    id: wrapper.readString(),
    name: wrapper.readString(),
    figure: wrapper.readString(),
});
