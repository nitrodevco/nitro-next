/**
 * The size of the style's `asset_button` once its bitmap is set (`AssetButtonPreset`): the bitmap
 * plus what the template puts around the 15px slot, so a 26x13 movement arrow makes a 36x23 illumina
 * button. Until the bitmap has loaded, the template's own size.
 *
 * The button row needs it too, to size the splitter after a button.
 */
import { LayoutImage, useTextureFromUrl } from '#base/theme';
import { resolveWiredAssetName, WiredStyle } from '#base/wired';

export const wiredAssetButtonSource = (style: WiredStyle, asset: string): string => LayoutImage(`habbo-window-manager-com/${resolveWiredAssetName(style, asset)}.png`);

export const useWiredAssetButtonSize = (style: WiredStyle, asset: string): { width: number; height: number } => {
    const template = style.templates.assetButton;
    const texture = useTextureFromUrl(wiredAssetButtonSource(style, asset));
    const extra = template.size - template.assetSize;

    if (!texture) return { width: template.size, height: template.size };

    return { width: texture.width + extra, height: texture.height + extra };
};
