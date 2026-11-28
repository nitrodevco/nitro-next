import { IRoomDimmerPreset } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { LayoutImage, TemplateItem, TemplateWindow, useTemplate } from '#base/theme';
import { formatHexColorText, HEX_COLOR_TEXT_MAX_CHARS, parseHexColorText } from '#base/utils';
import { useFurnitureSlider } from '#base/views/room-widgets/furniture/useFurnitureSlider';

/** The seven moods the dimmer offers, as `DimmerFurniWidget.AVAILABLE_COLORS` lists them. */
const DIMMER_COLORS: number[] = [ 0x74F5F5, 0x0053F7, 0xE759DE, 0xEA4532, 0xF2F851, 0x82F349, 0x000000 ];

/** `DimmerFurniWidget.minLights` (76 for both effects) and `DimmerViewAlphaSlider`'s default max. */
const MIN_BRIGHTNESS = 76;
const MAX_BRIGHTNESS = 255;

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
 * The room dimmer, `DimmerView`, on the `dimmer_ui` layout (277x269 since build 116), which `createWindow` builds
 * into a container at (100, 100): three saved moods as the tabs of `tab_context`, then the colour
 * grid, the brightness slider and the background-only `type_checkbox` for whichever is selected.
 * While it is open the room previews the mood; Apply is what everyone else sees. `update` shows
 * `tabbedview` only while the dimmer is on and `off_border` only while it is off, enables
 * `apply_button` only while it is on, and captions `on_off_button` by the state. `off_image` is
 * given `dimmer_info`.
 *
 * The colour grid is `DimmerViewColorGrid.populateColourGrid`: a `dimmer_color_chooser_cell` clone
 * per colour in `color_grid`, white-filled and sized to `dimmer_color_frame`; its `BG_BORDER` bitmap
 * is `dimmer_color_frame`, its `COLOR_IMAGE` `dimmer_color_button` put through a `ColorTransform`
 * whose multipliers are the colour's channels over 255 (a multiplying tint, so the black mood is a
 * black button), and its `COLOR_CHOSEN` `dimmer_color_selected`, shown only on the selected cell
 * (`select`). A click on a cell selects its colour. The brightness slider is `DimmerViewAlphaSlider`
 * (see `useFurnitureSlider`), reporting a value only when the button is released.
 *
 * Build 116's `hex_color` input makes the colour any RGB, not only one of the seven: it shows the
 * selected colour as `#RRGGBB` (`setColor`), six hex digits typed into it become the colour and are
 * previewed (`windowProcedure2`), the text staying as typed, and `hex_swatch` is filled with the
 * colour (`update`). While the text names no colour `apply_button` is disabled. A colour that is
 * none of the seven selects no cell.
 *
 * Build 116's `lighting_checkbox` ("keep furniture lights unchanged", `widget.dimmer.preserve_lights`)
 * is part of the mood: a click previews it (`previewCurrentSetting`) and Apply stores it. The
 * presets carry it only for a client that announced `room_dimmer_lights` to a server honouring it
 * (`ClientCapabilities.ts`); without that the checkbox and its label are hidden, since nothing
 * would keep the choice.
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

    /** `windowProcedure2`. */
    const fromHex = (text: string) => {
        setTypedHex(text);

        const typed = parseHexColorText(text);

        if (typed !== undefined) onChangeColor(typed);
    };
    const slider = useFurnitureSlider({ container: 'brightness_container', value: brightness, min: MIN_BRIGHTNESS, max: MAX_BRIGHTNESS, reportOnEveryEvent: false, onChange: onChangeBrightness });

    const cells: TemplateItem[] = cell
        ? DIMMER_COLORS.map(swatch => ({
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
                // Hidden while off, not rebuilt: Turn on shows the same tabs and slider again, the knob
                // where it was let go (`DimmerView.update` only flips `visible`).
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
                // The cells are sized before `addGridItem` in Flash; here they are once added, so the
                // grid lays them out again at their size (`rebuildGridStructure`, on its own resize).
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
