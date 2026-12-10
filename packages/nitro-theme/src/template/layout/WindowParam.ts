import type { TemplateElement } from '../templateData';

/** `WindowParam`'s layout bits. */
export const WindowParam = {
    parentGraphics: 16,
    boundToParent: 32,
    hMove: 64,
    hStretch: 128,
    hCenter: 192,
    vMove: 1024,
    vStretch: 2048,
    vCenter: 3072,
    resizeShrink: 16384,
    expandToAccommodate: 131072,
    resizeToAccommodate: 147456,
    alignRight: 262144,
    alignCenter: 786432,
    alignBottom: 1048576,
    alignMiddle: 3145728,
    reflectH: 4194304,
    reflectV: 8388608,
    reflect: 12582912,
} as const;

/**
 * `use_parent_graphic_context`: the window draws into its parent's graphic context - under the
 * parent's clip - rather than a display object of its own.
 */
export const templateUsesParentGraphics = (element: TemplateElement): boolean => !!element.params?.parentGraphics;

/** An element's layout params as the `uint` `WindowParser` read, rebuilt from its decoded `params`. */
export const templateParamBits = (element: TemplateElement): number => {
    const params = element.params;

    if (!params) return 0;

    let bits = 0;
    const scale = { fixed: 0, move: 1, stretch: 2, center: 3 };

    if (params.parentGraphics) bits |= WindowParam.parentGraphics;
    if (params.boundToParent) bits |= WindowParam.boundToParent;
    if (params.scale) bits |= (scale[params.scale[0]] << 6) | (scale[params.scale[1]] << 10);
    if (params.accommodate) bits |= params.accommodate === 'resize' ? WindowParam.resizeToAccommodate : WindowParam.expandToAccommodate;
    if (params.unnamedBits?.includes(14)) bits |= WindowParam.resizeShrink;
    if (params.align?.[0] === 'right') bits |= WindowParam.alignRight;
    if (params.align?.[0] === 'center') bits |= WindowParam.alignCenter;
    if (params.align?.[1] === 'bottom') bits |= WindowParam.alignBottom;
    if (params.align?.[1] === 'middle') bits |= WindowParam.alignMiddle;
    if (params.reflectToParent?.[0]) bits |= WindowParam.reflectH;
    if (params.reflectToParent?.[1]) bits |= WindowParam.reflectV;

    return bits >>> 0;
};
