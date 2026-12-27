// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredGetAllVariableHoldersComposerType = {
    /** `WiredVariable.variableId` of the variable selected in the overview tab. */
    variableId: string;
};

/** Answered by `WiredAllVariableHoldersMessage`. */
export class WiredGetAllVariableHoldersComposer implements IOutgoingPacket<WiredGetAllVariableHoldersComposerType> {
    public constructor(private params: WiredGetAllVariableHoldersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.variableId,
        ];
    }
}
