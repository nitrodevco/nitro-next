// Body filled by hand: the packet sync must not replace it.
import { IWiredUserVariablesElement } from './IWiredUserVariablesElement';

/** One page of the holders of a permanent user variable, with the filters it was made with. */
export interface IWiredUserVariablesPage {
    variableId: string;
    totalEntries: number;
    /** 1-based. */
    currentPage: number;
    /** The page size the server used. */
    amount: number;
    elements: IWiredUserVariablesElement[];
    /** The user type the page is narrowed to, -1 for all. Read before the sort type, sent after it. */
    userTypeFilter: number;
    sortTypeFilter: number;
}
