// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RoomDimmerSavePresetComposerType = {
    presetNumber: number;
    effectTypeId: number;
    /** `#RRGGBB`, upper case. */
    colorHex: string;
    brightness: number;
    /** Whether to light the room with this preset straight away, or only store it. */
    apply: boolean;
    /** Keep furniture lights unchanged. */
    keepLights?: boolean;
    objectId: number;
};

export class RoomDimmerSavePresetComposer implements IOutgoingPacket<RoomDimmerSavePresetComposerType> {
    public constructor(private params: RoomDimmerSavePresetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.presetNumber,
            this.params.effectTypeId,
            this.params.colorHex,
            this.params.brightness,
            this.params.apply,
            this.params.keepLights ?? false,
            this.params.objectId,
        ];
    }
}
