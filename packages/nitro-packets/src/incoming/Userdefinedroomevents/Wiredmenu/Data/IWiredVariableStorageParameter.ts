// Body filled by hand: the packet sync must not replace it.
/** The stored value of one permanent variable. */
export interface IWiredVariableStorageParameter {
    /** Only in `IWiredUserPermanentVariablesList`; in a `IWiredUserVariablesPage` the page names the variable. */
    variableId?: string;
    value: number;
    /** A long. */
    creationTime: number;
    creationTimeStr: string;
    /** A long. */
    lastUpdateTime: number;
    lastUpdateTimeStr: string;
}
