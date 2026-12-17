/**
 * Build 140's `UnknownDefaultActionType_46702a` - sets who sees the speech that triggered the stack,
 * and the colour of the mark its readers get.
 *
 * Int params: `[ colour ]`, the place in `SPEECH_VISIBILITY_COLORS` (the build's `UnknownClass_1795c4`);
 * one outside the table opens as the first. The box only works stacked with "User Says Keyword", which
 * the server tells with the box (`wiredContext.speechVisibilityEnabled`).
 */
import { SPEECH_VISIBILITY_COLORS } from '#base/chat';

import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';

export interface SpeechVisibilityActionForm {
    color: number;
}

export const speechVisibilityAction: WiredElementDefinition<SpeechVisibilityActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.SPEECH_VISIBILITY,
    createForm: triggerable => ({ color: SPEECH_VISIBILITY_COLORS[getWiredInt(triggerable, 0)] ?? SPEECH_VISIBILITY_COLORS[0] }),
    readIntParams: form => [ SPEECH_VISIBILITY_COLORS.indexOf(form.color) ],
    allowDelaying: false,
    userSelectionTitle: () => 'wiredfurni.params.speech_visibility.audience',
    advancedAlwaysVisible: true,
};
