/**
 * Selects the users performing the chosen avatar action (`USERS_PERFORMING_ACTION`). It matches the
 * `PerformAction` trigger, so the form, the param layout and the view are that trigger's
 * (`PerformActionForm`, `PerformActionView`).
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { createPerformActionForm, PerformActionForm, readPerformActionIntParams, readPerformActionStringParam } from '../trigger/PerformAction';
import { SelectorCodes } from './selectorCodes';

export const usersPerformingActionSelector: WiredElementDefinition<PerformActionForm> = {
    holder: 'selector',
    code: SelectorCodes.USERS_PERFORMING_ACTION,
    createForm: createPerformActionForm,
    readIntParams: readPerformActionIntParams,
    readStringParam: readPerformActionStringParam,
};
