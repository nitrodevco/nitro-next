// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredSetRoomSettingsComposerType = {
    /** Who may modify wired: the bit mask `WiredRoomSettingsMessage.modifyPermissionMask` came in as. */
    modifyPermissionMask: number;
    /** Who may read wired, in the same bits. */
    readPermissionMask: number;
    /** The room's timezone id, as chosen in the settings tab. */
    timezone: string;
};

/** The same three fields `WiredRoomSettingsMessage` delivers. */
export class WiredSetRoomSettingsComposer implements IOutgoingPacket<WiredSetRoomSettingsComposerType> {
    public constructor(private params: WiredSetRoomSettingsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.modifyPermissionMask,
            this.params.readPermissionMask,
            this.params.timezone,
        ];
    }
}
