/**
 * The new user flow's own widget kit (`onBoardingHcUi`), which draws with the `habbo-loader-ui`
 * library's bitmaps rather than the window manager's skins.
 *
 * A button's skin is inactive, pressed (held down over it, or selected), editing, or the rollover
 * while hovered; its action runs on release over the button.
 */
import { BLEND_MODES, Container as PixiContainer, Texture } from 'pixi.js';
import { ReactNode, useEffect, useRef, useState } from 'react';

import { Box, BoxLayout, getTextureSilhouette, LayoutImage, ThemeImage, ThemeText, toCssHexColor, useLayoutSize, useTextureFromUrl } from '#base/theme';

export const HITCH_TEXT_BODY_COLOUR = '#7ecaee';

interface OnboardingTextProps {
    text: string;
    size: number;
    color: string;
    bold?: boolean;
    italic?: boolean;
    /** A wrapped (`multiline`) field's width; a single line takes its text's width. */
    width?: number;
    /** Flash's text field `thickness` (the headers' 50). */
    thickness?: number;
    alpha?: number;
    layout?: BoxLayout;
}

/** The field's 2px gutter is part of its box, as in Flash. */
export const OnboardingText = ({ text, size, color, bold = false, italic = false, width, thickness, alpha, layout }: OnboardingTextProps) => (
    <ThemeText
        text={text}
        textStyle="u_regular"
        textOptions={{ fontSize: size, fill: color, ...(width ? { wordWrap: true, wordWrapWidth: width - 4 } : {}) }}
        flashFormat={{ bold, italic, kerning: false, ...(thickness !== undefined ? { thickness } : {}) }}
        verticalAlign="top"
        alpha={alpha}
        layout={{ ...(width ? { width } : {}), ...layout }}
    />
);

interface OnboardingImageProps {
    src: string;
    x?: number;
    y?: number;
    alpha?: number;
    blendMode?: BLEND_MODES;
    visible?: boolean;
}

/** A bitmap at its own size. */
export const OnboardingImage = ({ src, x = 0, y = 0, alpha, blendMode, visible = true }: OnboardingImageProps) => (visible
    ? (
            <ThemeImage
                src={src}
                alpha={alpha}
                blendMode={blendMode}
                layout={{ position: 'absolute', left: x, top: y }}
            />
        )
    : null);

interface OnboardingNineSliceProps {
    src: string;
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
    tint?: number;
    layout?: BoxLayout;
}

/** A bitmap stretched over a box by its 3x3 grid. */
export const OnboardingNineSlice = ({ src, left, top, right, bottom, width, height, tint = 0xffffff, layout }: OnboardingNineSliceProps) => {
    const texture = useTextureFromUrl(src);

    if (!texture) return null;

    return (
        <pixiNineSliceSprite
            texture={texture}
            leftWidth={left}
            topHeight={top}
            rightWidth={right}
            bottomHeight={bottom}
            tint={tint}
            alpha={1}
            visible
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width, height, ...layout }}
        />
    );
};

/** The skins a button draws itself with. `undefined` draws nothing in that state. */
export interface OnboardingButtonSkins {
    normal: ReactNode;
    /** Held down over it, or selected. */
    pressed: ReactNode;
    inactive?: ReactNode;
    /** The part being edited. */
    editing?: ReactNode;
    /** Hovered while normal. */
    rollover?: ReactNode;
}

interface OnboardingButtonProps {
    skins: OnboardingButtonSkins;
    width: number;
    height: number;
    onPress: () => void;
    active?: boolean;
    selected?: boolean;
    editing?: boolean;
    visible?: boolean;
    layout?: BoxLayout;
    children?: ReactNode;
}

export const OnboardingButton = ({ skins, width, height, onPress, active = true, selected = false, editing = false, visible = true, layout, children }: OnboardingButtonProps) => {
    const [ hover, setHover ] = useState(false);
    const [ pressed, setPressed ] = useState(false);
    // Read by the release, which can come in the same frame as the press, before a re-render.
    const pressedRef = useRef(false);
    const press = (value: boolean) => {
        pressedRef.current = value;
        setPressed(value);
    };

    if (!visible) return null;

    let state = active ? ((((pressed && hover) || selected)) ? 2 : 1) : 3;

    if (editing) state = 4;

    const skin = (state === 2)
        ? skins.pressed
        : (state === 3)
                ? (skins.inactive ?? skins.normal)
                : (state === 4)
                        ? (skins.editing ?? skins.normal)
                        : ((hover && skins.rollover) ? skins.rollover : skins.normal);

    return (
        <Box
            cursor={active ? 'pointer' : 'default'}
            layout={{ position: 'absolute', width, height, ...layout }}
            onPointerOver={() => active && setHover(true)}
            onPointerOut={() => setHover(false)}
            onPointerDown={() => active && press(true)}
            onPointerUp={() => {
                if (!pressedRef.current) return;

                press(false);
                onPress();
            }}
            onPointerUpOutside={() => press(false)}
        >
            {skin}
            {children}
        </Box>
    );
};

/** The 50x53 round grid button. */
const ROUND_BUTTON_SKINS: OnboardingButtonSkins = {
    normal: <OnboardingImage src={LayoutImage('habbo-loader-ui/button_grid.png')} />,
    pressed: <OnboardingImage src={LayoutImage('habbo-loader-ui/button_grid_selected_inactive.png')} />,
    inactive: <OnboardingImage src={LayoutImage('habbo-loader-ui/button_grid.png')} />,
    editing: <OnboardingImage src={LayoutImage('habbo-loader-ui/button_grid_selected_active.png')} />,
    rollover: <OnboardingImage src={LayoutImage('habbo-loader-ui/button_grid_over.png')} />,
};

/** A part of the grid, its thumbnail inside. */
export const OnboardingRoundButton = (props: Omit<OnboardingButtonProps, 'skins' | 'width' | 'height'>) => (
    <OnboardingButton
        {...props}
        skins={ROUND_BUTTON_SKINS}
        width={50}
        height={53}
    />
);

/** The dice has one bitmap for every state. */
const RANDOMIZE_BUTTON_SKINS: OnboardingButtonSkins = {
    normal: <OnboardingImage src={LayoutImage('habbo-loader-ui/rnd_button.png')} />,
    pressed: <OnboardingImage src={LayoutImage('habbo-loader-ui/rnd_button.png')} />,
    rollover: <OnboardingImage src={LayoutImage('habbo-loader-ui/rnd_button.png')} />,
};

/** The dice (50x52). */
export const OnboardingRandomizeButton = (props: Omit<OnboardingButtonProps, 'skins' | 'width' | 'height'>) => (
    <OnboardingButton
        {...props}
        skins={RANDOMIZE_BUTTON_SKINS}
        width={50}
        height={52}
    />
);

/** A captioned button's scale-9 grid, on 24x24 skins. */
const captionedSkin = (name: string, width: number) => (
    <OnboardingNineSlice
        src={LayoutImage(`habbo-loader-ui/${name}.png`)}
        left={8}
        top={10}
        right={10}
        bottom={10}
        width={width}
        height={GREEN_BUTTON_HEIGHT}
    />
);

/** Each colour's bitmaps: normal, pressed, inactive, rollover. */
const CAPTIONED_SKINS = {
    green: [ 'button_skin_green_hc', 'button_skin_green_pressed', 'button_skin_green_inactive', 'button_skin_green_rollover' ],
    red: [ 'button_skin_pink', 'button_skin_pink_pressed', 'button_skin_pink_inactive', 'button_skin_pink_rollover' ],
} as const;

export const GREEN_BUTTON_HEIGHT = 40;

/** The button is its caption's width and this much. */
const GREEN_BUTTON_PADDING = 64;

interface OnboardingCaptionedButtonProps {
    color: keyof typeof CAPTIONED_SKINS;
    caption: string;
    onPress: () => void;
    active?: boolean;
    visible?: boolean;
    layout?: BoxLayout;
}

/**
 * As wide as its caption plus 64, the caption in Ubuntu 18 bold white, centred 2px up and left as
 * Flash places it.
 */
const OnboardingCaptionedButton = ({ color, caption, onPress, active, visible = true, layout }: OnboardingCaptionedButtonProps) => {
    const [ captionNode, setCaptionNode ] = useState<PixiContainer | null>(null);
    // The caption's field is its text and the 2px gutter either side; the button is the text and
    // 64.
    const width = Math.max(0, Math.round(useLayoutSize(captionNode).width) - 4) + GREEN_BUTTON_PADDING;
    const [ normal, pressed, inactive, rollover ] = CAPTIONED_SKINS[color];

    return (
        <OnboardingButton
            skins={{
                normal: captionedSkin(normal, width),
                pressed: captionedSkin(pressed, width),
                inactive: captionedSkin(inactive, width),
                rollover: captionedSkin(rollover, width),
            }}
            width={width}
            height={GREEN_BUTTON_HEIGHT}
            onPress={onPress}
            active={active}
            visible={visible}
            layout={layout}
        >
            <Box
                layout={{ position: 'absolute', left: 0, top: 0, width, height: GREEN_BUTTON_HEIGHT, alignItems: 'center', justifyContent: 'center' }}
                pointerTransparent
            >
                <Box
                    ref={setCaptionNode}
                    layout={{ marginLeft: -4, marginTop: -4 }}
                    pointerTransparent
                >
                    <OnboardingText
                        text={caption}
                        size={18}
                        color="#ffffff"
                        bold
                    />
                </Box>
            </Box>
        </OnboardingButton>
    );
};

export const OnboardingGreenButton = (props: Omit<OnboardingCaptionedButtonProps, 'color'>) => (
    <OnboardingCaptionedButton
        {...props}
        color="green"
    />
);

export const OnboardingRedButton = (props: Omit<OnboardingCaptionedButtonProps, 'color'>) => (
    <OnboardingCaptionedButton
        {...props}
        color="red"
    />
);

interface OnboardingColorButtonProps {
    rgb: number;
    selected: boolean;
    onPress: () => void;
    layout?: BoxLayout;
}

/** 44x46: the round chip filled with the colour, its frame drawn over it. */
export const OnboardingColorButton = ({ rgb, selected, onPress, layout }: OnboardingColorButtonProps) => {
    const inside = useTextureFromUrl(LayoutImage('habbo-loader-ui/color_round_chip_in.png'));
    const chip: Texture | undefined = inside && getTextureSilhouette(inside, toCssHexColor(rgb));
    const skin = (frame: string) => (
        <>
            {chip && (
                <pixiSprite
                    texture={chip}
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, width: chip.width, height: chip.height }}
                />
            )}
            <OnboardingImage src={frame} />
        </>
    );

    return (
        <OnboardingButton
            skins={{
                normal: skin(LayoutImage('habbo-loader-ui/color_chip_round_default.png')),
                pressed: skin(LayoutImage('habbo-loader-ui/color_chip_round_selected.png')),
                rollover: skin(LayoutImage('habbo-loader-ui/color_chip_round_press.png')),
            }}
            width={44}
            height={46}
            selected={selected}
            onPress={onPress}
            layout={layout}
        />
    );
};

interface OnboardingRadioButtonProps {
    caption: string;
    on: string;
    off: string;
    selected: boolean;
    /** No button of the group is selected yet: every caption is still the selected colour. */
    groupUnset?: boolean;
    onSelect: () => void;
}

/** The selected caption at 0.7, the others at 0.6 once one is chosen. */
const RADIO_ON_COLOR = '#e7f6ba';
const RADIO_OFF_COLOR = '#7d9a97';

/** The mark at 0.8, the caption 6 to its right. */
export const OnboardingRadioButton = ({ caption, on, off, selected, groupUnset = false, onSelect }: OnboardingRadioButtonProps) => {
    const lit = selected || groupUnset;

    return (
        <Box
            cursor="pointer"
            layout={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}
            onPointerUp={onSelect}
        >
            <ThemeImage
                src={selected ? on : off}
                alpha={0.8}
                layout={{ marginRight: 6 }}
            />
            <OnboardingText
                text={caption}
                size={20}
                color={lit ? RADIO_ON_COLOR : RADIO_OFF_COLOR}
                bold
                italic
                alpha={lit ? 0.7 : 0.6}
            />
        </Box>
    );
};

interface OnboardingBalloonProps {
    width: number;
    height: number;
    color: number;
    /** Where the point is. */
    point?: 'none' | 'down';
    /** The point's distance from the left. */
    pointX?: number;
    layout?: BoxLayout;
}

/** The dark balloon's 3x3 grid (`[5, 4, 5]` x `[11, 1, 5]`), multiplied by the colour. */
export const OnboardingBalloon = ({ width, height, color, point = 'none', pointX = 0, layout }: OnboardingBalloonProps) => (
    <Box layout={{ position: 'absolute', width, height: height + ((point === 'down') ? 10 : 0), ...layout }}>
        <OnboardingNineSlice
            src={LayoutImage('habbo-loader-ui/block_dark_base.png')}
            left={5}
            top={11}
            right={5}
            bottom={5}
            width={width}
            height={height}
            tint={color}
        />
        {(point === 'down') && (
            <ThemeImage
                src={LayoutImage('habbo-loader-ui/block_dark_point_down.png')}
                tint={toCssHexColor(color)}
                layout={{ position: 'absolute', left: pointX, top: height }}
            />
        )}
    </Box>
);

/** Eight 4x4 dots on a circle, each fading as the circle turns. */
const WAIT_DOTS = 8;
const WAIT_RADIUS = 8;

export const OnboardingWaitIndicator = ({ layout }: { layout?: BoxLayout }) => {
    const [ time, setTime ] = useState(0);

    useEffect(() => {
        let frame = 0;
        const tick = (now: number) => {
            setTime(now);
            frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <Box layout={{ position: 'absolute', width: 0, height: 0, ...layout }}>
            {Array.from({ length: WAIT_DOTS }, (_, index) => {
                const angle = (index * Math.PI * 2) / WAIT_DOTS;
                const shade = (index / WAIT_DOTS) - (time * 0.001);

                return (
                    <pixiGraphics
                        key={index}
                        eventMode="none"
                        alpha={shade - Math.floor(shade)}
                        draw={(graphics) => {
                            graphics.clear();
                            graphics.rect(1, 0, 2, 4).rect(0, 1, 4, 2).fill(0xffffff);
                        }}
                        layout={{ position: 'absolute', left: Math.trunc(WAIT_RADIUS * Math.sin(angle)) - 3, top: Math.trunc(WAIT_RADIUS * Math.cos(angle)) - 3, width: 4, height: 4 }}
                    />
                );
            })}
        </Box>
    );
};
