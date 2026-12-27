/**
 * The picked furni move away from the nearest user (`FLEE`). No params and no inputs, only the furni
 * selection.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const fleeAction = noInputElement('action', ActionTypeCodes.FLEE);
