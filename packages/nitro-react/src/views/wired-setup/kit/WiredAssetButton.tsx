/**
 * The style's `asset_button` around one bitmap (`AssetButtonPreset`), sized to the bitmap plus the
 * template's margins.
 *
 * A selected button keeps its hovered face in the volter styles and stays pressed in the others.
 * Unlike the mini button, a press on a selected one still calls back. Where the template has a
 * style, that style owns the disabled look; the kit's half-blend applies only to a template without
 * one.
 */
import { BackgroundLayer, Box, ContainerButton, ThemeImage } from '#base/theme';

import { useWiredAssetButtonSize, wiredAssetButtonSource } from './useWiredAssetButtonSize';
import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { wiredPressedLayer } from './wiredPressedLayers';
import { useWiredStyle } from './WiredStyleContext';

export interface WiredAssetButtonProps {
    /** The asset's short name (`move_0`, `rotate_cw`, `add`, ...), resolved per style by `resolveWiredAssetName`. */
    asset: string;
    /** A literal or `${key}`. */
    tooltip?: string;
    selected?: boolean;
    onPress: () => void;
    disabled?: boolean;
}

/** The volters' selected face: the hover sheet's lighter fill. */
const VOLTER_SELECTED_TINT = '#cccccc';

export const WiredAssetButton = ({ asset, tooltip, selected = false, onPress, disabled = false }: WiredAssetButtonProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const template = style.templates.assetButton;
    const pressedLayer = (selected && !style.isVolter) ? wiredPressedLayer(template.variant) : undefined;
    const size = useWiredAssetButtonSize(style, asset);

    return (
        <Box
            alpha={template.dynamicStyle ? undefined : wiredDisabledAlpha(isDisabled)}
            layout={{ width: size.width, height: size.height, flexShrink: 0 }}
        >
            <ContainerButton
                variant={template.variant}
                tintColor={(selected && style.isVolter) ? VOLTER_SELECTED_TINT : undefined}
                dynamicStyle={template.dynamicStyle}
                disabled={isDisabled}
                tooltip={tooltip ? caption(tooltip) : undefined}
                onPointerTap={onPress}
                layout={{ position: 'relative', width: size.width, height: size.height }}
            >
                {pressedLayer && <BackgroundLayer layer={pressedLayer} />}
                <ThemeImage
                    src={wiredAssetButtonSource(style, asset)}
                    dynamicRole="icon"
                    eventMode="none"
                    layout={{ position: 'absolute', left: template.assetInset, top: template.assetInset }}
                />
            </ContainerButton>
        </Box>
    );
};
