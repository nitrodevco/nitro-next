import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { ReactNode, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { Box, BoxLayout } from './Box';
import { VariantCascadeProvider } from './cascade';
import { ContentArea } from './ContentArea';
import { DragTargetContext, DragTargetController } from './drag/DragTargetContext';
import { reachedUnclaimed } from './drag/useDragTrigger';
import { Header } from './Header';
import { ChildBounds, useChildBounds, useFrameDrag, useFrameResize, useThemeVariant } from './hooks';
import { BackgroundLayer, ShadowLayer } from './layer';
import { Scaler, ScalerDirection } from './Scaler';
import { DropShadowConfig, expandSides, FrameOverride, getWindowLayer, isFramelessVariant, subscribeWindowLayer, ThemeProps, ThemeVariant, useFrameOverride, WindowPlacedContext } from './utils';

/** Over every other frame (they count up from 100), under the client modules' `onTop` windows (70000). */
const ON_TOP_Z_INDEX = 60000;

export type FrameVariant = ThemeVariant;

export interface FrameProps extends Omit<ThemeProps<FrameVariant>, 'dropShadow'> {
    id?: string;
    /**
     * The window's name in its layout (a template's root frame): with `id`, what a hotel's
     * `frame.overrides` entry names the frame by (`frameOverrideOf`).
     */
    name?: string;
    /**
     * The look a template patch on the window's root gives the frame: it wins over `frame.overrides`
     * and over what the code passes. A template's root frame gets it from `TemplateView`; a frame of
     * its own takes patches naming its `id` without it.
     */
    patchOverride?: FrameOverride;
    caption?: string;
    resizeDirection?: ScalerDirection;
    contentLayout?: BoxLayout;
    /**
     * The content margins (left, top, right, bottom): the content area sits at exactly these insets
     * from the frame's edges, so children placed by a Flash layout land on its pixels. A layout port
     * passes them (its style's window layout, under any `margin_*` vars of its own). Without them
     * the content follows the header in the variant's own padding.
     */
    margins?: readonly [ number, number, number, number ];
    /**
     * The window's shadow. A layout port passes the layout's `<DropShadowFilter>` (about half have
     * one, always `distance 4, alpha 0.35, blur 4`), or `false` for a layout without one. A
     * hand-written frame gets the variant's default.
     */
    dropShadow?: DropShadowConfig | false;
    /**
     * Where the window opens, in screen pixels. Prefer this over `top`/`left` in `layout`: the
     * remembered drag offset is applied on top of the layout position.
     */
    defaultPosition?: { x: number; y: number };
    /**
     * Whether this window reopens where it was last dragged to (default true); `false` for a dialog
     * that should come up in the same place every time.
     */
    rememberPosition?: boolean;
    /**
     * Whether a theme's first position (`frame.overrides.<id>.position`) goes over `defaultPosition`
     * (default true); `false` for a window whose code weighs it itself, such as the navigator's,
     * where the player's saved place beats it.
     */
    themePosition?: boolean;
    /**
     * Whether this window reopens at the size it was last scaled to (default true); `false` where
     * the size is kept elsewhere: the navigator's comes from the server's preferences, and a stored
     * one would win over them.
     */
    rememberSize?: boolean;
    /**
     * Whether the header drags the window (default true). A layout port passes `false` for a frame
     * whose `params` lack `mouse_dragging_target` (32768), such as `nest_breeding_success`, which
     * stays where it opened.
     */
    draggable?: boolean;
    /**
     * A window on the desktop keeps its title bar there. With this all of its height stays, for a
     * window that fits itself to the desktop.
     */
    keepFullHeightVisible?: boolean;
    /**
     * Whether the window is kept on the desktop at all (default true); `false` for a frame drawn
     * where its box is, such as a template's own root in a preview.
     */
    keepOnDesktop?: boolean;
    /**
     * Keeps the window over every one without this, whichever was pressed last (window context 2's
     * desktop). Those with it raise over each other.
     */
    onTop?: boolean;
    /** Opens the frame centered in the viewport (`window.center()`) rather than at `defaultPosition` - see `FrameDragOptions.centered`. */
    centered?: boolean;
    /** Told where the frame is after it was centered or dragged, for a caller that keeps the position itself. */
    onPositionChange?: (position: { x: number; y: number }) => void;
    onClose?: () => void;
    /**
     * The size the user has given it with its scaler, or `null` while it has its layout's. Called as
     * it changes, and once on mount with a kept size, for code that lays its content out by the
     * frame's size.
     */
    onResize?: (size: { width: number; height: number } | null) => void;
    /** The header's close button; false where Flash disposes `header_button_close`. */
    closeButtonVisible?: boolean;
    /** The header close button's style, where the window code sets one. */
    closeButtonVariant?: string;
    /** Shows the skin's menu button in the header (`IFrameWindow.menuButtonVisible`) and is called when it is pressed. */
    onMenu?: () => void;
    /**
     * The layout's `help_page`: a page other than '' shows the header's help button, where the frame
     * style has one, and a click calls `onHelp` with the page.
     */
    helpPage?: string;
    onHelp?: (page: string) => void;
    /**
     * Drawn over the frame art and under the header and content, such as the banner of
     * `illumina_light_frame_wired`. Its children position themselves absolutely against the whole
     * frame.
     */
    backdrop?: ReactNode;
    /** Over the title bar, placed against the header's top left (`HeaderProps.headerChildren`). */
    headerChildren?: ReactNode;
    /** The opacity of the whole window, contents included. */
    alpha?: number;
    /**
     * The frame takes the size of its content (the largest `x + width` / `y + height` of its visible
     * children) plus `margins`. `'width'` or `'height'` fits one axis and leaves the other at
     * `layout`'s. `minWidth`/`maxWidth`/`minHeight`/`maxHeight` still clamp it. Without `margins`
     * the content is in flow, so the axis is left to Yoga. Until the children are laid out, and
     * while none is visible, the layout's size stands, as in Flash.
     */
    fitContent?: boolean | 'width' | 'height';
    /**
     * Not Flash's: panes of the window drawn beside it, placed against its top left and not cropped by
     * it - a second `Frame` (a navigation pane) that moves, raises and closes with this one. A press
     * on a pane's header drags this window, as a nested frame's header does. Drawn behind the frame's
     * art unless `panesInFront`.
     */
    panes?: ReactNode;
    panesInFront?: boolean;
    children?: ReactNode;
}

/**
 * `margins` as an absolute content box: no flow, none of the variant's padding.
 *
 * A fitted axis drops its trailing inset and takes the content's measured size. Pinned to both
 * edges, content and frame size each other, and Yoga sizes a flow child against its parent's
 * definite main size: in a content box collapsed to the frame's minimum such a child measures 0 and
 * never grows the frame back. An absolutely positioned child measures its own content either way, so
 * only some deadlocked.
 */
const marginsLayout = (
    [ left, top, right, bottom ]: readonly [ number, number, number, number ],
    fitWidth: boolean,
    fitHeight: boolean,
    bounds: ChildBounds | null,
): BoxLayout => ({
    position: 'absolute',
    left,
    top,
    ...(fitWidth ? (bounds && { width: bounds.right }) : { right }),
    ...(fitHeight ? (bounds && { height: bounds.bottom }) : { bottom }),
    // Every side of both, by name: the variant places the content with its own margins, and a
    // shorthand `margin: 0` beside a `marginLeft` the variant set is two styles, not an override.
    flex: undefined,
    padding: 0,
    paddingLeft: 0,
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    margin: 0,
    marginLeft: 0,
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
});

/**
 * One axis of the frame's size, or `undefined` to leave `layout`'s. A fitted axis is the content's
 * bounds plus the margins, or Yoga's own size when the content is in flow, and the stated size until
 * the bounds are known.
 */
const frameAxisSize = (fit: boolean, hasMargins: boolean, bound: number | undefined, margins: number, stated: unknown): number | 'auto' | undefined => {
    if (fit) {
        if (!hasMargins) return 'auto';

        if (bound !== undefined) return bound + margins;
    }

    return (typeof stated === 'number') ? stated : undefined;
};

/**
 * A window (`FrameController`): skin and drop shadow, header, the content area at the frame's
 * margins, and the scaler, placed on the window desktop. It is dragged by its header
 * (`useFrameDrag`), resized by its scaler (`useFrameResize`) and kept unrendered until its size and
 * position have settled (`useRevealWhenSettled`). Give it an explicit `layout.height` (or
 * `fitContent`): otherwise its size is its variant's or its minimum, and the content is clipped to
 * it.
 */
export const Frame = ({
    variant: codeVariant,
    defaultVariant,
    tooltip,
    tooltipDelay,
    layout,
    tintColor: codeTintColor,
    tintMode,
    textStyle,
    textColor,
    dropShadow,
    id,
    name,
    patchOverride,
    caption,
    resizeDirection = 'all',
    contentLayout,
    margins,
    defaultPosition,
    rememberPosition = true,
    themePosition = true,
    rememberSize = true,
    draggable = true,
    keepFullHeightVisible,
    keepOnDesktop = true,
    centered,
    onTop,
    onPositionChange,
    onClose,
    onResize,
    closeButtonVisible,
    closeButtonVariant,
    onMenu,
    helpPage,
    onHelp,
    backdrop,
    headerChildren,
    alpha,
    fitContent,
    panes,
    panesInFront,
    children,
    onPointerOver,
    onPointerOut,
    onPointerDown: onPointerDownProp,
    onPointerUp,
    onPointerUpOutside,
    onPointerTap,
}: FrameProps) => {
    // A theme's style for this window (`frame.overrides`, then template patches), over what its code passes.
    const override = useFrameOverride(id, name, patchOverride);
    // Its first position as well: where the player left it still wins (`useFrameDrag`'s stored offset).
    const position = themePosition ? override?.position : undefined;
    const titleBarRef = useRef<PixiContainer>(null);
    const { frameRef, attachFrame, offset, zIndex, revealed, onHeaderPointerDown, startDrag } = useFrameDrag(id, { defaultPosition: position ?? defaultPosition, remember: rememberPosition, centered: position ? false : centered, onPositionChange, titleBarRef: keepOnDesktop ? titleBarRef : undefined, keepFullHeightVisible });
    /*
     * The window dragged by a frame that is no drag target itself: a `mouse_dragging_trigger` (a
     * frame skin's header) drags its first ancestor with the target flag, so a nested frame's
     * header, such as a pane's, drags the window it is in.
     */
    const outerTarget = useContext(DragTargetContext);
    // What this frame hands what it holds: the target their triggers drag.
    const ownTarget = useMemo<DragTargetController | null>(() => (draggable ? { begin: startDrag } : null), [ draggable, startDrag ]);
    const heldTarget = ownTarget ?? outerTarget;
    const variant = override?.variant ?? codeVariant;
    const frameless = isFramelessVariant(variant);
    const tintColor = override?.color ?? codeTintColor;
    const placed = useContext(WindowPlacedContext);
    const windowLayer = useSyncExternalStore(subscribeWindowLayer, getWindowLayer);
    const hostRef = useRef<PixiContainer>(null);
    // A frameless window has no header: a press its content leaves unclaimed drags it.
    const onFramelessPointerDown = (event: FederatedPointerEvent) => {
        onPointerDownProp?.(event);

        if (reachedUnclaimed(event)) startDrag(event);
    };
    const headerPointerDown = draggable
        ? onHeaderPointerDown
        : ((placed && outerTarget)
                ? (event: FederatedPointerEvent) => {
                        if ((event.button === 0) && (event.target === event.currentTarget)) outerTarget.begin(event);
                    }
                : undefined);
    const { ownCascade, config, handlers, resolvedLayer, resolvedPlain, resolvedOverlay, resolvedShadow, resolvedTint } = useThemeVariant<FrameVariant>({
        cascadeKey: 'frame',
        variant: frameless ? undefined : variant,
        defaultVariant,
        tooltip,
        tooltipDelay,
        tintColor,
        textStyle,
        textColor,
        dropShadow,
        interactive: true,
        onPointerOver,
        onPointerOut,
        onPointerDown: (frameless && draggable) ? onFramelessPointerDown : onPointerDownProp,
        onPointerUp,
        onPointerUpOutside,
        onPointerTap,
    });
    const resolvedTintMode = tintMode ?? config.tintMode;
    const minWidth = layout?.minWidth ?? config.layout?.minWidth ?? 20;
    const minHeight = layout?.minHeight ?? config.layout?.minHeight ?? 20;
    const maxWidth = layout?.maxWidth ?? config.layout?.maxWidth;
    const maxHeight = layout?.maxHeight ?? config.layout?.maxHeight;
    const { size, onScalerPointerDown } = useFrameResize(
        rememberSize ? id : undefined,
        frameRef,
        resizeDirection,
        { width: minWidth as number, height: minHeight as number },
        { width: typeof maxWidth === 'number' ? maxWidth : undefined, height: typeof maxHeight === 'number' ? maxHeight : undefined },
    );
    const [ contentNode, setContentNode ] = useState<PixiContainer | null>(null);

    useEffect(() => {
        onResize?.(size);
    }, [ size, onResize ]);
    const contentBounds = useChildBounds(fitContent ? contentNode : null);
    const fitWidth = (fitContent === true) || (fitContent === 'width');
    const fitHeight = (fitContent === true) || (fitContent === 'height');
    const width = frameAxisSize(fitWidth, !!margins, contentBounds?.right, (margins?.[0] ?? 0) + (margins?.[2] ?? 0), layout?.width);
    const height = frameAxisSize(fitHeight, !!margins, contentBounds?.bottom, (margins?.[1] ?? 0) + (margins?.[3] ?? 0), layout?.height);
    const sizeLayout: BoxLayout = {
        ...((width !== undefined) && { width }),
        ...((height !== undefined) && { height }),
    };

    /*
     * A window belongs on the window desktop, whoever built it. A frame mounted outside the layer
     * (every room widget's dialog) has its container moved in after mount and handed back before
     * React unmounts it. Left where it is mounted, it could neither be raised past another window
     * nor pushed behind one. A frame already on a desktop stays where it is rendered.
     */
    useLayoutEffect(() => {
        const host = hostRef.current;
        const frame = frameRef.current;

        if (placed || !windowLayer || !host || !frame) return;

        windowLayer.addChild(frame);

        return () => {
            if (!host.destroyed && !frame.destroyed) host.addChild(frame);
        };
    }, [ placed, windowLayer, frameRef ]);

    const frame = (
        <WindowPlacedContext.Provider value={true}>
            <Box
                ref={attachFrame}
                x={offset.dx}
                y={offset.dy}
                zIndex={onTop ? (ON_TOP_Z_INDEX + zIndex) : zIndex}
                renderable={revealed}
                alpha={alpha}
                /*
                 * Pixi prunes the children of a box whose hit area misses the pointer, so a frame
                 * that holds what lies past its own rectangle (a frameless one's content, its panes)
                 * has no hit area and is hit through what it holds, a framed one through the filler
                 * below.
                 */
                pointerTransparent={frameless || !!panes}
                {...handlers}
                layout={{
                    // A window sits at its own rectangle on the desktop: in flow, every window that
                    // opens beside it would push it along.
                    position: 'absolute',
                    flexDirection: 'column',
                    minWidth,
                    minHeight,
                    width: minWidth,
                    height: minHeight,
                    ...expandSides(config.layout),
                    ...expandSides(layout),
                    ...sizeLayout,
                    ...(size && { width: size.width, height: size.height }),
                }}
            >
                { panes && !frameless && <Box layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} /> }
                { panes && (
                    <Box
                        pointerTransparent
                        zIndex={panesInFront ? 30 : undefined}
                        layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
                    >
                        <DragTargetContext.Provider value={heldTarget}>
                            {panes}
                        </DragTargetContext.Provider>
                    </Box>
                ) }
                { !frameless && resolvedShadow && (
                    <ShadowLayer
                        {...resolvedShadow}
                        layer={resolvedLayer}
                        plain={resolvedPlain}
                    />
                ) }
                { !frameless && resolvedLayer && (
                    <BackgroundLayer
                        layer={resolvedLayer}
                        tintColor={resolvedTint}
                        tintMode={resolvedTintMode}
                    />
                ) }
                {/* The skin's `colorize="false"` pieces, over the tinted art and under the shine. */}
                { !frameless && resolvedPlain && <BackgroundLayer layer={resolvedPlain} /> }
                { !frameless && resolvedOverlay && <BackgroundLayer layer={resolvedOverlay} /> }
                { backdrop }
                { frameless
                    ? (
                            // No header, no scaler, and no crop: what it holds is the window.
                            <Box
                                ref={setContentNode}
                                pointerTransparent
                                zIndex={20}
                                layout={margins ? { ...contentLayout, ...marginsLayout(margins, fitWidth, fitHeight, contentBounds) } : { flex: 1, flexDirection: 'column', ...contentLayout }}
                            >
                                <DragTargetContext.Provider value={heldTarget}>
                                    {children}
                                </DragTargetContext.Provider>
                            </Box>
                        )
                    : (
                            <VariantCascadeProvider map={ownCascade}>
                                <Header
                                    ref={titleBarRef}
                                    caption={caption}
                                    tintColor={resolvedTint}
                                    tintMode={resolvedTintMode}
                                    // A colour the window's code gives its frame's text is its title's too.
                                    textColor={textColor}
                                    onClose={onClose}
                                    closeButtonVisible={closeButtonVisible}
                                    closeVariant={closeButtonVariant}
                                    onMenu={onMenu}
                                    helpPage={helpPage}
                                    onHelp={onHelp}
                                    headerChildren={headerChildren}
                                    onPointerDown={headerPointerDown}
                                />
                                <ContentArea
                                    ref={setContentNode}
                                    // Cropped by the frame, not by this box: the margins are how far
                                    // past its own edges the children may reach on each side. See
                                    // `ContentArea`.
                                    clipOutset={margins}
                                    layout={margins ? { ...contentLayout, ...marginsLayout(margins, fitWidth, fitHeight, contentBounds) } : contentLayout}
                                >
                                    <DragTargetContext.Provider value={heldTarget}>
                                        {children}
                                    </DragTargetContext.Provider>
                                </ContentArea>
                                <Scaler
                                    // `_FRAME_SCALER` is tagged `_COLORIZE`, so the corner takes the
                                    // window's own colour as the header does.
                                    tintColor={resolvedTint}
                                    direction={resizeDirection}
                                    onPointerDown={onScalerPointerDown}
                                />
                            </VariantCascadeProvider>
                        ) }
            </Box>
        </WindowPlacedContext.Provider>
    );

    if (placed) return frame;

    return (
        <Box
            ref={hostRef}
            // Only a mount point: the frame is moved from here into the window layer, and handed
            // back before React unmounts it.
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        >
            {frame}
        </Box>
    );
};

Frame.displayName = 'Frame';
