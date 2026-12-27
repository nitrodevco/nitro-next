// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type AvatarEffectSelectedComposerType = {
    /** The effect's type id - the same number the avatar wears. */
    effectType: number;
};

export class AvatarEffectSelectedComposer implements IOutgoingPacket<AvatarEffectSelectedComposerType> {
    public constructor(private params: AvatarEffectSelectedComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.effectType,
        ];
    }
}
