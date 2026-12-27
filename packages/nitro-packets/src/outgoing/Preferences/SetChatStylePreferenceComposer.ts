// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The bubble style the user's messages go out in and the chat font size mode (0-4). A change to
 * either sends both.
 */
export type SetChatStylePreferenceComposerType = {
    preferredChatStyle: number;
    chatFontSizeMode: number;
};

export class SetChatStylePreferenceComposer implements IOutgoingPacket<SetChatStylePreferenceComposerType> {
    public constructor(private params: SetChatStylePreferenceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.preferredChatStyle,
            this.params.chatFontSizeMode,
        ];
    }
}
