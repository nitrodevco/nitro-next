/**
 * The two chat preferences `SetChatStylePreferenceComposer` carries. Both are always sent, so
 * changing the bubble style keeps the font size mode on the server and the other way round.
 */
import { SetChatStylePreferenceComposer } from '@nitrodevco/nitro-packets';
import { clampChatFontSizeMode } from '@nitrodevco/nitro-theme/chat';

import { Send } from '#base/context/communication';
import { userStore } from '#base/context/user';

export const setPreferredChatStyle = (send: Send, preferredChatStyle: number) => {
    const { setPreferredChatStyle: setStyle, chatSizePreference } = userStore.getState();

    setStyle(preferredChatStyle);

    send(new SetChatStylePreferenceComposer({ preferredChatStyle, chatFontSizeMode: chatSizePreference }));
};

/** Clamped to 0-4. Sent even when the mode is the one already set, as in Flash. */
export const setChatFontSizeMode = (send: Send, mode: number) => {
    const { setChatSizePreference, preferredChatStyle } = userStore.getState();
    const chatFontSizeMode = clampChatFontSizeMode(mode);

    setChatSizePreference(chatFontSizeMode);

    send(new SetChatStylePreferenceComposer({ preferredChatStyle, chatFontSizeMode }));
};
