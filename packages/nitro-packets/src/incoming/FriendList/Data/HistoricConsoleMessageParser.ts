// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IHistoricConsoleMessage } from './IHistoricConsoleMessage';
import { InstantMessageContentParser } from './InstantMessageContentParser';

/** The sender, then the typed content, then when it was sent. */
export const HistoricConsoleMessageParser = (wrapper: IMessageDataWrapper): IHistoricConsoleMessage => {
    const senderId = wrapper.readInt();
    const senderName = wrapper.readString();
    const senderFigure = wrapper.readString();
    const content = InstantMessageContentParser(wrapper);

    return {
        senderId,
        senderName,
        senderFigure,
        message: content.messageText,
        habbiconId: content.habbiconId,
        secondsSinceSent: wrapper.readInt(),
        messageId: wrapper.readString(),
    };
};
