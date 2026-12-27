/**
 * The picked furni move towards the nearest user (`CHASE`). No params and no inputs, only the furni
 * selection.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const chaseAction = noInputElement('action', ActionTypeCodes.CHASE);
