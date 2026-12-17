/**
 * Build 140's `UnknownDefaultTriggerConf_c515e4` with its list preset (`UnknownWiredUIPreset_7f9c20`) -
 * fires when a wired UI furni's window sends one of the chosen inputs (a key of the keyboard window).
 *
 * String param: the inputs' paths (`keyboard.key_left`), joined with tabs. The paths on offer come
 * with the box (`wiredContext.wiredUiInputs`) and show as a drop-down with sub menus, one level per
 * dot. One to ten rows; an empty or a repeated one keeps the box from being saved, all of them empty
 * does not.
 */
import type { HierarchicalOption } from '#base/utils';

import { WIRED_UI_SOURCES } from '../../common/wiredUiElements';
import type { WiredElementDefinition } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

/** The most rows the list has. */
export const WIRED_UI_INPUT_MAX_ROWS = 10;

/** The branch whose entries have an order of their own, and that order. */
const KEYBOARD_BRANCH = 'keyboard';
const KEYBOARD_ORDER = [ 'key_left', 'key_right', 'key_up', 'key_down', 'key_space', 'key_enter' ];

/** One part of a path; `value` is the path that ends in it, empty when none does. */
interface InputBranch {
    label: string;
    value: string;
    children: InputBranch[];
}

/** The build's comparator as it is: next to a key with a place, one without (-1) goes first. */
const compareKeys = (a: InputBranch, b: InputBranch): number => {
    const placeA = KEYBOARD_ORDER.indexOf(a.label);
    const placeB = KEYBOARD_ORDER.indexOf(b.label);

    if ((placeA >= 0) || (placeB >= 0)) return placeA - placeB;

    return (a.label < b.label) ? -1 : ((a.label > b.label) ? 1 : 0);
};

const toOption = ({ label, value, children }: InputBranch): HierarchicalOption => ((children.length > 0) ? { label, children: children.map(toOption) } : { label, value });

/** `buildOptions` - the paths as a tree. */
export const buildWiredUiInputOptions = (paths: readonly string[]): HierarchicalOption[] => {
    const root: InputBranch[] = [];

    for (const path of paths) {
        const parts = path.split('.');
        let branches = root;

        parts.forEach((part, index) => {
            let branch = branches.find(x => x.label === part);

            if (!branch) {
                branch = { label: part, value: (index === (parts.length - 1)) ? path : '', children: [] };

                branches.push(branch);
            }

            branches = branch.children;
        });
    }

    root.find(branch => branch.label === KEYBOARD_BRANCH)?.children.sort(compareKeys);

    return root.map(toOption);
};

export interface WiredUiInputTriggerForm {
    /** The rows' inputs, `''` for a row with none chosen. */
    inputs: string[];
}

export const wiredUiInputTrigger: WiredElementDefinition<WiredUiInputTriggerForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.WIRED_UI_INPUT,
    createForm: ({ stringParam }) => ({ inputs: stringParam.split('\t').slice(0, WIRED_UI_INPUT_MAX_ROWS) }),
    readStringParam: form => form.inputs.join('\t'),
    validate: ({ inputs }, ctx) => {
        if (inputs.join('\t') === '') return null;

        return inputs.some((input, index) => (input === '') || (inputs.indexOf(input) !== index)) ? ctx.localize('wired.ui.input.invalid_selection') : null;
    },
    widthModifier: 1.2,
    allowScrolling: true,
    ...WIRED_UI_SOURCES,
};
