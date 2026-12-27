/**
 * Expands `padding` / `margin` / `inset` shorthands into four sides, so a later layout spread over
 * an earlier one wins. Yoga resolves the most specific edge first whatever the order, so without
 * this a caller's `padding: 0` does not clear a variant's `paddingLeft: 8`. A longhand in the same
 * layer keeps its place over the shorthand, as in CSS.
 */
import { BoxLayout } from '../Box';

const GROUPS = [
    { shorthand: 'padding', inline: 'paddingInline', block: 'paddingBlock', sides: [ 'paddingLeft', 'paddingTop', 'paddingRight', 'paddingBottom' ] },
    { shorthand: 'margin', inline: 'marginInline', block: 'marginBlock', sides: [ 'marginLeft', 'marginTop', 'marginRight', 'marginBottom' ] },
    { shorthand: 'inset', inline: 'insetInline', block: 'insetBlock', sides: [ 'left', 'top', 'right', 'bottom' ] },
] as const;

export const expandSides = (layout: BoxLayout | undefined): BoxLayout | undefined => {
    if (!layout) return layout;

    const source = layout as Record<string, unknown>;

    if (!GROUPS.some(group => (source[group.shorthand] !== undefined) || (source[group.inline] !== undefined) || (source[group.block] !== undefined))) return layout;

    const result: Record<string, unknown> = { ...source };

    for (const { shorthand, inline, block, sides } of GROUPS) {
        const [ left, top, right, bottom ] = sides;
        const all = source[shorthand];
        const horizontal = (source[inline] !== undefined) ? source[inline] : all;
        const vertical = (source[block] !== undefined) ? source[block] : all;

        for (const [ side, value ] of [ [ left, horizontal ], [ right, horizontal ], [ top, vertical ], [ bottom, vertical ] ] as const) {
            if ((value !== undefined) && (source[side] === undefined)) result[side] = value;
        }

        delete result[shorthand];
        delete result[inline];
        delete result[block];
    }

    return result;
};
