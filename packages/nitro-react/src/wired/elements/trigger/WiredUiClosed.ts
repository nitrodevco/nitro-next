/**
 * Build 140's `UnknownDefaultTriggerConf_9a5719` - fires when the window of a wired UI furni closes for a
 * user (`wf_trg_ui_closed` in the hotel's furni data). No params and no inputs, only the furni source.
 */
import { WIRED_UI_SOURCES } from '../../common/wiredUiElements';
import { noInputElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const wiredUiClosedTrigger = { ...noInputElement('trigger', TriggerConfCodes.WIRED_UI_CLOSED), ...WIRED_UI_SOURCES };
