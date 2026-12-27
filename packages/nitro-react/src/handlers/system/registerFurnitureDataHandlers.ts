/**
 * Loads the furnidata again when a catalogue publish says it changed. Registered once, not by each
 * catalogue window's store, so the file is fetched once.
 */
import { CatalogPublishedMessage } from '@nitrodevco/nitro-packets';

import { loadFurnitureData } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerFurnitureDataHandlers = ({ subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    on(CatalogPublishedMessage, (data) => {
        if (data.newFurniDataHash) void loadFurnitureData(data.newFurniDataHash);
    }),
]);
