/**
 * Build 140's `UnknownDefaultConditionType_842386` - the user has the window of a wired UI furni open;
 * inverted, has not. Int params: `[ windows of the same Window Group count too ]`.
 */
import { wiredUiElement } from '../../common/wiredUiElements';
import { ConditionCodes } from './conditionCodes';

export const wiredUiIsOpenCondition = wiredUiElement('condition', ConditionCodes.WIRED_UI_IS_OPEN, ConditionCodes.NOT_WIRED_UI_IS_OPEN);
