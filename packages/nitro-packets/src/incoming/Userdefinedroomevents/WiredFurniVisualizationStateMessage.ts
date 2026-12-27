import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { parseWiredVisualizationState, WiredVisualizationStateType } from './Data/WiredVisualizationStateParser';

export type WiredFurniVisualizationStateMessageType = WiredVisualizationStateType;

/**
 * The room's wired Set Visibility and Set Highlight states on furni (ids negative for wall items),
 * for a player walking in.
 */
export class WiredFurniVisualizationStateMessage implements IIncomingPacket<WiredFurniVisualizationStateMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredFurniVisualizationStateMessageType {
        return parseWiredVisualizationState(wrapper);
    }
}
