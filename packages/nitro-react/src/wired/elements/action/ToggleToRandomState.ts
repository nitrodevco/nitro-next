/**
 * Sets each picked furni to a random one of its states (`TOGGLE_TO_RANDOM_STATE`). No params and no
 * inputs, only the furni selection.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const toggleToRandomStateAction = noInputElement('action', ActionTypeCodes.TOGGLE_TO_RANDOM_STATE);
