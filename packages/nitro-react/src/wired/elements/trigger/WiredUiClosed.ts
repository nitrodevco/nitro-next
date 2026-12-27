/** Fires when the window of a wired UI furni closes for a user (`wf_trg_ui_closed`). */
import { WIRED_UI_SOURCES } from '../../common/wiredUiElements';
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const wiredUiClosedTrigger = { ...noInputElement('trigger', TriggerConfCodes.WIRED_UI_CLOSED), ...WIRED_UI_SOURCES };
