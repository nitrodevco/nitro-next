/**
 * Teleports the selected users onto one of the picked furni (`TELEPORT`).
 *
 * Int params: `[ fast ]`, the one checkbox of `wiredfurni.params.teleport.options`, "Fast
 * teleportation" (1 = on).
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

export interface TeleportActionForm {
    fast: boolean;
}

export const teleportAction: WiredElementDefinition<TeleportActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.TELEPORT,
    createForm: triggerable => ({ fast: getWiredBoolean(triggerable, 0) }),
    readIntParams: form => [ form.fast ? 1 : 0 ],
};
