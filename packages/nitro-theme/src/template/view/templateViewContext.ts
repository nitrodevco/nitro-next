import { RenderLayer } from 'pixi.js';
import { createContext } from 'react';

import { FrameOverride, FrameSize } from '../../utils';
import { TemplateBindingStore } from '../templateBindings';
import { Template } from '../templateData';
import { TEMPLATE_LISTS } from '../templateLayout';
import { TemplateScrollStore } from '../templateScrollStore';
import type { TemplateFrameOptions } from '../TemplateView';

/**
 * What every element of one `TemplateView` shares. Kept the same object while its inputs are, so a
 * memoised element only redraws when its own binding changes - or when this does (the texts changed
 * language), which redraws them all.
 */
export interface TemplateViewContext {
    resolveText: (caption: string | undefined) => string;
    imageUrl?: (asset: string) => string;
    store: TemplateBindingStore;
    showHidden: boolean;
    idPrefix: string;
    frame?: TemplateFrameOptions;
    rootOverride?: FrameOverride;
    /** The scroll each standalone scrollbar shares with its target. */
    scroll: TemplateScrollStore;
    /** The window's frame resized by the user, which the template is laid out at. */
    onFrameResize: (size: FrameSize | null) => void;
    /** The template's window layouts (`Template.skins`), by `templateSkinKey`. */
    skins?: Template['skins'];
}

/** How a list places its items: along its axis, or in rows. */
export type Flow = { direction: 'column' | 'row'; wrap: boolean };

/**
 * The flow of each list the layout does not arrange (grids, selectors), made once: a memoised item
 * compares it by identity. An arranged list's items are drawn at the rects the layout gives them.
 */
export const FLOWS: Record<string, Flow> = Object.fromEntries(Object.entries(TEMPLATE_LISTS)
    .filter(([ , list ]) => !list.arranged)
    .map(([ tag, list ]) => [ tag, { direction: list.direction, wrap: !!list.wrap } ]));

/**
 * The layer a clipping window draws its escaping descendants through, for the windows under its mask.
 * Flash masks only what is drawn into a window's own graphic context: `GraphicContext.setDrawRegion`
 * puts the clip on `getDisplayObject()` (its drawn bitmap), while each child context is added beside
 * it (`addChildContext`), unmasked, and `WindowRenderer.childRectToClippedDrawRegion` clips a window's
 * drawing by its ancestors only while each draws into its parent's (`use_parent_graphic_context`). So a
 * window with a context of its own anywhere under a clipping window - its direct children and those
 * deeper down - draws uncut: the HC tab's `chat_flood_sensitivity`
 * drop menu, inside `tab_container_4` (which draws into `content_container`'s context and reaches
 * 26 px past it). Such a window stays in the tree, where hit testing finds it, and draws through this
 * layer, which sits after the mask; below it the context is cleared, as its subtree is in its own.
 *
 * A scrolled list clears it too (`ElementView`'s `scrolled`). Flash hides a child context that has left
 * the region its parents show (`WindowRenderer.renderWindowBranch`), which an escape layer does not: the
 * reward track's task bars went on drawing above and below their list. So the list's items draw under its
 * viewport's mask - cut at the edge, where Flash draws one that still touches it whole.
 */
export const ClipEscapeContext = createContext<RenderLayer | undefined>(undefined);

/** The colour of the nearest window above that carries one (`IWindow.color`), for a child drawn in it. */
export const ParentTintContext = createContext<string | undefined>(undefined);
