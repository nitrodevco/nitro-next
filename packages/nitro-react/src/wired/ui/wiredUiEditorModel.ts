/**
 * What the editor of a wired's window changes, without its views - the rules of build 140's
 * `UnknownAbstractUbuntuWiredUI_ae4f22` and its presets: the dialog's `UnknownWiredUIPreset_0e8440`, the
 * keyboard's `_cb5f01` and the cutscene's `_9c947b`.
 */
import { createWiredUi, IWiredUi, WIRED_UI_CUTSCENE, WIRED_UI_WARNING } from '@nitrodevco/nitro-packets';

import { WIRED_KEY_CHAT, wiredKeyInput } from './wiredKeyboardKeys';
import { boundWiredKey } from './wiredKeyboardLayout';
import { isWiredUiDialog, wiredUiInputPrefix } from './wiredUiModel';

export const WIRED_UI_MAX_OPTIONS = 20;

/** The characters a window's, a question's and a choice's id takes; a space becomes `_`. */
export const WIRED_UI_ID_RESTRICT = 'a-zA-Z_0-9 ';

export const normalizeWiredUiId = (text: string): string => text.replaceAll(' ', '_').toLowerCase();

/** The content as the editor opens on it: a dialog has only a dialog's fields, a keyboard no T, a cutscene at least one choice. */
export const wiredUiEditorDraft = (ui: IWiredUi): IWiredUi => {
    if (isWiredUiDialog(ui.type)) {
        const { furniId, type, uniqueGroupOverrideId, title, body, primaryButtonLabel, secondaryButtonLabel, showSecondaryButton } = ui;

        return { ...createWiredUi(furniId, type), uniqueGroupOverrideId, title, body, primaryButtonLabel, secondaryButtonLabel, showSecondaryButton };
    }

    const options = ui.options.slice(0, WIRED_UI_MAX_OPTIONS).map(option => ({ ...option }));

    if ((ui.type === WIRED_UI_CUTSCENE) && !options.length) options.push({ id: '', text: '' });

    return { ...ui, keys: ui.keys.filter(code => code !== WIRED_KEY_CHAT), options };
};

/** What is saved: the cutscene's editor has no window id to give. */
export const wiredUiEditorResult = (draft: IWiredUi): IWiredUi => ((draft.type === WIRED_UI_CUTSCENE) ? { ...draft, uniqueGroupOverrideId: '' } : draft);

/** Only a warning may have its second button added and removed. */
export const canToggleWiredUiSecondButton = (ui: Pick<IWiredUi, 'type'>): boolean => ui.type === WIRED_UI_WARNING;

/** A button's label as edited: the default one left as it was stays the default, whatever the language. */
export const editedWiredUiButtonLabel = (label: string, shown: string, typed: string): string => ((!label && (typed === shown)) ? '' : typed);

/** One key of the picker. */
export interface WiredKeyPick {
    selected: boolean;
    /** T never can be picked, and W, A, S, D not while they are the arrows. */
    pickable: boolean;
    /** The input its trigger goes by, for its tooltip. */
    input: string;
}

export const wiredKeyPick = (ui: IWiredUi, code: number): WiredKeyPick => {
    const bound = boundWiredKey(ui, code);

    return {
        selected: ui.keys.includes(bound),
        pickable: (code !== WIRED_KEY_CHAT) && (bound === code),
        input: (code === WIRED_KEY_CHAT) ? '' : `${wiredUiInputPrefix(ui)}.${wiredKeyInput(bound)}`,
    };
};

export const toggleWiredUiKey = (keys: readonly number[], code: number): number[] => (keys.includes(code) ? keys.filter(key => key !== code) : [ ...keys, code ]);

/** The key picker's rows, each shifted as a keyboard's are, the directions in their own block at the right. */
const KEY_GAP = 4;
const KEY_WIDTH = 32;
export const WIRED_PICKER_KEY_HEIGHT = 30;
const ROW_OFFSETS = [ 0, 0.5, 0.75, 1.25, 2.5 ];
const KEYBOARD_UNITS = 11.75;
const ARROWS_OFFSET = 8.5;

export interface WiredPickerKeyPlace {
    code: number;
    x: number;
    y: number;
    width: number;
}

/** `resizeToWidth`'s keys, from the top of the first row. */
export const layoutWiredKeyPicker = (rows: readonly (readonly number[])[], arrows: readonly number[], unitsOf: (code: number) => number, width: number): { keys: WiredPickerKeyPlace[]; height: number } => {
    const keys: WiredPickerKeyPlace[] = [];
    const step = Math.min(KEY_WIDTH + KEY_GAP, Math.floor((width + KEY_GAP) / KEYBOARD_UNITS));
    const left = Math.floor((width - Math.round(KEYBOARD_UNITS * step) + KEY_GAP) / 2);
    const rowStep = WIRED_PICKER_KEY_HEIGHT + KEY_GAP;

    rows.forEach((row, index) => {
        let x = left + Math.round(ROW_OFFSETS[index] * step);

        for (const code of row) {
            if (arrows.includes(code)) continue;

            const keyWidth = Math.round(unitsOf(code) * step) - KEY_GAP;

            keys.push({ code, x, y: index * rowStep, width: keyWidth });
            x += keyWidth + KEY_GAP;
        }
    });

    const arrowsLeft = left + Math.round(ARROWS_OFFSET * step);

    arrows.forEach((code, index) => keys.push({ code, x: arrowsLeft + (((index === 0) ? 1 : (index - 1)) * step), y: (3 * rowStep) + ((index === 0) ? 0 : rowStep), width: step - KEY_GAP }));

    return { keys, height: (rows.length * rowStep) - KEY_GAP };
};
