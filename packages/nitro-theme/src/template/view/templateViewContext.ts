import { RenderLayer } from 'pixi.js';
import { createContext } from 'react';

import { FrameOverride, FrameSize } from '../../utils';
import { TemplateBindingStore } from '../templateBindings';
import { Template } from '../templateData';
import { TEMPLATE_LISTS } from '../templateLayout';
import { TemplateScrollStore } from '../templateScrollStore';
import type { TemplateFrameOptions } from '../TemplateView';

/**
 * What every element of one `TemplateView` shares. The same object while its inputs are unchanged,
 * so memoised elements redraw only for their own bindings, or all of them when this changes (the
 * texts changed language).
 */
export interface TemplateViewContext {
    resolveText: (caption: string | undefined) => string;
    imageUrl?: (asset: string) => string;
    store: TemplateBindingStore;
    showHidden: boolean;
    idPrefix: string;
    frame?: TemplateFrameOptions;
    rootOverride?: FrameOverride;
    scroll: TemplateScrollStore;
    /** The window's frame resized by the user, which the template is laid out at. */
    onFrameResize: (size: FrameSize | null) => void;
    /** By `templateSkinKey`. */
    skins?: Template['skins'];
}

/** How a list places its items: along its axis, or in rows. */
export type Flow = { direction: 'column' | 'row'; wrap: boolean };

/**
 * For lists the layout does not arrange (grids, selectors). Made once, as a memoised item compares
 * it by identity.
 */
export const FLOWS: Record<string, Flow> = Object.fromEntries(Object.entries(TEMPLATE_LISTS)
    .filter(([ , list ]) => !list.arranged)
    .map(([ tag, list ]) => [ tag, { direction: list.direction, wrap: !!list.wrap } ]));

/**
 * The layer a clipping window draws its escaping descendants through. Flash masks only what draws
 * into a window's own graphic context, so a window with its own context anywhere under a clipping
 * window draws uncut (the HC tab's `chat_flood_sensitivity` drop menu). It stays in the tree for hit
 * testing and draws through this layer, after the mask. Under it the context is cleared, as its
 * subtree is in its own.
 *
 * A scrolled list clears it too: Flash hides a child context that has left its parents' region,
 * which an escape layer does not (the reward track's task bars drew above and below their list). So
 * items are cut at the viewport's edge, where Flash draws one still touching it whole.
 */
export const ClipEscapeContext = createContext<RenderLayer | undefined>(undefined);

/** The colour of the nearest window above that has one, for a child drawn in it. */
export const ParentTintContext = createContext<string | undefined>(undefined);
