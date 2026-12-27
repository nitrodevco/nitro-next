import { useCatalogStore } from '../useCatalogStore';

/** Normal or Builders Club. Use inside `CatalogContextProvider`. */
export const useCatalogType = () => useCatalogStore(x => x.catalogType);
