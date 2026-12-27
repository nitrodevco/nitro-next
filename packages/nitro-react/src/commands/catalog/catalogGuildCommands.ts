/**
 * The catalogue's group calls: the guild selector widgets and the buy group button
 * (`GuildMembershipsController`, `BuyGuildWidget`).
 */
import { GetGuildCreationInfoComposer, GetGuildMembershipsComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogGuildSelector, CatalogStore, getCreatedCatalogStores } from '#base/context/catalog';
import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';

/** Sets the widget the memberships go to and asks for them. */
export const registerGuildSelectorWidget = (send: Send, store: StoreApi<CatalogStore>, widget: CatalogGuildSelector) => {
    store.getState().setGuildSelectorWidget(widget);

    send(new GetGuildMembershipsComposer({}));
};

/**
 * The group manager saved a group's name, badge or colours, so a guild selector on show asks for the
 * memberships again.
 */
export const refreshGuildSelector = (send: Send) => {
    if (!getCreatedCatalogStores().some(store => !!store.getState().guildSelectorWidget)) return;

    send(new GetGuildMembershipsComposer({}));
};

/** Asks for what the group creator needs (the answer opens it) and closes the catalogue. */
export const startGuildPurchase = (send: Send) => {
    send(new GetGuildCreationInfoComposer({}));

    systemStore.getState().hideWindow('catalog');
};
