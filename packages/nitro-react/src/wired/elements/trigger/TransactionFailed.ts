/**
 * Fires when a transaction through the room's wired contracts fails. It links to the variable that
 * holds the failure reason in the wired menu.
 */
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const TRANSACTION_FAILED_REASON_LINK = 'wiredmenu/open/variable_overview/@event.transaction_failed.reason';

export const transactionFailedTrigger = noInputElement('trigger', TriggerConfCodes.TRANSACTION_FAILED);
