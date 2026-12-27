// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

import { WiredSetObjectVariableValueOperation } from './WiredSetObjectVariableValueComposer';

export type WiredSetUserPermanentVariableComposerType = {
    /** `RoomObjectUserType` as a number: 1 user, 2 pet, 4 bot. */
    entityType: number;
    entityId: number;
    /** `IWiredVariable.variableId`. */
    variableId: string;
    /** 0 for a delete, and for a variable without a value. */
    value: number;
    operation: WiredSetObjectVariableValueOperation;
};

/** Answered by `WiredSetUserPermanentVariableResultMessage`. */
export class WiredSetUserPermanentVariableComposer implements IOutgoingPacket<WiredSetUserPermanentVariableComposerType> {
    public constructor(private params: WiredSetUserPermanentVariableComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.entityType,
            this.params.entityId,
            this.params.variableId,
            this.params.value,
            this.params.operation,
        ];
    }
}
