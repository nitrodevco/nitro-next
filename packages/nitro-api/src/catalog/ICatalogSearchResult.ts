import { ICatalogNode } from './ICatalogNode';
import { IPurchasableOffer } from './IPurchasableOffer';

/** A row of the search's navigation list: the page, and the depth `addSearchResultToList` draws it at. */
export interface ICatalogSearchNode {
    readonly node: ICatalogNode;
    readonly depth: number;
}

export interface ICatalogSearchResult {
    readonly searchValue: string;
    readonly offers: IPurchasableOffer[];
    readonly nodes: ICatalogSearchNode[];
    /**
     * `deactivateCurrentNode`: the active path when the search ran. The search leaves every row
     * inactive; once the path changes, its last node has the active look.
     */
    readonly deactivatedNodes: ICatalogNode[];
}
