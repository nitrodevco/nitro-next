import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The wire only carries the flood sensitivity; the remaining values are fixed defaults. */
export const RoomChatSettingsParser = (wrapper: IMessageDataWrapper) => {
    return {
        floodSensitivity: wrapper.readInt(),
    };
};
