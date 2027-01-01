import { RenderLayer } from 'pixi.js';
import { ComponentProps, memo, ReactNode, use, useContext, useState, useSyncExternalStore } from 'react';

import { Box } from '../../Box';
import { Bubble, PointerDirection } from '../../Bubble';
import { dynamicStyleBoxProps, useDynamicStyleEffect } from '../../dynamicstyle';
import { isTemplateInspecting, TemplateInspectContext } from '../../inspect';
import { Region, RegionProps } from '../../Region';
import { TemplateElement } from '../templateData';
import { TEMPLATE_LISTS, TEMPLATE_SCROLLBAR_TAGS, TemplateRect, templateUsesParentGraphics } from '../templateLayout';
import { TemplateScrollbar, TemplateScrollTarget } from '../TemplateScroll';
import { TemplateWindowRectContext } from '../templateWindowRect';
import { childDrawOrder } from './childDrawOrder';
import { ESCAPE_SLOT, treeOrderedChildren, useDrawLayers } from './drawLayers';
import { DrawnIn } from './DrawnIn';
import { DrawSlot } from './DrawSlot';
import { bitmapFaceOf, drawsAsBareBitmap } from './faces/bitmapFace';
import { frameViewOf } from './frameView';
import { ScrolledList } from './ScrolledList';
import { ScrollLinksContext } from './scrollLinks';
import { tabContextViewOf } from './tabContextView';
import { faceOf } from './templateFace';
import { FILL, rectOf } from './templateRects';
import { CLICKABLE_FACES, dragTargetOf, dragTriggerOf, isRegion } from './templateRegions';
import { dynamicRoleOf, tintOf, tooltipOf } from './templateValues';
import { ClipEscapeContext, Flow, FLOWS, ParentTintContext, TemplateViewContext } from './templateViewContext';

/** A bubble's `direction` var: the side its pointer is on. */
const POINTER_DIRECTIONS = new Set<PointerDirection>([ 'up', 'down', 'left', 'right' ]);

/**
 * Under a `#icon` / `#bg` tag it takes its `dynamic_style` host's child rule with everything in it,
 * as `Border`'s `dynamicRole` does. A bitmap and a text take theirs in their face.
 */
const HolderBox = ({ element, alpha, ...props }: { element: TemplateElement; alpha: number } & Omit<ComponentProps<typeof Box>, 'ref'>) => {
    const effect = useDynamicStyleEffect(element.children.length ? dynamicRoleOf(element) : undefined);

    return (
        <Box
            {...props}
            {...dynamicStyleBoxProps(effect, alpha)}
        />
    );
};

interface ElementViewProps {
    element: TemplateElement;
    context: TemplateViewContext;
    id: string;
    flow?: Flow;
    /** Whether a list's `show` names this item. */
    shown?: boolean;
    /** Always drawn as shown: a `keepMounted` element inside the box that shows or hides it. */
    reveal?: boolean;
}

/**
 * Memoised: props are template data or stable, and binding and rect are read from the store, so a
 * changed caption redraws that text alone.
 */
const ElementContent = ({ element, context, id, flow, shown, reveal }: ElementViewProps) => {
    const state = useSyncExternalStore(context.store.subscribe, () => context.store.get(element));
    const scrollLinks = useContext(ScrollLinksContext);
    const drawLayers = useDrawLayers();
    const clipEscape = useContext(ClipEscapeContext);
    const parentTint = useContext(ParentTintContext);
    const binding = state?.binding;
    const rect: TemplateRect = state?.rect ?? element;
    // Once clipped, the clipping box stays and only stops cutting: removing it would remount the
    // children and lose their state (a dragged slider knob's drag, `useDragTarget`).
    const [ clipped, setClipped ] = useState(!!rect.clip);

    if (rect.clip && !clipped) setClipped(true);
    // A list's `show` decides for its items; otherwise the binding, over the layout.
    const hidden = !reveal && (!!rect.hidden || !(shown ?? binding?.visible ?? !element.hidden));

    const concealed = hidden && !context.showHidden;

    if (concealed && !binding?.keepMounted) return null;

    // Kept mounted: drawn as shown inside a box that only stops drawing it while hidden, so hiding
    // and showing it keeps what it holds. The box sits at the parent's origin, so the element is
    // placed as it would be - outside a list's flow.
    if (binding?.keepMounted && !reveal) {
        return (
            <Box
                pointerTransparent
                // Not drawn and not hit while hidden, and still laid out: what it holds keeps its size.
                renderable={!concealed}
                eventMode={concealed ? 'none' : undefined}
                layout={{ position: 'absolute', left: 0, top: 0 }}
            >
                <ElementContent
                    element={element}
                    context={context}
                    id={id}
                    flow={flow}
                    shown={shown}
                    reveal
                />
            </Box>
        );
    }

    const blend = binding?.alpha ?? binding?.blend ?? element.blend ?? 1;
    const ownAlpha = (hidden ? 0.4 : 1) * blend;
    /*
     * A window drawn into its parent's graphic context blends only what it draws itself
     * (`WindowRendererItem.render` copies it at `alphaMultiplier = blend`), so its children stay
     * unfaded (`colourGridWidget` at `blend="0"` still shows its swatches). One with its own context
     * fades children too. A binding's `alpha` fades the whole subtree, as Flash's code blends each
     * child (`enableWindow`).
     */
    const faceOnlyBlend = (binding?.alpha === undefined) && (blend !== 1) && templateUsesParentGraphics(element) && ((element.children.length > 0) || !!binding?.children);
    const alpha = faceOnlyBlend ? (hidden ? 0.4 : 1) : ownAlpha;
    const fade = (face: ReactNode) => ((faceOnlyBlend && face)
        ? (
                <Box
                    pointerTransparent
                    alpha={blend}
                    layout={FILL}
                >
                    {face}
                </Box>
            )
        : face);
    const list = TEMPLATE_LISTS[element.tag];
    const childFlow = FLOWS[element.tag];
    const show = list ? binding?.show : undefined;
    // A flow's children keep their order, as it lays them out in it.
    const { order: drawOrder, moved, split, lifted } = (!childFlow && (element.tag !== 'selector')) ? childDrawOrder(element) : { order: element.children.map((_, index) => index), moved: new Set<number>(), split: new Set<number>(), lifted: new Map<number, number>() };

    const childViews = drawOrder.map((index) => {
        const child = element.children[index];

        return (
            <ElementView
                key={child.itemKey ?? String(index)}
                element={child}
                context={context}
                id={`${id}.${child.itemKey ?? index}`}
                flow={childFlow}
                shown={show ? show.includes(child.name ?? '') : undefined}
            />
        );
    });
    // The window's colour, for a child drawn with it (a captioned container's header).
    const ownTint = tintOf(element, binding);
    const scrollAxes = scrollLinks.scrollAxes.get(element);
    // A scrolled list's items are cut at its viewport, so none draws through a layer outside it
    // (`ClipEscapeContext`).
    const scrolled = !!list?.scroll || !!(scrollAxes && rect.scrollContent);
    // The code's own children, which can read the window's rect (`useTemplateWindowRect`).
    const ownChildren = binding?.children && <TemplateWindowRectContext.Provider value={rect}>{binding.children}</TemplateWindowRectContext.Provider>;
    // `escape` takes their escaping windows (a frame passes its own, past its content's crop).
    const childrenIn = (views: ReactNode[], escape: RenderLayer | undefined) => (
        <ParentTintContext.Provider value={ownTint ?? parentTint}>
            {element.tag === 'selector'
                ? (
                        <Box
                            pointerTransparent
                            sortableChildren
                            layout={{ position: 'absolute', left: 0, top: 0 }}
                        >
                            {childViews.map((view, index) => (
                                <SelectorItem
                                    key={view.key}
                                    element={element.children[index]}
                                    context={context}
                                >
                                    {view}
                                </SelectorItem>
                            ))}
                        </Box>
                    )
                : treeOrderedChildren(drawOrder, moved, new Map(drawOrder.map((index, position) => [ index, views[position] ])), drawLayers, split, escape, lifted)}
            {ownChildren}
        </ParentTintContext.Provider>
    );
    const childrenOf = (views: ReactNode[]) => (scrolled
        ? <ClipEscapeContext.Provider value={undefined}>{childrenIn(views, undefined)}</ClipEscapeContext.Provider>
        : childrenIn(views, clipEscape));
    const children = childrenOf(childViews);

    /**
     * A clipping window's mask cuts only what draws into its own graphic context: face,
     * `use_parent_graphic_context` children and code additions. A child with its own context draws
     * over that, uncut, through the escape layer (`ClipEscapeContext`). Every child stays under the
     * mask in the tree, which cuts presses as Flash does
     * (`groupParameterFilteredChildrenUnderPoint`).
     */
    const drawn = (face: ReactNode) => {
        if (!clipped || element.tag === 'selector') {
            return (
                <>
                    {face}
                    {children}
                </>
            );
        }

        const views = new Map(drawOrder.map((index, position) => [ index, childViews[position] ]));
        // Under an outer mask already, its escaping windows draw through the outer one's layer, past both.
        const escapeLayer = clipEscape ?? drawLayers(ESCAPE_SLOT);

        return (
            <>
                <Box
                    pointerTransparent
                    layout={{ ...FILL, overflow: rect.clip ? 'hidden' : 'visible' }}
                >
                    <ClipEscapeContext.Provider value={escapeLayer}>
                        {face}
                        {treeOrderedChildren(drawOrder, moved, views, drawLayers, split, escapeLayer, lifted)}
                        {ownChildren}
                    </ClipEscapeContext.Provider>
                </Box>
                {!clipEscape && <DrawSlot layer={escapeLayer} />}
            </>
        );
    };

    // A layout's own scrollbar, and the list it scrolls (`ScrollBarController.resolveScrollTarget`).
    const scrollTarget = scrollLinks.scrollbars.get(element);

    if (scrollTarget) {
        return (
            <TemplateScrollbar
                element={element}
                target={scrollTarget}
                axis={TEMPLATE_SCROLLBAR_TAGS[element.tag]}
                store={context.scroll}
                binding={binding}
                layout={rectOf(rect, flow)}
                alpha={ownAlpha}
            />
        );
    }

    if (scrollAxes && rect.scrollContent) {
        return (
            <TemplateScrollTarget
                element={element}
                rect={rect}
                content={rect.scrollContent}
                axes={scrollAxes}
                store={context.scroll}
                layout={rectOf(rect, flow)}
                alpha={alpha}
                face={fade(faceOf(element, rect, context, binding))}
                scrollV={binding?.scrollV}
                scrollH={binding?.scrollH}
            >
                {children}
            </TemplateScrollTarget>
        );
    }

    if (isRegion(element, binding)) {
        return (
            <Region
                name={element.name}
                tooltip={tooltipOf(element, context, binding)}
                tooltipDelay={binding?.tooltipDelay}
                dynamicStyle={element.dynamicStyle as RegionProps['dynamicStyle']}
                interactive={element.params?.events?.includes('input') || undefined}
                dragTarget={dragTargetOf(element) || undefined}
                dragTrigger={dragTriggerOf(element) || undefined}
                boundToParentRect={element.params?.boundToParent || undefined}
                dropToLayout={binding?.dropToLayout}
                arrangedIn={binding?.arrangedIn}
                moved={binding?.moved}
                onMoved={binding?.onMoved}
                disabled={binding?.disabled}
                // A clickable face takes the tap itself; the same handler on the region around it
                // would run again as the tap bubbles.
                onPointerTap={CLICKABLE_FACES.has(element.tag) ? undefined : binding?.onPointerTap}
                onPointerOver={binding?.onPointerOver}
                onPointerOut={binding?.onPointerOut}
                onPointerMove={binding?.onPointerMove}
                onPointerDown={binding?.onPointerDown}
                onPointerUp={binding?.onPointerUp}
                alpha={alpha}
                layout={rectOf(rect, flow)}
            >
                {/* A container button's windows go in its face, so a press on one is the button's. */}
                {(element.tag === 'container_button')
                    ? (
                            <Box
                                pointerTransparent
                                layout={{ ...FILL, overflow: rect.clip ? 'hidden' : undefined }}
                            >
                                {faceOf(element, rect, context, binding, children)}
                            </Box>
                        )
                    : drawn(fade(faceOf(element, rect, context, binding)))}
            </Region>
        );
    }

    // A frame and a tab context are each drawn by their own view.
    if (element.tag === 'frame') return frameViewOf({ element, context, id, rect, flow, binding, ownAlpha, childrenIn: escape => childrenIn(childViews, escape ?? clipEscape) });

    if (element.tag === 'tab_context') return tabContextViewOf({ element, context, rect, flow, ownAlpha, children });

    // A bubble is a frame (`BubbleController` extends `FrameController`): its children in its content area.
    if (element.tag === 'bubble') {
        return (
            <Bubble
                variant={element.style}
                pointer={binding?.direction ?? (POINTER_DIRECTIONS.has(element.vars.direction as PointerDirection) ? element.vars.direction as PointerDirection : undefined)}
                tintColor={tintOf(element, binding)}
                margins={element.margins ?? [ 0, 0, 0, 0 ]}
                alpha={ownAlpha}
                layout={rectOf(rect, flow)}
            >
                {children}
            </Bubble>
        );
    }

    // A scrollable list or grid (`ScrollableItemListWindow`): the items scroll in its inner list,
    // with the scrollbar beside it while there is more than fits (`TemplateScroll`).
    if (rect.scroll) {
        return (
            <ScrolledList
                element={element}
                context={context}
                rect={rect}
                scroll={rect.scroll}
                flow={flow}
                alpha={alpha}
                binding={binding}
                face={fade(faceOf(element, rect, context, binding))}
                itemsIn={inView => childrenOf(drawOrder.map((index, position) => (inView(element.children[index]) ? childViews[position] : null)))}
            />
        );
    }

    if (list) {
        const spacing = Number(binding?.spacing ?? element.vars.spacing);

        return (
            <HolderBox
                element={element}
                pointerTransparent
                layout={{ ...rectOf(rect, flow), flexDirection: list.direction, flexWrap: list.wrap ? 'wrap' : undefined, gap: Number.isFinite(spacing) && spacing > 0 ? spacing : undefined, overflow: (list.scroll || rect.clip) ? 'hidden' : undefined }}
                alpha={alpha}
            >
                {fade(faceOf(element, rect, context, binding))}
                {children}
            </HolderBox>
        );
    }

    // A container button's children draw in the button, so a press on them (an arrow icon over most
    // of it) is the button's (`ContainerButtonController`).
    if (element.tag === 'container_button') {
        return (
            <Box
                pointerTransparent
                layout={{ ...rectOf(rect, flow), overflow: rect.clip ? 'hidden' : undefined }}
                alpha={ownAlpha}
            >
                {faceOf(element, rect, context, binding, children)}
            </Box>
        );
    }

    if (drawsAsBareBitmap(element, binding, flow, clipped)) return bitmapFaceOf(element, context, binding, rectOf(rect), alpha);

    return (
        <HolderBox
            element={element}
            pointerTransparent
            layout={rectOf(rect, flow)}
            alpha={alpha}
        >
            {drawn(fade(faceOf(element, rect, context, binding)))}
        </HolderBox>
    );
};

/**
 * A child with its own graphic context under a clipping mask draws through the escape layer
 * (`ClipEscapeContext`); a flow item keeps its place in the flow.
 */
const ElementEscape = (props: ElementViewProps) => {
    const clipEscape = useContext(ClipEscapeContext);
    // For the extension inspector: while `inspect` is on, every box drawn for the element notes it.
    // Off, nothing is read or provided. Not in Flash.
    const content = isTemplateInspecting()
        ? <TemplateInspectContext.Provider value={{ element: props.element, parent: use(TemplateInspectContext) }}><ElementContent {...props} /></TemplateInspectContext.Provider>
        : <ElementContent {...props} />;

    if (!clipEscape || props.flow || templateUsesParentGraphics(props.element)) return content;

    return (
        <DrawnIn layer={clipEscape}>
            <ClipEscapeContext.Provider value={undefined}>
                {content}
            </ClipEscapeContext.Provider>
        </DrawnIn>
    );
};

export const ElementView = memo(ElementEscape);

/**
 * `SelectorController.select` moves the selected child to the top, so it draws over siblings it
 * overlaps (a button group's shared edges). Here the `selected` child draws over the rest, in a box
 * at the selector's origin so it is placed as before.
 */
const SelectorItem = ({ element, context, children }: { element: TemplateElement; context: TemplateViewContext; children: ReactNode }) => {
    const selected = useSyncExternalStore(context.store.subscribe, () => !!context.store.get(element)?.binding?.selected);

    return (
        <Box
            pointerTransparent
            zIndex={selected ? 1 : 0}
            layout={{ position: 'absolute', left: 0, top: 0 }}
        >
            {children}
        </Box>
    );
};

ElementView.displayName = 'TemplateElementView';
