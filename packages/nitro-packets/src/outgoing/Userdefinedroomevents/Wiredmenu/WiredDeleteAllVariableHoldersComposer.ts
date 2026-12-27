// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredDeleteAllVariableHoldersComposerType = {
    /** `WiredVariable.variableId` of the variable to take away from everything that holds it. */
    variableId: string;
};

export class WiredDeleteAllVariableHoldersComposer implements IOutgoingPacket<WiredDeleteAllVariableHoldersComposerType> {
    public constructor(private params: WiredDeleteAllVariableHoldersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.variableId,
        ];
    }
}
