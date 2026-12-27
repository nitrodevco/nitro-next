// Body filled by hand: the packet sync must not replace it.
import { IWiredVariableStorageParameter } from './IWiredVariableStorageParameter';

/** One holder of the variable a `IWiredUserVariablesPage` is about. */
export interface IWiredUserVariablesElement {
    /** `RoomObjectUserType` as a number: 1 user, 2 pet, 4 bot. */
    entityType: number;
    entityId: number;
    entityName: string;
    storage: IWiredVariableStorageParameter;
}
