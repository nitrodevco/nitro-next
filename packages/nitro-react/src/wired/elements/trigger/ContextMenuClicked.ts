/**
 * Build 140's `UnknownDefaultTriggerConf_ceb21a` - fires when a user presses a context menu button a
 * "context menu item" add-on of the room made, on a furni or (header type 1) on a user.
 *
 * Int params: `[ type ]`; string param: the button's id, as its add-on named it. The buttons come with
 * the box (`wiredContext.contextMenuOptions`), the ones for the header's type on offer; switching the
 * type keeps the choice only when the other type has a button of the same name.
 */
import type { WiredDropdownOption } from '../../common/expandableDropdown';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { TriggerConfCodes } from './triggerCodes';

/** The header types, and what both the trigger and the add-on save for them. */
export const CONTEXT_MENU_TYPE_FURNI = 0;
export const CONTEXT_MENU_TYPE_USERS = 1;

/** The "not configured" entry. */
const UNCONFIGURED = -1;

export interface ContextMenuButton {
    id: number;
    name: string;
    forUsers: boolean;
}

export interface ContextMenuClickedTriggerForm {
    type: number;
    /** The room's buttons, of both types. */
    buttons: ContextMenuButton[];
    /** The chosen button, `UNCONFIGURED` for none. */
    selected: number;
}

const buttonsOfType = (buttons: readonly ContextMenuButton[], type: number): ContextMenuButton[] => buttons.filter(button => button.forUsers === (type === CONTEXT_MENU_TYPE_USERS));

/** The button of a type with that name; the last, as the build's loop leaves it, when there are more. */
const findButton = (buttons: readonly ContextMenuButton[], type: number, name: string): number => buttonsOfType(buttons, type).findLast(button => button.name === name)?.id ?? UNCONFIGURED;

const selectedName = ({ buttons, type, selected }: ContextMenuClickedTriggerForm): string => buttonsOfType(buttons, type).find(button => button.id === selected)?.name ?? '';

export const contextMenuClickedOptions = ({ buttons, type }: ContextMenuClickedTriggerForm): WiredDropdownOption[] => [
    { id: UNCONFIGURED, label: '${wiredfurni.context_menu.unconfigured}' },
    ...buttonsOfType(buttons, type).map(({ id, name }) => ({ id, label: name })),
];

export const contextMenuClickedTrigger: WiredElementDefinition<ContextMenuClickedTriggerForm> = {
    holder: 'trigger',
    code: TriggerConfCodes.CONTEXT_MENU_CLICKED,
    createForm: (triggerable) => {
        const type = getWiredInt(triggerable, 0);
        const buttons = triggerable.wiredContext.contextMenuOptions ?? [];

        return { type, buttons, selected: findButton(buttons, type, triggerable.stringParam) };
    },
    readIntParams: form => [ form.type ],
    readStringParam: selectedName,
    headerSourceTypeSelector: {
        options: () => [ CONTEXT_MENU_TYPE_FURNI, CONTEXT_MENU_TYPE_USERS ],
        get: form => form.type,
        set: (form, type) => ({ ...form, type, selected: findButton(form.buttons, type, selectedName(form)) }),
    },
    forceHidePickFurniInstructions: true,
};
