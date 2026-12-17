/**
 * One of the nine sample buttons of `UnknownAbstractSectionPreset_9ff764.refreshButtons` (build 140):
 * a tile of the trax editor, 21x21 - the pack's colour in its rounded square, the module's shading
 * over it and the sample's own sign, out of the strip of nine.
 */
import { useTranslation } from '#base/context/system';
import { ColorLayer, LayoutImage, Region, ThemeImage } from '#base/theme';
import { toCssHexColor } from '#base/utils';
import { traxSampleColor } from '#base/wired';

const BUTTON_SIZE = 21;
const SIGN_SIZE = 19;
const SIGN_OFFSET = 1;

/** The three rectangles that make the rounded square. */
const COLOR_RECTS = [
    { left: 4, top: 0, width: 13, height: 21 },
    { left: 0, top: 4, width: 21, height: 13 },
    { left: 2, top: 2, width: 17, height: 17 },
];

export interface WiredTraxSampleButtonProps {
    /** The pack's place in the list, for its colour. */
    packIndex: number;
    /** 1 to 9. */
    position: number;
    selected: boolean;
    onPress: () => void;
}

export const WiredTraxSampleButton = ({ packIndex, position, selected, onPress }: WiredTraxSampleButtonProps) => {
    const t = useTranslation();
    const color = toCssHexColor(traxSampleColor(packIndex, selected));

    return (
        <Region
            tooltip={t('wiredfurni.params.trax_sound.preview', '', { index: String(position) })}
            cursor="pointer"
            onPointerTap={onPress}
            layout={{ position: 'relative', width: BUTTON_SIZE, height: BUTTON_SIZE, flexShrink: 0 }}
        >
            {COLOR_RECTS.map(rect => (
                <ColorLayer
                    key={rect.left}
                    color={color}
                    layout={{ position: 'absolute', ...rect }}
                />
            ))}
            <ThemeImage
                src={LayoutImage('habbo-window-manager-com/traxeditor_module.png')}
                layout={{ position: 'absolute', left: 0, top: 0, width: BUTTON_SIZE, height: BUTTON_SIZE }}
            />
            <ThemeImage
                src={LayoutImage('habbo-window-manager-com/traxeditor_module_icons.png')}
                frame={{ x: (position - 1) * SIGN_SIZE, y: 0, width: SIGN_SIZE, height: SIGN_SIZE }}
                layout={{ position: 'absolute', left: SIGN_OFFSET, top: SIGN_OFFSET, width: SIGN_SIZE, height: SIGN_SIZE }}
            />
        </Region>
    );
};
