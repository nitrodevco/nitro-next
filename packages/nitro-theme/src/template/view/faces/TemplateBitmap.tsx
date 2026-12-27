import { useTextureFromUrl } from '../../../hooks/usePixiTexture';
import { ImageProps, ThemeImage } from '../../../ThemeImage';

const isUrl = (src: string) => /^(https?:)?\/\//.test(src);

/**
 * The bitmap shows its previous asset (the layout's own) until a new one arrives, and keeps it if
 * none does, as `StaticBitmapWrapperController.assetUri` does (a room with no camera thumbnail).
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
