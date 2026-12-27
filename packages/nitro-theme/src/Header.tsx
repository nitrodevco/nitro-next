import { Container as PixiContainer } from 'pixi.js';
import { forwardRef, ForwardRefExoticComponent, ReactNode, RefAttributes } from 'react';

import { Box, BoxLayout } from './Box';
import { VariantCascadeProvider } from './cascade';
import { CloseButton } from './CloseButton';
import { useThemeVariant } from './hooks';
import { BackgroundLayer, ColorLayer } from './layer';
import { ThemeText } from './ThemeText';
import { expandSides, ThemeProps, ThemeVariant } from './utils';

export type HeaderVariant = ThemeVariant & {
    needsBgChip?: boolean;
    /** The skin's `header_button_menu`: its close button style and where the skin puts it, from the header's top left. */
    menuButton?: { variant: string; left: number; top: number };
    /** Where the window layout pins the title (`header_title_text`), from the header's top left, instead of centring it. */
    captionAt?: { left: number; top: number };
    /**
     * How far below the header's top the caption sits: `header_title_text`'s own `y` plus its
     * `margins.top` (1 for `habbo_window_layout_header`, 3 for `_3` and `_7`). Flash does not centre
     * the title vertically. A rendered text includes the `TextField` gutter, so the numbers are used
     * as written. Left out, the caption centres in the header, for the variants whose layout has no
     * title `y`.
     */
    captionTop?: number;
    /**
     * How far below the header's top the `_CONTROLS` item list sits: its `y`, 0 in
     * `habbo_window_layout_header` and 2 in `_3` and `_7`. Left out for a layout with no item list
     * (the leaderboard and illumina dark headers), where the buttons centre in the header.
     */
    controlsTop?: number;
    /**
     * Where the window layout pins `header_button_close`, from the header's top right, instead of
     * centring it on the right edge. It must be inside the header's box, as a press reaches nothing
     * past it: a negative inset is drawn at the edge, with a warning.
     */
    closeAt?: { right: number; top: number };
    /** Not Flash's: the caption's margin either side (`header_title_text`'s `margins`, 8 in every header layout). */
    captionPadding?: number;
    /**
     * The close button style of the layout's `header_button_help`, for the window layouts that have
     * one (`habbo_window_layout_header_3` and `_7`).
     */
    helpButton?: string;
};

/** `spacing` of the header layouts' `_CONTROLS` item list. */
const CONTROLS_SPACING = 5;

/** `header_title_text`'s `margins` left and right in `habbo_window_layout_header` and `_3`. */
const CAPTION_PADDING = 8;

/** The header variants whose `closeAt` was warned about, so each is said once. */
const warnedCloseAt = new Set<string>();

/**
 * `closeAt` kept inside the header's box, where a press can reach the button. A negative inset is a
 * theme author's mistake, warned once per variant.
 */
const closeAtInBox = (closeAt: { right: number; top: number }, variant: string) => {
    if ((closeAt.right >= 0) && (closeAt.top >= 0)) return closeAt;

    if (!warnedCloseAt.has(variant)) {
        warnedCloseAt.add(variant);
        console.warn(`[Theme] header variant '${variant}': closeAt { right: ${closeAt.right}, top: ${closeAt.top} } puts the close button outside the header, where no press reaches it; it is drawn at the header's edge. Widen the header (a border or padding) to place it further out.`);
    }

    return { right: Math.max(0, closeAt.right), top: Math.max(0, closeAt.top) };
};

export interface HeaderProps extends ThemeProps<HeaderVariant> {
    caption?: string;
    onClose?: () => void;
    /** False for a dialog that disposes `header_button_close` (`SimpleAlertDialog`). */
    closeButtonVisible?: boolean;
    /** The close button's style where the window code changes it from the skin's. */
    closeVariant?: string;
    /** Shows the skin's menu button, for the variants whose skin has one (`menuButton`). */
    onMenu?: () => void;
    /**
     * A page other than '' shows `header_button_help`, on the variants that have one (`helpButton`),
     * and a click on it hands the page to `onHelp`.
     */
    helpPage?: string;
    onHelp?: (page: string) => void;
    /**
     * Whether the help button shows, over `helpPage`. A captioned container's header
     * (`camera_interface_xml`) has no `FrameController` to hide its `header_button_help`, so it
     * shows unless its window's code hides it.
     */
    helpButtonVisible?: boolean;
    /**
     * Windows added over the title bar, placed against the header's top left: what stands in the
     * disposed close button's place (the wired keyboard's `transparency_button`).
     */
    headerChildren?: ReactNode;
}

/**
 * A frame's title bar (`HeaderController`): its skin, the caption where the window layout puts it,
 * and the `_CONTROLS` buttons (close, help, menu) the frame style has.
 */
export const Header: ForwardRefExoticComponent<HeaderProps & RefAttributes<PixiContainer>> = forwardRef<PixiContainer, HeaderProps>(
    ({
        variant,
        defaultVariant,
        tooltip,
        tooltipDelay,
        layout,
        tintColor,
        tintMode,
        textStyle,
        textColor,
        visible,
        caption,
        onClose,
        closeButtonVisible = true,
        closeVariant,
        onMenu,
        helpPage,
        onHelp,
        helpButtonVisible,
        headerChildren,
        onPointerOver,
        onPointerOut,
        onPointerDown,
        onPointerUp,
        onPointerUpOutside,
        onPointerTap,
    }, ref) => {
        const { resolvedVariant, ownCascade, config, handlers, resolvedLayer, resolvedOverlay, resolvedTint, resolvedTextStyle, resolvedTextColor } = useThemeVariant<HeaderVariant>({
            cascadeKey: 'header',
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

        const title = caption && (
            <ThemeText
                text={caption}
                textStyle={resolvedTextStyle}
                textOptions={{ fill: resolvedTextColor }}
            />
        );
        /*
         * A variant whose window layout pins the title or close button places them there; the rest
         * centre the title and put the close button on the right edge.
         *
         * As in Flash, the title is centred across the whole header and the buttons sit at their own
         * rectangles. So it is out of flow: in flow it would share the row, and a control joining it
         * would push it off centre.
         */
        // `header_title_text`'s vertical place (see `captionTop`) and its own `margins`, 8 either
        // side. `@pixi/layout` defaults `flexDirection` to `row`, so the vertical placement is
        // `alignItems`.
        const captionPlacement: BoxLayout = {
            ...(config.captionTop !== undefined
                ? { alignItems: 'flex-start', paddingTop: config.captionTop }
                : { alignItems: 'center' }),
            paddingLeft: config.captionPadding ?? CAPTION_PADDING,
            paddingRight: config.captionPadding ?? CAPTION_PADDING,
        };
        const titleNode = config.captionAt
            ? title && <Box layout={{ position: 'absolute', left: config.captionAt.left, top: config.captionAt.top }}>{title}</Box>
            : title && (config.needsBgChip
                ? (
                        // A `background="true"` label's chip is the caption's own box - the text and
                        // its margins - so the caption keeps a box of its own, centred in the header.
                        <Box layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch' }}>
                            <Box layout={{ position: 'relative', height: '100%', justifyContent: 'center', ...captionPlacement }}>
                                <ColorLayer color={resolvedTint} />
                                {title}
                            </Box>
                        </Box>
                    )
                : (
                        // Centred across the header inside equal margins: the same place as a
                        // centred caption box, without the box.
                        <Box layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, flexDirection: 'row', justifyContent: 'center', ...captionPlacement }}>
                            {title}
                        </Box>
                    ));
        // The help button shows while there is a page. The item list it shares with the close button
        // keeps its right edge, so it sits `spacing` left of the close button.
        const helpNode = (config.helpButton && (helpButtonVisible ?? !!helpPage)) && (
            <CloseButton
                variant={config.helpButton}
                onPointerTap={() => onHelp?.(helpPage ?? '')}
                layout={{ marginRight: CONTROLS_SPACING }}
            />
        );
        // The `_CONTROLS` item list: at the variant's pinned place, or on the right edge at the
        // list's own `y` (see `controlsTop`). A variant with a close button and nothing else to list
        // places the button there itself. That is decided by the variant, not by whether a help page
        // is set now, so the button is not swapped for another node while the header is mounted.
        const closeAt = config.closeAt && closeAtInBox(config.closeAt, String(resolvedVariant));
        const controlsAt: BoxLayout = closeAt
            ? { position: 'absolute', right: closeAt.right, top: closeAt.top }
            : { position: 'absolute', right: 0, ...(config.controlsTop !== undefined && { top: config.controlsTop }) };
        const listed = !!config.helpButton || (!config.closeAt && !!config.needsBgChip);
        const closeNode = listed
            ? (
                    <Box layout={{ ...controlsAt, flexDirection: 'row', ...(!config.closeAt && { paddingLeft: 2, alignItems: 'center' }) }}>
                        { !config.closeAt && config.needsBgChip && <ColorLayer color={resolvedTint} /> }
                        {helpNode}
                        {closeButtonVisible && (
                            <CloseButton
                                variant={closeVariant}
                                onPointerTap={onClose}
                            />
                        )}
                    </Box>
                )
            : closeButtonVisible && (
                <CloseButton
                    variant={closeVariant}
                    onPointerTap={onClose}
                    layout={controlsAt}
                />
            );

        return (
            <Box
                ref={ref}
                visible={visible}
                layout={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    ...expandSides(config.layout),
                    ...expandSides(layout),
                }}
                {...handlers}
            >
                <BackgroundLayer
                    layer={resolvedLayer}
                    tintColor={resolvedTint}
                    tintMode={tintMode ?? config.tintMode}
                />
                <BackgroundLayer layer={resolvedOverlay} />
                <VariantCascadeProvider map={ownCascade}>
                    {titleNode}
                    {onMenu && config.menuButton && (
                        <CloseButton
                            variant={config.menuButton.variant}
                            onPointerTap={onMenu}
                            layout={{ position: 'absolute', left: config.menuButton.left, top: config.menuButton.top }}
                        />
                    )}
                    {closeNode}
                    {headerChildren}
                </VariantCascadeProvider>
            </Box>
        );
    },
);

Header.displayName = 'Header';
