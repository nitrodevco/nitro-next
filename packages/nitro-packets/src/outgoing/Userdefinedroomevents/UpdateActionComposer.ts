// Body filled by hand: the packet sync must not replace it.
import { UpdateWiredComposer, UpdateWiredComposerType } from './UpdateWiredComposer';

export type UpdateActionComposerType = UpdateWiredComposerType & {
    /** The delay slider's value, in half-second pulses. */
    delayInPulses: number;
};

/** The delay goes out as one bare int after `stuffIds`. */
export class UpdateActionComposer extends UpdateWiredComposer<UpdateActionComposerType> {
    protected override definitionSpecifics(): (number | boolean)[] {
        return [
            this.params.delayInPulses,
        ];
    }
}
