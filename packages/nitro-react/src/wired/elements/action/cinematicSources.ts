/**
 * The input sources of build 140's cinematic boxes. All of them act on the camera of "affected users",
 * the box's first user source; the ones that also have a subject (what the camera looks at, or who
 * speaks) take furni or users for it and save which as "the subject is a user".
 */
import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER, type WiredElementDefinition } from '../../WiredElement';

const VIEWERS_TITLE = 'wiredfurni.params.cinematic.viewers';

/** A box with the affected users only. */
export const CINEMATIC_VIEWER_SOURCES = {
    userSelectionTitle: () => VIEWERS_TITLE,
    advancedAlwaysVisible: true,
};

/** The merged source that is the subject; the other one is the affected users'. */
export const CINEMATIC_SUBJECT_SOURCE = 0;

export interface CinematicSubjectForm {
    subjectIsUser: boolean;
}

/** What `UnknownDefaultActionType_9c7dc3` gives the boxes built on it: the subject and the affected users, both merged sources. */
export const cinematicSubjectSources = <F extends CinematicSubjectForm>(subjectTitle: string) => ({
    mergedSelections: [ [ 0, 1 ], [ -1, 0 ] ],
    mergedSelectionTitle: id => ((id === CINEMATIC_SUBJECT_SOURCE) ? subjectTitle : VIEWERS_TITLE),
    getMergedType: (form, id) => (((id !== CINEMATIC_SUBJECT_SOURCE) || form.subjectIsUser) ? WIRED_SOURCE_USER : WIRED_SOURCE_FURNI),
    setMergedType: (form, id, sourceType) => ((id === CINEMATIC_SUBJECT_SOURCE) ? { ...form, subjectIsUser: sourceType === WIRED_SOURCE_USER } : form),
    // The affected users can only be users.
    mergedSourceOptions: (_form, id) => ((id === CINEMATIC_SUBJECT_SOURCE) ? null : [ WIRED_SOURCE_USER ]),
    hasCustomTypePicker: id => (id !== CINEMATIC_SUBJECT_SOURCE),
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
}) satisfies Partial<WiredElementDefinition<F>>;
