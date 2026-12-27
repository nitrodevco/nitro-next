/** Fires when one of the picked furni changes state (is used). */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const useStuffTrigger = noInputElement('trigger', TriggerConfCodes.USE_STUFF);
