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
 * The box of a window that holds others. Under a `#icon` / `#bg` tag it takes its `dynamic_style`
 * host's child rule with everything in it, as `Border`'s `dynamicRole` does (build 140's group
 * window, whose tagged card borders hold the card). A bitmap and a text take theirs in their face.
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
    /** A list's `show` over this item: whether it is one of the names shown. */
    shown?: boolean;
    /** Drawn as shown whatever it is: an element kept mounted (`keepMounted`), inside the box that shows or hides it. */
    reveal?: boolean;
}

/**
 * One element and its subtree. Memoised: every prop is the template's own data or stable, and the
 * element reads its binding and laid-out rect from the store itself - so a changed caption redraws
 * that text alone, not its parent or its siblings.
 */
const ElementContent = ({ element, context, id, flow, shown, reveal }: ElementViewProps) => {
    const state = useSyncExternalStore(context.store.subscribe, () => context.store.get(element));
    const scrollLinks = useContext(ScrollLinksContext);
    const drawLayers = useDrawLayers();
    const clipEscape = useContext(ClipEscapeContext);
    const parentTint = useContext(ParentTintContext);
    const binding = state?.binding;
    const rect: TemplateRect = state?.rect ?? element;
    // Clipped once, the window keeps the clipping box and only stops cutting when nothing reaches
    // out any more: the box going would take its children out and draw them anew, losing what they
    // hold - a slider knob moved off its overhang, its drag (`useDragTarget`) with it.
    const [ clipped, setClipped ] = useState(!!rect.clip);

    if (rect.clip && !clipped) setClipped(true);
    // A list's `show` decides for its items; otherwise the binding, over the layout.
    const hidden = !reveal && !(shown ?? binding?.visible ?? !element.hidden);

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
     * (`WindowRendererItem.render` copies its bitmap in at `alphaMultiplier = blend`); its children
     * draw on their own, unfaded - `colourGridWidget` at `blend="0"` still shows its swatches. A
     * window with a context of its own fades the context, children and all. A binding's `alpha`
     * fades the whole subtree, as Flash's code does by blending each child too (`enableWindow`).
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
    // The order the children draw in (`childDrawOrder`). A flow lays its children out in their order, so its children keep it.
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
    // Its items are in a viewport that scrolls them, and cut at it whatever context each draws into:
    // none of them draws through a layer outside it (`ClipEscapeContext`).
    const scrolled = !!list?.scroll || !!(scrollAxes && rect.scrollContent);
    // What its code adds, which can read the window's laid-out rect (`useTemplateWindowRect`).
    const ownChildren = binding?.children && <TemplateWindowRectContext.Provider value={rect}>{binding.children}</TemplateWindowRectContext.Provider>;
    // Its children, all of them or those a scrolled list builds (a selector is never one), their
    // escaping windows through `escape` (a frame's own, past its content's crop).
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
     * The face and the children, as a window that clips draws them: its mask cuts only what is drawn
     * into its own graphic context - its face, the children with `use_parent_graphic_context`, and
     * what its code adds - while a child with a context of its own lies over all of that, uncut
     * (`templateUsesParentGraphics`), drawn through the escape layer (`ClipEscapeContext`). Every
     * child stays under the mask in the tree, which cuts presses as Flash's clipping window does:
     * `groupParameterFilteredChildrenUnderPoint` looks at no child of a clipping window outside it.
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
                // A clickable face takes the tap itself; the region around it holding the same
                // handler would run it again as the tap bubbles.
                onPointerTap={CLICKABLE_FACES.has(element.tag) ? undefined : binding?.onPointerTap}
                onPointerOver={binding?.onPointerOver}
                onPointerOut={binding?.onPointerOut}
                onPointerMove={binding?.onPointerMove}
                onPointerDown={binding?.onPointerDown}
                onPointerUp={binding?.onPointerUp}
                alpha={alpha}
                layout={rectOf(rect, flow)}
            >
                {/* A container button holds its windows in its face, as below, so a press on one is the button's. */}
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

    // A frame is a window, and a tab context holds its tab buttons: each drawn by a view of its own.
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

    // A scrollable list or grid (`ScrollableItemListWindow`): its items in its inner list, which
    // scrolls, the scrollbar beside it while there is more than fits - each where its window layout
    // put it (`TemplateScroll`); the scroll itself, the wheel and the thumb are the theme's.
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

    // A list's items in its flow, `spacing` apart; a scrollable one shows what fits.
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

    // A container button's windows are its children (`ContainerButtonController`): drawn in the button,
    // where a press on them - an arrow icon over most of the button - is the button's.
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
 * An element as its parent holds it: drawn through the clip escape layer when it has a graphic
 * context of its own under a clipping window's mask (`ClipEscapeContext`). An item of a list's flow
 * keeps its place in the flow.
 */
const ElementEscape = (props: ElementViewProps) => {
    const clipEscape = useContext(ClipEscapeContext);
    // Not Flash's: while the extension inspector is on (`inspect`), the element as it finds it - every
    // box drawn for it notes it. Off, nothing is read or provided.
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
 * A `selector`'s child: `SelectorController.select` moves the window it selects to the top of its
 * children, so it draws over the siblings it overlaps (a button group's shared edges). Here the child
 * its code selects (`selected`) draws over the rest while it is; the box sits at the selector's
 * origin, so the child is placed as it would be.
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
