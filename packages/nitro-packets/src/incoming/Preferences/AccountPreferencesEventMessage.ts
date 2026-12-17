// Body filled by hand from D:\Habbo\packet-tool\out - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type AccountPreferencesEventMessageType = {
    uiVolume: number;
    furniVolume: number;
    traxVolume: number;
    /** Read and discarded by Flash (`AccountPreferencesParser.parse`): the chat is always the free flow, its line-by-line mode is `chatMode`. */
    freeFlowChatDisabled: boolean;
    roomInvitesIgnored: boolean;
    roomCameraFollowDisabled: boolean;
    uiFlags: number;
    preferedChatStyle: number;
    wiredMenuButton: boolean;
    wiredInspectButton: boolean;
    playTestMode: boolean;
    variableSyntaxMode: number;
    /** Read and discarded since build 140, which took the setting out. */
    wiredWhisperDisabled: boolean;
    showAllNotifications: boolean;
    wiredUIStyle: string;
    chatSizePreference: number;
    chatMode: number;
    chatBubbleWidth: number;
    chatScrollSpeed: number;
    /** Who sees you as online in the messenger; 0 is everyone. */
    onlineIndicatorPreference: number;
    /** Build 140: the wired keyboard's layout - 0 qwerty, 1 azerty, 2 qwertz. */
    keyboardLayout: number;
    /** Build 140: the volume of the sounds wired play, 0..100; -1 when not sent, which changes nothing. */
    wiredVolume: number;
};

export class AccountPreferencesEventMessage implements IIncomingPacket<AccountPreferencesEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): AccountPreferencesEventMessageType {
        const packet: AccountPreferencesEventMessageType = {
            uiVolume: wrapper.readInt(),
            furniVolume: wrapper.readInt(),
            traxVolume: wrapper.readInt(),
            freeFlowChatDisabled: wrapper.readBoolean(),
            roomInvitesIgnored: wrapper.readBoolean(),
            roomCameraFollowDisabled: wrapper.readBoolean(),
            uiFlags: wrapper.readInt(),
            preferedChatStyle: wrapper.readInt(),
            wiredMenuButton: wrapper.readBoolean(),
            wiredInspectButton: wrapper.readBoolean(),
            playTestMode: wrapper.readBoolean(),
            variableSyntaxMode: wrapper.readInt(),
            wiredWhisperDisabled: wrapper.readBoolean(),
            showAllNotifications: false,
            wiredUIStyle: '',
            chatSizePreference: 0,
            chatMode: 0,
            chatBubbleWidth: 1,
            chatScrollSpeed: 1,
            onlineIndicatorPreference: 0,
            keyboardLayout: 0,
            wiredVolume: -1,
        };

        // Everything from here on was added to the packet over time; Flash reads each only while
        // bytes remain and otherwise keeps the default above, so an older server still parses.
        if (wrapper.bytesAvailable) packet.showAllNotifications = wrapper.readBoolean();
        if (wrapper.bytesAvailable) packet.wiredUIStyle = wrapper.readString();
        if (wrapper.bytesAvailable) packet.chatSizePreference = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.chatMode = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.chatBubbleWidth = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.chatScrollSpeed = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.onlineIndicatorPreference = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.keyboardLayout = wrapper.readInt();
        if (wrapper.bytesAvailable) packet.wiredVolume = wrapper.readInt();

        return packet;
    }
}
