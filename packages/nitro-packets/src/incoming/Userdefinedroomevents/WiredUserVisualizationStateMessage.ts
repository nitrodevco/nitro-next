import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { parseWiredVisualizationState, WiredVisualizationStateType } from './Data/WiredVisualizationStateParser';

export type WiredUserVisualizationStateMessageType = WiredVisualizationStateType;

/**
 * The room's wired Set Visibility and Set Highlight states on users, pets and bots (by room index),
 * for a player walking in.
 */
export class WiredUserVisualizationStateMessage implements IIncomingPacket<WiredUserVisualizationStateMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUserVisualizationStateMessageType {
        return parseWiredVisualizationState(wrapper);
    }
}
