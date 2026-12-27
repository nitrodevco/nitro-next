/**
 * Takes the selected furni out of the room (`REMOVE_FURNI`). No params and no inputs; the advanced
 * input sources are always shown.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const removeFurniAction: WiredElementDefinition<Record<string, never>> = {
    holder: 'action',
    code: ActionTypeCodes.REMOVE_FURNI,
    createForm: () => ({}),
    advancedAlwaysVisible: true,
};
