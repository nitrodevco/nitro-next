/**
 * One sub-variable an addon can create (`current_level` of a level-up addon, `hour_of_day` of the
 * time utility), and the bit mask of the chosen ones: bit `id` is set when the sub-variable with
 * that id is ticked.
 */
export interface WiredSubVariableParam {
    /** The bit of the mask, and the suffix of the option's localization key. */
    id: number;
    /**
     * The sub-variable's name as the box shows it, not localized, as it is what a user types after
     * the dot.
     */
    name: string;
    /** The option has a `<key>.extra` explanation under it. */
    hasExtraText?: boolean;
}

/** Only the bits of these sub-variables. */
export const subVariableMask = (subVariables: readonly WiredSubVariableParam[], mask: number): number =>
    subVariables.reduce((result, subVariable) => ((mask & (1 << subVariable.id)) !== 0) ? (result | (1 << subVariable.id)) : result, 0);

/** Whether a sub-variable is ticked in a mask. */
export const isSubVariableSelected = (mask: number, id: number): boolean => (mask & (1 << id)) !== 0;

/** A mask with one sub-variable ticked or not. */
export const setSubVariableSelected = (mask: number, id: number, selected: boolean): number =>
    selected ? (mask | (1 << id)) : (mask & ~(1 << id));
