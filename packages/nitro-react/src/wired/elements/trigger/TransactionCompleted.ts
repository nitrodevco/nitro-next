/** Fires when a transaction through the room's wired contracts completes. */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const transactionCompletedTrigger = noInputElement('trigger', TriggerConfCodes.TRANSACTION_COMPLETED);
