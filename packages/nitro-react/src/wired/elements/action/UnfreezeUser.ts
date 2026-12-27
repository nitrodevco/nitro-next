/**
 * Lets the selected users walk again after a freeze (`UNFREEZE_USER`). No params and no inputs, only
 * the user selection.
 */
import { noInputElement } from '../../WiredElement';
import { ActionTypeCodes } from './actionCodes';

export const unfreezeUserAction = noInputElement('action', ActionTypeCodes.UNFREEZE_USER);
