/**
 * Build 140's `UnknownDefaultActionType_de9cfa` (shows a wired UI furni's window to the selected
 * users) and `UnknownDefaultActionType_cd59a2` (closes it). Int params: `[ the one checkbox ]` - for
 * the first "close the existing window", for the second "close the window of the same Window Group".
 * The UI furni is the box's furni source.
 */
import { wiredUiElement } from '../../common/wiredUiElements';
import { ActionTypeCodes } from './actionCodes';

export const showWiredUiAction = wiredUiElement('action', ActionTypeCodes.SHOW_WIRED_UI);
export const hideWiredUiAction = wiredUiElement('action', ActionTypeCodes.HIDE_WIRED_UI);
