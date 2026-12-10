import { useTextureFromUrl } from '../../../hooks/usePixiTexture';
import { ImageProps, ThemeImage } from '../../../ThemeImage';

const isUrl = (src: string) => /^(https?:)?\/\//.test(src);

/**
 * `StaticBitmapWrapperController.assetUri`: a new asset is asked for, and the bitmap shows what it
 * had until it arrives - for good when it never does (a room with no camera thumbnail keeps the
 * layout's `newnavigator_default_room`). What it had is the layout's own asset.
 */
export const TemplateBitmap = ({ src, previous, ...image }: ImageProps & { src: string; previous: string | undefined }) => {
    const texture = useTextureFromUrl(isUrl(src) ? src : undefined);
    const shown = (!isUrl(src) || texture) ? src : previous;

    return shown
        ? (
                <ThemeImage
                    src={shown}
                    eventMode="none"
                    {...image}
                />
            )
        : null;
};
