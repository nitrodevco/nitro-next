/**
 * The effect dropdown build 140's "give effect" action (`UnknownDefaultActionType_84d688`) and "wears
 * effect" condition (`UnknownDefaultConditionType_e4c7cb`) share. Both save `[ effect id, taken from the
 * effect furniture ]`, the id 0 in the second case; the effects on offer come with the box
 * (`wiredContext.effectIds`). "Use selected effect furniture" stands right after "none". A saved effect
 * that is not on offer shows as no selection and saves as the drop-down's -1.
 */
import { WIRED_SOURCE_FURNI, type WiredElementDefinition } from '../WiredElement';
import { getWiredBoolean, getWiredInt, type WiredTriggerable } from '../WiredTriggerable';
import { WIRED_DROPDOWN_NO_SELECTION, type WiredDropdownOption } from './expandableDropdown';

/** The dropdown id of "use selected effect furniture". */
export const USER_EFFECT_FROM_FURNITURE = -1;

/** The saved effect is not among the ones on offer: nothing is selected. Not the drop-down's own -1, which is an entry here. */
const USER_EFFECT_NONE_SELECTED = -2;

export interface UserEffectForm {
    /** An effect id, `USER_EFFECT_FROM_FURNITURE`, or neither: the box's effect is not on offer. */
    selected: number;
}

/** The dropdown's entries; an effect is named by its `fx_<id>` text. */
export const userEffectOptions = (triggerable: WiredTriggerable): WiredDropdownOption[] => (triggerable.wiredContext.effectIds ?? []).flatMap((id) => {
    if (id !== 0) return [ { id, label: `\${fx_${id}}` } ];

    return [ { id, label: '${wiredfurni.params.user_effect.none}' }, { id: USER_EFFECT_FROM_FURNITURE, label: '${wiredfurni.params.user_effect.from_fx_furniture}' } ];
});

const isFromFurniture = (form: UserEffectForm): boolean => form.selected === USER_EFFECT_FROM_FURNITURE;

/** Everything of the two definitions but their holder and code. */
export const USER_EFFECT_ELEMENT: Omit<WiredElementDefinition<UserEffectForm>, 'holder' | 'code'> = {
    createForm: (triggerable) => {
        if (getWiredBoolean(triggerable, 1)) return { selected: USER_EFFECT_FROM_FURNITURE };

        const effectId = getWiredInt(triggerable, 0);

        return { selected: triggerable.wiredContext.effectIds?.includes(effectId) ? effectId : USER_EFFECT_NONE_SELECTED };
    },
    readIntParams: form => (isFromFurniture(form) ? [ 0, 1 ] : [ (form.selected === USER_EFFECT_NONE_SELECTED) ? WIRED_DROPDOWN_NO_SELECTION : form.selected, 0 ]),
    furniSelectionTitle: () => 'wiredfurni.params.user_effect.fx_furniture',
    // The effect furniture is only a source while the effect comes from it.
    isInputSourceDisabled: (form, id, sourceType) => (sourceType === WIRED_SOURCE_FURNI) && (id === 0) && !isFromFurniture(form),
    forceHidePickFurniInstructions: true,
};
