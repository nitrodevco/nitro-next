/**
 * One of the client's bitmap assets at its own size, which is also its static width
 * (`StaticBitmapAssetWrapperPreset`).
 *
 * `asset` is the bitmap's `<component>/<name>` under `public/assets`, without the extension. For a
 * wired asset that is `wired/` plus what `resolveWiredAssetName(style, name)` returns.
 */
import { BoxLayout, LayoutImage, ThemeImage } from '#base/theme';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';

export interface WiredStaticBitmapProps {
    asset: string;
    layout?: BoxLayout;
}

export const WiredStaticBitmap = ({ asset, layout }: WiredStaticBitmapProps) => {
    const disabled = useWiredDisabled();

    return (
        <ThemeImage
            src={LayoutImage(`${asset}.png`)}
            bitmap={{ stretchedX: false, stretchedY: false, fitSizeToContents: true }}
            alpha={wiredDisabledAlpha(disabled)}
            layout={{ flexShrink: 0, ...layout }}
        />
    );
};
