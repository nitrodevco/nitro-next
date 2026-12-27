/** Resets the room's wired timers (`RESET`). No params and no inputs; the dialog is 6% wider. */
import type { WiredElementDefinition } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const resetTimersAction: WiredElementDefinition<Record<string, never>> = {
    holder: 'action',
    code: ActionTypeCodes.RESET,
    createForm: () => ({}),
    widthModifier: 1.06,
};
