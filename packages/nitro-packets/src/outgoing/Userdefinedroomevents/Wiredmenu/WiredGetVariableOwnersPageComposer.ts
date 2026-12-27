// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredGetVariableOwnersPageComposerType = {
    /** `IWiredVariable.variableId` of a permanent user variable. */
    variableId: string;
    /** 1-based. */
    page: number;
    /** Flash sends `VariableManagementConfig.PAGE_SIZE`. */
    pageSize: number;
    /** The sort dropdown's selection; 0 when the overview tab opens the list. */
    sortType: number;
    /** The user type to narrow to, -1 for all. */
    userTypeFilter: number;
};

/**
 * Answered by `WiredUserVariablesListMessage`. The sort type goes out before the user type, the
 * other way round from how the page reads them back.
 */
export class WiredGetVariableOwnersPageComposer implements IOutgoingPacket<WiredGetVariableOwnersPageComposerType> {
    public constructor(private params: WiredGetVariableOwnersPageComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.variableId,
            this.params.page,
            this.params.pageSize,
            this.params.sortType,
            this.params.userTypeFilter,
        ];
    }
}
