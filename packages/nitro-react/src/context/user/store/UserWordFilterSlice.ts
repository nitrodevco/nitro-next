/**
 * The account's own word filter, as the settings window shows and edits it. The server owns the
 * list: every change is applied from its answer, never optimistically, which is how Flash keeps a
 * refused word out of the list.
 */
import { StateCreator } from 'zustand';

/** The word is now filtered. */
export const CUSTOM_FILTER_RESULT_ADDED = 1;
/** The word is no longer filtered. */
export const CUSTOM_FILTER_RESULT_REMOVED = 3;

type State = {
    /** In the order the server lists them; Flash appends an added word to the end. */
    filteredWords: string[];
    /**
     * The selected row, which the remove button acts on. Dropped on every add and remove so a stale
     * index never removes the wrong word.
     */
    selectedWordIndex: number;
};

type Actions = {
    /** The list as it stands; words already held are kept in place. */
    setFilteredWords: (words: string[]) => void;
    /** One word added or removed by result code; anything else is ignored. */
    applyCustomFilterResult: (result: number, word: string) => void;
    setSelectedWordIndex: (selectedWordIndex: number) => void;
};

export const UserWordFilterSliceInitialState: State = {
    filteredWords: [],
    selectedWordIndex: -1,
};

export type UserWordFilterSlice = State & Actions;

export const createUserWordFilterSlice: StateCreator<UserWordFilterSlice, [], [], State & Actions> = set => ({
    ...UserWordFilterSliceInitialState,
    setFilteredWords: words => set((x) => {
        const merged = [ ...x.filteredWords ];

        // Flash pushes only what it does not already hold, so a second answer does not duplicate.
        for (const word of words) if (!merged.includes(word)) merged.push(word);

        return { filteredWords: merged, selectedWordIndex: -1 };
    }),
    applyCustomFilterResult: (result, word) => set((x) => {
        if (result === CUSTOM_FILTER_RESULT_ADDED) {
            if (x.filteredWords.includes(word)) return x;

            return { filteredWords: [ ...x.filteredWords, word ], selectedWordIndex: -1 };
        }

        if (result === CUSTOM_FILTER_RESULT_REMOVED) {
            if (!x.filteredWords.includes(word)) return x;

            return { filteredWords: x.filteredWords.filter(held => held !== word), selectedWordIndex: -1 };
        }

        return x;
    }),
    setSelectedWordIndex: selectedWordIndex => set({ selectedWordIndex }),
});
