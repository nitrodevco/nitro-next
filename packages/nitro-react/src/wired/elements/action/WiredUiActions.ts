/**
 * Showing a wired UI furni's window to the selected users, and closing it. Int params: `[ the one
 * checkbox ]`, for showing "close the existing window", for closing "close the window of the same
 * Window Group". The UI furni is the box's furni source.
 */
import { wiredUiElement } from '../../common/wiredUiElements';
import { ActionTypeCodes } from './actionCodes';

export const showWiredUiAction = wiredUiElement('action', ActionTypeCodes.SHOW_WIRED_UI);
export const hideWiredUiAction = wiredUiElement('action', ActionTypeCodes.HIDE_WIRED_UI);
