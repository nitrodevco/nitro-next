import { FigureSetIdsEventMessage } from '@nitrodevco/nitro-packets';

import { onPurchasableClothingFigureSetIds } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The server answers binding clothing furni with the owned sets and bound furni again; the figure
 * the dialog showed goes on when they list the furni.
 */
export const registerRoomPurchasableClothingHandlers = ({ send, subscribe }: WebSocketConnection) => subscribeAll(subscribe, [
    on(FigureSetIdsEventMessage, data => onPurchasableClothingFigureSetIds(send, data.boundFurnitureNames)),
]);
