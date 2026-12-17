/**
 * The samples a wired box may play (build 140) - the trax editor's: 72 sets of nine, numbered one
 * after another, and two later sets with numbers of their own. The files are the ones the trax songs
 * and the sound blocks download (`getSoundSampleUrl`).
 */

/** Samples in a set. */
export const WIRED_SAMPLES_PER_SET = 9;

/** Sets 1 to 72 follow each other from sample 1. */
const CONSECUTIVE_SETS = 72;

/** The other sets, by the number of their first sample. */
const OTHER_SETS: Record<number, number> = { 80: 737, 81: 746 };

/** The sets on offer, the two later ones first, as the build lists them. */
export const WIRED_SAMPLE_SETS: readonly number[] = [
    ...Object.keys(OTHER_SETS).map(Number).sort((a, b) => a - b),
    ...Array.from({ length: CONSECUTIVE_SETS }, (_, index) => index + 1),
];

/** The sample at `position` (1 to 9) of a set; 0 when there is none. */
export const getWiredSampleId = (setId: number, position: number): number => {
    if ((position < 1) || (position > WIRED_SAMPLES_PER_SET)) return 0;

    if ((setId >= 1) && (setId <= CONSECUTIVE_SETS)) return ((setId - 1) * WIRED_SAMPLES_PER_SET) + position;

    const first = OTHER_SETS[setId];

    return first ? (first + position - 1) : 0;
};

/** Whether a sample is in one of the sets: nothing else is downloaded or played. */
export const isWiredSample = (sampleId: number): boolean => {
    if ((sampleId >= 1) && (sampleId <= (CONSECUTIVE_SETS * WIRED_SAMPLES_PER_SET))) return true;

    return Object.values(OTHER_SETS).some(first => (sampleId >= first) && (sampleId < (first + WIRED_SAMPLES_PER_SET)));
};
