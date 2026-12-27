/**
 * The contract every wired box type is ported against (Flash's `DefaultElement` and its per-holder
 * extensions).
 *
 * Flash elements are stateful widget trees. Here the widget state is a plain form object:
 * `createForm` decodes the triggerable's params into named fields, the `read*` functions are pure
 * functions of the form, and the element's view (`views/wired-setup/elements/**`) renders it with
 * the wired kit and edits it through `setForm`.
 *
 * The form lives in the wired store while a box is being edited, so copy/paste, reset and the save
 * path read it without reaching into a component.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import type { FC } from 'react';

import { getWiredBoolean, type WiredTriggerable } from './WiredTriggerable';

/** Which of the six element holders a box belongs to. */
export type WiredHolderKey = 'trigger' | 'action' | 'condition' | 'addon' | 'selector' | 'variable';

/** What an input source section selects. */
export const WIRED_SOURCE_FURNI = 0;
export const WIRED_SOURCE_USER = 1;
export const WIRED_SOURCE_MERGED = 2;

/**
 * What one element instance remembers between edits, which `createForm` does not reset (see
 * `WiredElementMemorySlice`). Each element names and reads its own entries.
 */
export type WiredElementMemory = Readonly<Record<string, unknown>>;

/** A group an element's group dropdown lists. */
export interface WiredGuildMembership {
    groupId: number;
    groupName: string;
}

/** What an element may ask of its surroundings without importing a store. */
export interface WiredElementContext {
    /** The localized `key` (the key itself when missing), with optional `%param%` replacements. */
    localize: (key: string, replacements?: Record<string, string>) => string;
    configBoolean: (key: string) => boolean;
    configString: (key: string) => string;
    /** Whether the config variable is set, even to an empty value. */
    configHas: (key: string) => boolean;
    menuEnabled: boolean;
    hasWritePermission: boolean;
    userId: number;
    roomId: number;
    /** The user's groups from the last `GuildMemberships`. */
    guildMemberships: readonly WiredGuildMembership[];
    /** The room's achievements from `WiredEnvironment`. */
    achievementsInRoom: readonly string[];
    /**
     * The room's variables of the box being edited, which `readVariableIds` checks a picker's
     * selection against.
     */
    roomVariables: readonly IWiredVariable[];
    /** The memory of the element instance serving `holder` / `code`; `{}` until it remembers something. */
    elementMemory: (holder: WiredHolderKey, code: number) => WiredElementMemory;
}

/** The header button, picked by the element's class. */
export type WiredHeaderButton = 'none' | 'snapshot' | 'variable' | 'logs' | 'apiDocs';

/** An element with a source type selector in the frame header. */
export interface WiredHeaderSourceTypeSelector<F> {
    options: (triggerable: WiredTriggerable, ctx: WiredElementContext) => number[];
    get: (form: F) => number;
    set: (form: F, sourceType: number) => F;
}

export interface WiredElementDefinition<F> {
    holder: WiredHolderKey;
    /** The box type the server sends in the triggerable. */
    code: number;
    /** The inverted twin served by the same element (conditions, selectors). */
    negativeCode?: number;

    /** The triggerable decoded into the form. */
    createForm: (triggerable: WiredTriggerable, ctx: WiredElementContext) => F;
    /** Default `[]`. */
    readIntParams?: (form: F, ctx: WiredElementContext) => number[];
    /** Default `[]`. */
    readVariableIds?: (form: F, ctx: WiredElementContext) => string[];
    /** Default `''`. */
    readStringParam?: (form: F, ctx: WiredElementContext) => string;
    /** A localized message when the form cannot be saved, otherwise `null`. */
    validate?: (form: F, ctx: WiredElementContext) => string | null;
    /** A confirm dialog to show before saving (texts localized). */
    requireConfirmation?: (form: F, ctx: WiredElementContext) => { title: string; body: string } | null;

    /** Shows the header's "apply snapshot" button and forces furni picking. */
    hasStateSnapshot?: boolean;
    /** Actions only, default `true`. */
    allowDelaying?: boolean;
    /** Default `hasStateSnapshot`. */
    forceFurniSelection?: (form: F) => boolean;
    /** Default `false`. */
    forceHidePickFurniInstructions?: boolean;
    /** Default `false`. */
    advancedAlwaysVisible?: boolean;
    /** Default `false`. */
    usingCustomAdvancedSettings?: (form: F) => boolean;
    /**
     * Default `1`. A function of the form for an element whose width follows its state
     * (`InNeighborhood`'s big mode).
     */
    widthModifier?: number | ((form: F) => number);
    /** Default `false`. */
    allowScrolling?: boolean;

    /** Localization key. Default `wiredfurni.params.sources.furni.title`. */
    furniSelectionTitle?: (id: number) => string;
    /** Localization key. Default `wiredfurni.params.sources.users.title`. */
    userSelectionTitle?: (id: number) => string;
    /** `[ furniSelectionId, userSelectionId ]` pairs shown as one section. */
    mergedSelections?: [ number, number ][];
    /** Localization key. Default `wiredfurni.params.sources.merged.title`. */
    mergedSelectionTitle?: (id: number) => string;
    getMergedType?: (form: F, id: number) => number;
    setMergedType?: (form: F, id: number, sourceType: number) => F;
    /** Extra source types (`VariableExtraSourceTypes`). */
    getCustomSourcesForMergedType?: (id: number) => number[];
    /**
     * Overrides the merged source options with exactly these source types, whatever
     * `wired.variables.context_visible` says. `null` leaves the id to the default.
     */
    mergedSourceOptions?: (form: F, id: number) => number[] | null;
    /** The element draws the merged type picker itself. */
    hasCustomTypePicker?: (id: number) => boolean;
    isInputSourceDisabled?: (form: F, id: number, sourceType: number) => boolean;

    /**
     * What the element writes into the triggerable while it is edited (the context menu add-on
     * narrows the user sources its header type allows): the patch for a form, `null` for none. The
     * store applies it when the edit starts and after every form change.
     */
    adjustTriggerable?: (form: F, triggerable: WiredTriggerable) => Partial<WiredTriggerable> | null;

    headerSourceTypeSelector?: WiredHeaderSourceTypeSelector<F>;
    /** `WriteToLogs` shows the logs button, `VariablesWebApiAddon` the api docs button. */
    headerButton?: Extract<WiredHeaderButton, 'logs' | 'apiDocs'>;
    /**
     * What the element keeps for the next edit of what changes while the widgets are edited (a grown
     * option list, a captured figure, a preferred size). The core merges the answer into the
     * element's memory after `createForm` and every form change.
     */
    rememberOnEdit?: (form: F) => WiredElementMemory | null;
    /**
     * What the element keeps from reading the form. The core merges the answer into the element's
     * memory whenever it reads the form, on a save or a copy.
     */
    rememberOnRead?: (form: F) => WiredElementMemory | null;

    /** The variable element's initial name; shows "view in menu" when not empty. */
    initialVariableName?: (form: F) => string;
}

export interface WiredElementViewProps<F> {
    form: F;
    /** Merges a patch into the form, or replaces it through an updater. */
    setForm: (update: Partial<F> | ((form: F) => F)) => void;
    triggerable: WiredTriggerable;
    ctx: WiredElementContext;
}

/** An element with `INPUTS_TYPE_NONE` has no view. */
export type WiredElementView<F> = FC<WiredElementViewProps<F>>;

/**
 * One registry entry. The form type is erased, as the registry only ever hands a form back to the
 * element that made it.
 */
export interface WiredElementEntry {
    definition: WiredElementDefinition<unknown>;
    View?: WiredElementView<unknown>;
}

/** An element with no params and no inputs: its holder and code, and an empty form. */
export const noInputElement = (holder: WiredHolderKey, code: number): WiredElementDefinition<Record<string, never>> => ({ holder, code, createForm: () => ({}) });

/** The form of an element whose int params are its checkboxes only: one flag per checkbox, in order. */
export interface WiredFlagsForm {
    flags: boolean[];
}

/**
 * An element whose int params are one flag per checkbox and nothing else (1 / 0). The element adds
 * whatever else it has.
 */
export const flagsElement = (holder: WiredHolderKey, code: number, checkboxes: readonly unknown[]): WiredElementDefinition<WiredFlagsForm> => ({
    holder,
    code,
    createForm: triggerable => ({ flags: checkboxes.map((_, index) => getWiredBoolean(triggerable, index)) }),
    readIntParams: form => form.flags.map(flag => (flag ? 1 : 0)),
});

/** A flags form with checkbox `index` ticked or unticked. */
export const setWiredFlag = <F extends WiredFlagsForm>(form: F, index: number, flag: boolean): F => ({ ...form, flags: form.flags.with(index, flag) });

/** Pairs a definition with its view and erases the form type for the registry. */
export const defineWiredElement = <F>(definition: WiredElementDefinition<F>, View?: WiredElementView<F>): WiredElementEntry => ({
    definition: definition,
    View: View,
});
