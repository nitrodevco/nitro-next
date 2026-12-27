// Body filled by hand: the packet sync must not replace it.
import { ISharedVariable } from './ISharedVariable';
import { IWiredVariable } from './IWiredVariable';

/** The variables other rooms share with this one. */
export interface ISharedVariableList {
    sharedVariables: ISharedVariable[];
    /** The `wiredVariable` of each entry, in the same order: the list a variable picker is given. */
    variables: IWiredVariable[];
}
