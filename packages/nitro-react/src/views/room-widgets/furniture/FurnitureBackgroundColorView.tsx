import { ColorConverter } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { Region, TemplateWindow } from '#base/theme';
import { formatHexColorText, HEX_COLOR_TEXT_MAX_CHARS, parseHexColorText } from '#base/utils';
import { useFurnitureSlider } from '#base/views/room-widgets/furniture/useFurnitureSlider';

/** Each channel runs the full byte the server stores it in. */
const MIN_VALUE = 0;
const MAX_VALUE = 255;

export interface FurnitureBackgroundColorViewProps {
    hue: number;
    saturation: number;
    lightness: number;
    /** The three channels resolved to one colour, for the swatch beside the sliders. */
    previewColor: string;
    onChange: (hue: number, saturation: number, lightness: number) => void;
    onApply: () => void;
    onToggle: () => void;
    onClose: () => void;
}

/**
 * The background toner (`background_color_ui`): hue, saturation and lightness sliders, or six hex
 * digits typed into `hex_color`. The room shows no preview, as in Flash: the colour reaches it once
 * Apply has been through the server. Apply is disabled while the typed text names no colour.
 *
 * `on_off_button` keeps one caption whatever the state, as the client has no "off" text for it.
 */
export const FurnitureBackgroundColorView = ({
    hue,
    saturation,
    lightness,
    previewColor,
    onChange,
    onApply,
    onToggle,
    onClose,
}: FurnitureBackgroundColorViewProps) => {
    const t = useTranslation();
    // What was typed into `hex_color` since a slider last moved; the sliders' colour is shown otherwise.
    const [ typedHex, setTypedHex ] = useState<string | undefined>(undefined);

    /** A slider move writes the hex text again from the colour. */
    const fromSlider = (nextHue: number, nextSaturation: number, nextLightness: number) => {
        setTypedHex(undefined);
        onChange(nextHue, nextSaturation, nextLightness);
    };

    const hueSlider = useFurnitureSlider({ container: 'hue_container', value: hue, min: MIN_VALUE, max: MAX_VALUE, reportOnEveryEvent: true, onChange: value => fromSlider(value, saturation, lightness) });
    const saturationSlider = useFurnitureSlider({ container: 'saturation_container', value: saturation, min: MIN_VALUE, max: MAX_VALUE, reportOnEveryEvent: true, onChange: value => fromSlider(hue, value, lightness) });
    const lightnessSlider = useFurnitureSlider({ container: 'lightness_container', value: lightness, min: MIN_VALUE, max: MAX_VALUE, reportOnEveryEvent: true, onChange: value => fromSlider(hue, saturation, value) });
    const color = ColorConverter.hslToRGB(((hue & 0xFF) << 16) + ((saturation & 0xFF) << 8) + (lightness & 0xFF));
    const hexInvalid = (typedHex !== undefined) && (parseHexColorText(typedHex) === undefined);

    const fromHex = (text: string) => {
        setTypedHex(text);

        const typed = parseHexColorText(text);

        if (typed === undefined) return;

        const hsl = ColorConverter.rgbToHSL(typed);

        onChange((hsl >> 16) & 0xFF, (hsl >> 8) & 0xFF, hsl & 0xFF);
    };
    const sliders = [ hueSlider, saturationSlider, lightnessSlider ];

    return (
        <TemplateWindow
            id="habbo-room-ui-com/background_color_ui_xml"
            frame={{ id: 'backgroundcolor_ui', centered: true, rememberPosition: false, onClose }}
            bindings={{
                ...hueSlider.bindings,
                ...saturationSlider.bindings,
                ...lightnessSlider.bindings,
                color_preview_bitmap: {
                    children: (
                        <Region
                            backgroundColor={previewColor}
                            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                        />
                    ),
                },
                hex_color_label: { caption: t('widget.color.hex', 'Hex color') },
                hex_color: { caption: typedHex ?? formatHexColorText(color), maxChars: HEX_COLOR_TEXT_MAX_CHARS, onChange: fromHex },
                apply_button: { disabled: hexInvalid, onPointerTap: onApply },
                on_off_button: { onPointerTap: onToggle },
            }}
            arrange={(windows) => {
                for (const slider of sliders) slider.arrange(windows);
            }}
        />
    );
};
