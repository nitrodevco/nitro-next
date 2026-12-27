/**
 * The answers the catalogue's song disk page waits for: each song id goes into
 * `CatalogMediaSlice.officialSongIds`, where the widget finds the id for the code it asked for.
 *
 * The song's length is not read here: `registerSoundManagerHandlers` already keeps every song the
 * client is told about in `soundStore.songInfoById`, which stands in for Flash's song cache.
 */
import { OfficialSongIdMessage } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogStore } from '#base/context/catalog';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerCatalogMediaHandlers = (store: StoreApi<CatalogStore>, { subscribe }: WebSocketConnection) => {
    const { setOfficialSongId } = store.getState();

    return subscribeAll(subscribe, [
        on(OfficialSongIdMessage, data => setOfficialSongId(data.officialSongId, data.songId)),
    ]);
};
