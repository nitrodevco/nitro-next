/** Fires once when the room initializes, before any other trigger (`RoomInitialized`). */
import type { WiredElementDefinition } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const roomInitializedTrigger: WiredElementDefinition<Record<string, never>> = {
    holder: 'trigger',
    code: TriggerConfCodes.INITIALIZATION,
    widthModifier: 1.5,
    createForm: () => ({}),
};
