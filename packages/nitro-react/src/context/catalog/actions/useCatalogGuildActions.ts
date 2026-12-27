import { useCatalogStoreApi } from '../useCatalogStoreApi';

/**
 * The guild selector registers through `commands/catalog/catalogGuildCommands` (which also asks for
 * the memberships) and unregisters with `unregisterGuildSelectorWidget` when it goes.
 */
export const useCatalogGuildActions = () => {
    const state = useCatalogStoreApi().getState();

    return {
        setGuildSelectorWidget: state.setGuildSelectorWidget,
        unregisterGuildSelectorWidget: state.unregisterGuildSelectorWidget,
    };
};
