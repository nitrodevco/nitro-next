/**
 * One tab of the expanded variable picker (`TabButtonView`): an icon on a tinted `button_border`
 * with a 2px `button_shadow` line under it, both following the active / hovered state.
 *
 * `button_border` is a skinned border (style 3) whose colour tints art rounded at all four corners.
 * A flat rectangle would square off the first and last tab over the rounded top corners of the
 * popup's border. `button_shadow` is a flat fill in Flash too.
 */
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { Border, LayoutImage, Region, ThemeImage } from '#base/theme';
import { WiredVariablePickerTab } from '#base/wired';

/** The fill and shadow colour of each state. */
const SELECTED_COLORS = { fill: '#e0e0e0', shadow: '#aaaaaa', blend: 0.6 };
const HOVER_COLORS = { fill: '#efefef', shadow: '#cccccc', blend: 0.5 };
const NONE_COLORS = { fill: '#fafafa', shadow: '#dddddd', blend: 0.4 };

export interface WiredVariablePickerTabButtonProps {
    tab: WiredVariablePickerTab;
    width: number;
    active: boolean;
    onPress: () => void;
}

export const WiredVariablePickerTabButton = ({ tab, width, active, onPress }: WiredVariablePickerTabButtonProps) => {
    const t = useTranslation();
    const [ hovered, setHovered ] = useState(false);
    const colors = active ? SELECTED_COLORS : (hovered ? HOVER_COLORS : NONE_COLORS);

    return (
        <Region
            tooltip={t(tab.tooltipKey, tab.tooltipKey)}
            cursor="pointer"
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerTap={onPress}
            layout={{ width, height: 20, flexShrink: 0 }}
        >
            <Border
                variant="3"
                tintColor={colors.fill}
                layout={{ position: 'absolute', left: 0, top: 0, width, height: 20 }}
            >
                {/* Unstretched at the centre of the button less its 2px shadow. */}
                <ThemeImage
                    src={LayoutImage(`habbo-window-manager-com/${tab.asset}.png`)}
                    alpha={colors.blend}
                    bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                    layout={{ position: 'absolute', left: 0, top: 0, width, height: 18 }}
                />
            </Border>
            <Region
                backgroundColor={colors.shadow}
                layout={{ position: 'absolute', left: 0, top: 18, width, height: 2 }}
            />
        </Region>
    );
};
