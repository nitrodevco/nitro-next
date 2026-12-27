// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The wired preferences, under the names `AccountPreferencesEventMessage` delivers them by. */
export type WiredSetPreferencesComposerType = {
    /** Show the wired menu button in the room tools. */
    wiredMenuButton: boolean;
    /** Show the inspect button on furni and user info. */
    wiredInspectButton: boolean;
    playTestMode: boolean;
    showAllNotifications: boolean;
    /** The wired editor skin, `AccountPreferencesEventMessage.wiredUIStyle`. */
    wiredUIStyle: string;
};

/**
 * Seven values for five arguments, as in Flash. After `playTestMode` comes a literal 0, the slot
 * `AccountPreferencesEventMessage.variableSyntaxMode` comes back in, which this client has no
 * setting for. Then a literal false for `wiredWhisperDisabled`, a setting Habbo took out. The server
 * answers with a fresh `AccountPreferencesEventMessage`.
 */
export class WiredSetPreferencesComposer implements IOutgoingPacket<WiredSetPreferencesComposerType> {
    public constructor(private params: WiredSetPreferencesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.wiredMenuButton,
            this.params.wiredInspectButton,
            this.params.playTestMode,
            0,
            false,
            this.params.showAllNotifications,
            this.params.wiredUIStyle,
        ];
    }
}
