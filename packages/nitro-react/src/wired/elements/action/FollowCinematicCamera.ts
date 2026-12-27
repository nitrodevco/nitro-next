/**
 * Making the camera follow a furni or a user, and closing the speech of a furni or a user. No
 * inputs; int params: `[ the subject is a user ]`.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { type CinematicSubjectForm, cinematicSubjectSources } from './cinematicSources';

const subjectElement = (code: number, subjectTitle: string): WiredElementDefinition<CinematicSubjectForm> => ({
    holder: 'action',
    code,
    createForm: triggerable => ({ subjectIsUser: getWiredBoolean(triggerable, 0) }),
    readIntParams: form => [ form.subjectIsUser ? 1 : 0 ],
    ...cinematicSubjectSources<CinematicSubjectForm>(subjectTitle),
});

export const followCinematicCameraAction = subjectElement(ActionTypeCodes.FOLLOW_CINEMATIC_CAMERA, 'wiredfurni.params.cinematic.subject');
export const closeCinematicSpeechAction = subjectElement(ActionTypeCodes.CLOSE_CINEMATIC_SPEECH, 'wiredfurni.params.cinematic.speech.speakers');
