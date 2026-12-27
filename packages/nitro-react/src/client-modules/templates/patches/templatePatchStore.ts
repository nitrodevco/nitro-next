/**
 * The template patches, bindings and arranges extensions have added, as lists a component reads as
 * snapshots: each is a new list whenever it changes.
 */
import { setFramePatchLooks, TemplatePatch } from '@nitrodevco/nitro-theme';
import { useSyncExternalStore } from 'react';

import { ExtensionArrange, ExtensionBinding } from '#base/client-modules/templates/patches/templatePatchEntries';
import { forgetTemplatePatchOwners } from '#base/client-modules/templates/patches/templatePatchRecords';
import { frameLookOf } from '#base/client-modules/templates/patches/templatePatchSets';

let patches: readonly TemplatePatch[] = [];
let bindings: readonly ExtensionBinding[] = [];
let arranges: readonly ExtensionArrange[] = [];
const listeners = new Set<() => void>();

/**
 * Call when the lists change: forgets gone owners' notes, gives `Frame` the patches' looks and
 * redraws readers.
 */
export const templatePatchesChanged = () => {
    forgetTemplatePatchOwners(new Set([ ...patches, ...bindings, ...arranges ].map(entry => entry.owner)));

    // Patches naming a frame of Nitro's own by its id (no `/`, so not a template).
    const list = patches;

    setFramePatchLooks(list.length ? frameId => frameLookOf(list, frameId) : undefined);
    listeners.forEach(listener => listener());
};

export const subscribeTemplatePatches = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const getPatches = () => patches;
export const getBindings = () => bindings;
export const getArranges = () => arranges;

export const setPatches = (list: readonly TemplatePatch[]) => {
    patches = list;
};

export const setBindings = (list: readonly ExtensionBinding[]) => {
    bindings = list;
};

export const setArranges = (list: readonly ExtensionArrange[]) => {
    arranges = list;
};

export const useTemplatePatchList = () => useSyncExternalStore(subscribeTemplatePatches, getPatches);

/** For the inspector. */
export const templatePatchList = (): readonly TemplatePatch[] => patches;
