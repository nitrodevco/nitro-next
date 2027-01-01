/**
 * The skin of a `dropmenu` window: its frame with the down arrow, and whatever it holds as children.
 * `Dropmenu` is the control built on it; use that.
 *
 * With `expanded` it is the open list (`DropMenuController`): a second frame over the menu's own
 * rectangle, grown to the items (with a 3px padding item under them) plus 4, so frame and list are
 * one piece with the arrow still in its top right corner. The list sits at `listInset`, and the
 * arrow never hovers there.
 */
import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';

import { Box, BoxLayout } from './Box';
import { VariantCascadeProvider } from './cascade';
import { useThemeVariant } from './hooks';
import { BackgroundLayer, SpriteLayer } from './layer';
import { ScrollArea } from './ScrollArea';
import { DROPMENU_EXPANDED_MARGIN, DROPMENU_EXPANDED_PADDING_ITEM_HEIGHT, expandSides, ThemeProps, ThemeVariant, ThemeWithStatesVariant, wrapTextChildren } from './utils';
import { themeVariantOf } from './utils/themeRegistry';

/** Where the skin layout puts `_DROPLIST_ITEMLIST`: its left/top/right inset in the frame. */
export interface DropmenuListInset {
    left: number;
    top: number;
    right: number;
}

export type DropmenuVariant = (ThemeVariant | ThemeWithStatesVariant) & {
    arrowTextureKey?: string;
    /** The arrow while the menu is hovered; `arrowTextureKey` otherwise. */
    arrowHoveringTextureKey?: string;
    /** The skin's `arrow` entity: fixed size, kept at this distance from the top right corner. */
    arrowLayout?: BoxLayout;
    listInset: DropmenuListInset;
};

const DEFAULT_ARROW_LAYOUT: BoxLayout = { right: 5, top: 2, width: 16, height: 16 };

/**
 * How far from the menu's right edge the closed menu's caption ends: where `_DROPLIST_REGION` does in
 * every skin layout (`closeExpandedMenuView`). A long caption runs over the arrow.
 */
const TITLE_INSET_RIGHT = 6;

/**
 * The closed menu's caption box. A caption longer than the menu is clipped to the room the frame
 * leaves it, as in Flash, and adds no width of its own: a text leaf would otherwise widen the menu,
 * arrow and all, past the window that holds it.
 */
const captionLayout = (frame: BoxLayout): BoxLayout => ({
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    ...((frame.alignItems !== undefined) ? { alignItems: frame.alignItems } : {}),
    ...((frame.justifyContent !== undefined) ? { justifyContent: frame.justifyContent } : {}),
    overflow: 'hidden',
});

/**
 * Where the closed menu's caption starts: the skin layout's `_DROPLIST_TITLETEXT` x (10 in
 * `habbo_window_layout_dropmenu`, `_black` and `illumina_light_dropmenu`, 6 in `_dropmenu_3`). The
 * open list's text starts there too (`listInset` plus the item's `_BTN_TEXT` left margin of 4). A
 * style with no skin of its own (`ros_room_settings`' style 2 menus) is drawn by the default one, as
 * its frame and item are.
 */
const titleInsetLeft = (variant: string, defaultVariant: string, inset: DropmenuListInset | undefined): number => {
    const item = themeVariantOf<ThemeWithStatesVariant>('dropmenuItem', variant) ?? themeVariantOf<ThemeWithStatesVariant>('dropmenuItem', defaultVariant);

    return (inset?.left ?? 0) + Number(expandSides(item?.layout)?.paddingLeft ?? 0);
};

export interface DropmenuFrameProps extends ThemeProps<DropmenuVariant> {
    /** Draw the open list: the children are the items, stacked inside the frame. */
    expanded?: boolean;
    /** With `expanded`: the list's visible height when it scrolls. */
    listHeight?: number;
    children?: ReactNode;
}

export const DropmenuFrame: ForwardRefExoticComponent<DropmenuFrameProps & RefAttributes<PixiContainer>> = forwardRef<PixiContainer, DropmenuFrameProps>(
    ({
        variant,
        defaultVariant,
        tooltip,
        tooltipDelay,
        layout,
        tintColor,
        textStyle,
        textColor,
        visible,
        zIndex,
        expanded = false,
        listHeight,
        children,
        onPointerOver,
        onPointerOut,
        onPointerDown,
        onPointerUp,
        onPointerUpOutside,
        onPointerTap,
    }, ref) => {
        const { resolvedVariant, ownCascade, config, state, handlers, resolvedLayer, resolvedOverlay, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<DropmenuVariant>({
            cascadeKey: 'dropmenu',
            variant,
            defaultVariant,
            tooltip,
            tooltipDelay,
            tintColor,
            textStyle,
            textColor,
            onPointerOver,
            onPointerOut,
            onPointerDown,
            onPointerUp,
            onPointerUpOutside,
            onPointerTap,
        });

        const arrowTextureKey = (!expanded && (state === 'hovering') && config.arrowHoveringTextureKey) ? config.arrowHoveringTextureKey : config.arrowTextureKey;
        const inset = config.listInset;
        const scrolls = expanded && (listHeight !== undefined);
        // The padding item is the list's last item: under the items, and scrolled with them.
        const contentLayout: BoxLayout = expanded
            ? {
                    flexDirection: 'column',
                    paddingLeft: inset.left,
                    paddingTop: inset.top,
                    paddingRight: inset.right,
                    paddingBottom: (DROPMENU_EXPANDED_MARGIN - inset.top) + (scrolls ? 0 : DROPMENU_EXPANDED_PADDING_ITEM_HEIGHT),
                }
            : { paddingLeft: titleInsetLeft(resolvedVariant, defaultVariant ?? '0', inset), paddingRight: TITLE_INSET_RIGHT };
        const content = wrapTextChildren(children, { textStyle: resolvedTextStyle, textColor: resolvedTextColor });
        const frameLayout: BoxLayout = { position: 'relative', ...contentLayout, ...config.layout, ...layout };

        return (
            <Box
                ref={ref}
                visible={visible}
                zIndex={zIndex}
                layout={frameLayout}
                {...handlers}
            >
                {resolvedLayer && (
                    <BackgroundLayer
                        layer={resolvedLayer}
                        tintColor={resolvedTint}
                    />
                )}
                {arrowTextureKey && (
                    <SpriteLayer
                        textureKey={arrowTextureKey}
                        layout={{ position: 'absolute', ...(config.arrowLayout ?? DEFAULT_ARROW_LAYOUT) }}
                    />
                )}
                {resolvedOverlay && <BackgroundLayer layer={resolvedOverlay} />}
                <VariantCascadeProvider map={ownCascade}>
                    {scrolls
                        ? (
                                <ScrollArea
                                    variant={variant}
                                    layout={{ width: '100%', height: listHeight }}
                                    contentLayout={{ position: 'relative', width: '100%', flexDirection: 'column', gap: 0, paddingBottom: DROPMENU_EXPANDED_PADDING_ITEM_HEIGHT }}
                                >
                                    {content}
                                </ScrollArea>
                            )
                        : expanded
                            ? content
                            : (
                                    // No handlers of its own: a tap goes through to the frame's.
                                    <Box
                                        pointerTransparent
                                        layout={captionLayout(frameLayout)}
                                    >
                                        {content}
                                    </Box>
                                )}
                </VariantCascadeProvider>
            </Box>
        );
    },
);

DropmenuFrame.displayName = 'DropmenuFrame';
