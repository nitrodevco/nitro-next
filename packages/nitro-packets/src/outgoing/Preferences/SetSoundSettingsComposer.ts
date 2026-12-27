// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Flash holds each volume as 0..1 and sends it as an int percentage. Its composer is constructed
 * `(trax, furni, generic)` and pushes them back to front, so the wire order is the one
 * `AccountPreferencesEventMessage` reads them back in.
 */
export type SetSoundSettingsComposerType = {
    /** The client's own sounds, 0..100. */
    uiVolume: number;
    furniVolume: number;
    traxVolume: number;
    /** The sounds wired play; left out of the packet when there is none to send. */
    wiredVolume?: number;
};

export class SetSoundSettingsComposer implements IOutgoingPacket<SetSoundSettingsComposerType> {
    public constructor(private params: SetSoundSettingsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.uiVolume,
            this.params.furniVolume,
            this.params.traxVolume,
            ...(((this.params.wiredVolume ?? -1) >= 0) ? [ this.params.wiredVolume as number ] : []),
        ];
    }
}
