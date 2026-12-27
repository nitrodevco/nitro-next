/**
 * The catalogue's side of the user's groups (`GuildMembershipsController`). The one guild selector
 * on show registers itself (`commands/catalog/catalogGuildCommands`, which also asks for the
 * memberships) and `GuildMembershipsMessage` is handed to it; with none registered the answer goes
 * nowhere, as in Flash. When the group management window saves a group's look, the memberships are
 * asked for again while a widget is registered.
 */
import type { IHabboGroupEntryData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** What the controller calls on the registered `GuildSelectorCatalogWidget`. */
export interface CatalogGuildSelector {
    populateAndSelectFavorite: (guilds: IHabboGroupEntryData[]) => void;
    selectFirstOffer: () => void;
}

type State = {
    guildSelectorWidget: CatalogGuildSelector | undefined;
};

type Actions = {
    setGuildSelectorWidget: (guildSelectorWidget: CatalogGuildSelector) => void;
    /** Only the registered widget can unregister. */
    unregisterGuildSelectorWidget: (guildSelectorWidget: CatalogGuildSelector) => void;
};

export const CatalogGuildSliceInitialState: State = {
    guildSelectorWidget: undefined,
};

export type CatalogGuildSlice = State & Actions;

export const createCatalogGuildSlice: StateCreator<CatalogGuildSlice, [], [], CatalogGuildSlice> = set => ({
    ...CatalogGuildSliceInitialState,
    setGuildSelectorWidget: guildSelectorWidget => set({ guildSelectorWidget }),
    unregisterGuildSelectorWidget: guildSelectorWidget => set(x => ((x.guildSelectorWidget === guildSelectorWidget) ? { guildSelectorWidget: undefined } : x)),
});
