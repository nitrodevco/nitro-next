/**
 * What the boxes that point at wired UI furni share (build 140: showing and closing a window, "its
 * window is open", a button pressed, an input sent): the furni source is the UI furni, always shown,
 * and the pick instructions are not.
 */
import type { WiredElementDefinition, WiredHolderKey } from '../WiredElement';
import { getWiredInt } from '../WiredTriggerable';

/** The parts of a definition every one of them has. */
export const WIRED_UI_SOURCES = {
    furniSelectionTitle: () => 'wiredfurni.params.sources.furni.title.wired_ui',
    advancedAlwaysVisible: true,
    forceHidePickFurniInstructions: true,
};

/** The form of the ones with a single checkbox. */
export interface WiredUiOptionForm {
    selected: boolean;
}

/** A wired UI box whose int param is its one checkbox: any value but 0 ticks it. */
export const wiredUiElement = (holder: WiredHolderKey, code: number, negativeCode?: number): WiredElementDefinition<WiredUiOptionForm> => ({
    holder,
    code,
    negativeCode,
    createForm: triggerable => ({ selected: getWiredInt(triggerable, 0) !== 0 }),
    readIntParams: form => [ form.selected ? 1 : 0 ],
    ...WIRED_UI_SOURCES,
});
