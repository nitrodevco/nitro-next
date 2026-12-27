/** Fires when one of the picked antennas receives a signal. */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const receiveSignalTrigger = noInputElement('trigger', TriggerConfCodes.RECEIVE_SIGNAL);
