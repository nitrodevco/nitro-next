import { useCatalogStore } from '../useCatalogStore';

/** `undefined` until the index arrives. Use inside `CatalogContextProvider`. */
export const useCatalogRootNode = () => useCatalogStore(x => x.rootNode);
