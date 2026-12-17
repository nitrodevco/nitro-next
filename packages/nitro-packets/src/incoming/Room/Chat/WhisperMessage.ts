// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ChatLinksParser, IChatLink } from './Data/ChatLinkParser';

export type WhisperMessageType = {
    objectId: number;
    text: string;
    gesture: number;
    styleId: number;
    links: IChatLink[];
    trackingId: number;
    /** Whom the line is addressed to, when the server says; -1 otherwise. */
    receiverRoomIndex: number;
    /** The bubble width the server forces for this line (`RoomChatBubbleWidthType`); -1 leaves it to the viewer's setting. */
    chatBubbleWidthOverride: number;
    /** The bubble shows no `name: ` prefix (a bot box with "hide bot name"); false when not sent. */
    hideUsername: boolean;
    /** Where the bubble appears instead of over the speaker, when the server says (`Point`). */
    location: { x: number; y: number } | null;
    /** Build 140: the colour of the mark on a line that only some can hear; -1 for no mark. */
    speechVisibilityColor: number;
};

/** Mirrors the Flash `RoomUserWhisperMessageParser`: user index, text, gesture, style, links, tracking id. */
export class WhisperMessage implements IIncomingPacket<WhisperMessageType> {
    public parse(wrapper: IMessageDataWrapper): WhisperMessageType {
        const packet: WhisperMessageType = {
            objectId: wrapper.readInt(),
            text: wrapper.readString(),
            gesture: wrapper.readInt(),
            styleId: wrapper.readInt(),
            links: ChatLinksParser(wrapper),
            trackingId: wrapper.readInt(),
            receiverRoomIndex: -1,
            chatBubbleWidthOverride: -1,
            hideUsername: false,
            location: null,
            speechVisibilityColor: -1,
        };

        if (wrapper.bytesAvailable) packet.receiverRoomIndex = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.chatBubbleWidthOverride = wrapper.readInt();
        // WIN63-202610121624 `ChatMessageParser.parse`: two more trailing fields, each only if bytes remain.
        if (wrapper.bytesAvailable) packet.hideUsername = wrapper.readBoolean();

        if (wrapper.bytesAvailable) {
            const x = wrapper.readInt();
            const y = wrapper.readInt();
            const hasColor = !!wrapper.bytesAvailable;

            if (hasColor) packet.speechVisibilityColor = wrapper.readInt();

            // With the colour behind it, (-1, -1) is there only to fill the place of a location.
            if (!hasColor || (x !== -1) || (y !== -1)) packet.location = { x, y };
        }

        return packet;
    }
}
