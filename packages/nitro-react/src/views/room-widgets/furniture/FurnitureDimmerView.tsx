import { RoomDimmerSettings } from '@nitrodevco/nitro-api';
import { IRoomDimmerPreset } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { LayoutImage, TemplateItem, TemplateWindow, useTemplate } from '#base/theme';
import { formatHexColorText, HEX_COLOR_TEXT_MAX_CHARS, parseHexColorText } from '#base/utils';
import { useFurnitureSlider } from '#base/views/room-widgets/furniture/useFurnitureSlider';

/** `populateColourGrid` sizes each cell to `dimmer_color_frame`. */
const COLOR_CELL_WIDTH = 27;
const COLOR_CELL_HEIGHT = 22;

/** Effect 1 lights the whole room; effect 2 tints the background only. */
const EFFECT_COLOR = 1;
const EFFECT_BACKGROUND_ONLY = 2;

const LIBRARY = 'habbo-room-ui-com';

/** The `tab_context`'s three tab buttons, one per saved mood. */
const TABS = [ 'tab_1', 'tab_2', 'tab_3' ];

export interface FurnitureDimmerViewProps {
    presets: IRoomDimmerPreset[];
    selectedPresetId: number;
    isOn: boolean;
    color: number;
    brightness: number;
    effectId: number;
    /** Whether the mood keeps the furniture lights unchanged; `undefined` while the server does not carry the option. */
    keepLights: boolean | undefined;
    onSelectPreset: (presetId: number) => void;
    onChangeColor: (color: number) => void;
    onChangeBrightness: (brightness: number) => void;
    onChangeEffect: (effectId: number) => void;
    onChangeKeepLights: (keepLights: boolean) => void;
    onApply: () => void;
    onToggle: () => void;
    onClose: () => void;
}

/**
 * The room dimmer (`DimmerView`, `dimmer_ui`): three saved moods as tabs, then the colour grid,
 * brightness slider and background-only checkbox for the selected one. The room previews the mood
 * while it is open; Apply is what everyone else sees. `hex_color` takes any RGB: Apply is disabled
 * while its text names no colour, and a colour that is none of the seven selects no cell.
 *
 * "Keep furniture lights unchanged" (`lighting_checkbox`) is part of the mood. The presets carry it
 * only for a client that announced `room_dimmer_lights` to a server honouring it
 * (`ClientCapabilities.ts`); otherwise it is hidden, since nothing would keep the choice.
 */
export const FurnitureDimmerView = ({
    presets,
    selectedPresetId,
    isOn,
    color,
    brightness,
    effectId,
    keepLights,
    onSelectPreset,
    onChangeColor,
    onChangeBrightness,
    onChangeEffect,
    onChangeKeepLights,
    onApply,
    onToggle,
    onClose,
}: FurnitureDimmerViewProps) => {
    const t = useTranslation();
    const cell = useTemplate(`${LIBRARY}/dimmer_color_chooser_cell`);
    // What was typed into `hex_color` since the colour was last set from the grid or a preset.
    const [ typedHex, setTypedHex ] = useState<string | undefined>(undefined);
    const hexInvalid = (typedHex !== undefined) && (parseHexColorText(typedHex) === undefined);

    const fromHex = (text: string) => {
        setTypedHex(text);

        const typed = parseHexColorText(text);

        if (typed !== undefined) onChangeColor(typed);
    };
    const slider = useFurnitureSlider({ container: 'brightness_container', value: brightness, min: RoomDimmerSettings.MIN_BRIGHTNESS, max: RoomDimmerSettings.MAX_BRIGHTNESS, reportOnEveryEvent: false, onChange: onChangeBrightness });

    const cells: TemplateItem[] = cell
        ? RoomDimmerSettings.COLORS.map(swatch => ({
                key: String(swatch),
                from: cell,
                bindings: {
                    '': {
                        background: true,
                        color: 0xffffff,
                        onPointerTap: () => {
                            setTypedHex(undefined);
                            onChangeColor(swatch);
                        },
                    },
                    '#BG_BORDER': { asset: LayoutImage(`${LIBRARY}/dimmer_color_frame.png`) },
                    '#COLOR_IMAGE': { asset: LayoutImage(`${LIBRARY}/dimmer_color_button.png`), color: swatch },
                    '#COLOR_CHOSEN': { asset: LayoutImage(`${LIBRARY}/dimmer_color_selected.png`), visible: swatch === color },
                },
                arrange: ({ root }) => {
                    root()?.setWidth(COLOR_CELL_WIDTH);
                    root()?.setHeight(COLOR_CELL_HEIGHT);
                },
            }))
        : [];

    return (
        <TemplateWindow
            id={`${LIBRARY}/dimmer_ui`}
            frame={{ id: 'dimmer_ui', defaultPosition: { x: 100, y: 100 }, rememberPosition: false, onClose }}
            bindings={{
                ...slider.bindings,
                off_border: { visible: !isOn },
                off_image: { asset: LayoutImage(`${LIBRARY}/dimmer_info.png`) },
                // Hidden while off, not rebuilt: Turn on shows the same tabs and slider again, the
                // knob where it was let go.
                tabbedview: { visible: isOn, keepMounted: true },
                ...Object.fromEntries(TABS.map((tab, index) => [ tab, {
                    visible: index < presets.length,
                    selected: presets[index]?.id === selectedPresetId,
                    onPointerTap: () => {
                        if (!presets[index]) return;

                        setTypedHex(undefined);
                        onSelectPreset(presets[index].id);
                    },
                } ])),
                color_grid: { items: cells },
                type_checkbox: {
                    selected: effectId === EFFECT_BACKGROUND_ONLY,
                    onPointerTap: () => onChangeEffect(effectId === EFFECT_BACKGROUND_ONLY ? EFFECT_COLOR : EFFECT_BACKGROUND_ONLY),
                },
                hex_color_label: { caption: t('widget.color.hex', 'Hex color') },
                hex_color: { caption: typedHex ?? formatHexColorText(color), maxChars: HEX_COLOR_TEXT_MAX_CHARS, onChange: fromHex },
                hex_swatch: { color: (0xFF000000 | color) >>> 0 },
                lighting_checkbox: { visible: keepLights !== undefined, selected: !!keepLights, onPointerTap: () => onChangeKeepLights(!keepLights) },
                lighting_label: { visible: keepLights !== undefined, caption: t('widget.dimmer.preserve_lights', 'Keep furniture lights unchanged') },
                apply_button: { disabled: !isOn || hexInvalid, onPointerTap: onApply },
                on_off_button: { caption: isOn ? '${widget.dimmer.button.off}' : '${widget.dimmer.button.on}', onPointerTap: onToggle },
            }}
            arrange={(windows) => {
                // Flash sizes the cells before adding them. Here they are sized once added, so the
                // grid lays them out again at their size.
                const grid = windows.find('color_grid');

                if (grid) {
                    const width = grid.width;

                    grid.setWidth(width + 1);
                    grid.setWidth(width);
                }

                slider.arrange(windows);
            }}
        />
    );
};
