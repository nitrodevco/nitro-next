// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Named by how the inspection tab uses them. */
export enum WiredSetObjectVariableValueOperation {
    /** A value cell was edited. */
    SetValue = 0,
    /** The variable is given to the object, with `value` when it has one. */
    Create = 1,
    /** The variable is taken away from the object; `value` is 0. */
    Delete = 2,
}

export type WiredSetObjectVariableValueComposerType = {
    /** `WiredVariable.variableTarget`: furni 0, user 1, global -10, context -20. */
    variableTarget: number;
    /** The furni's object id or the user's room index; 0 for a global variable. */
    objectId: number;
    /** `WiredVariable.variableId`. */
    variableId: string;
    value: number;
    operation: WiredSetObjectVariableValueOperation;
};

export class WiredSetObjectVariableValueComposer implements IOutgoingPacket<WiredSetObjectVariableValueComposerType> {
    public constructor(private params: WiredSetObjectVariableValueComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.variableTarget,
            this.params.objectId,
            this.params.variableId,
            this.params.value,
            this.params.operation,
        ];
    }
}
