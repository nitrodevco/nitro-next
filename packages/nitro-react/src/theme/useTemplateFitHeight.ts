import { Template, useViewportSize } from '@nitrodevco/nitro-theme';

/**
 * The height of a window that fits itself to the desktop: its layout's, or the desktop's with
 * `margin` above and below where that is less, but never under `minHeight`. `undefined` until the
 * template is loaded. Its frame usually goes with `keepFullHeightVisible`.
 */
export const useTemplateFitHeight = (template: Template | undefined, minHeight: number, margin = 0): number | undefined => {
    const desktop = useViewportSize();

    return template && Math.min(template.height, Math.max(minHeight, desktop.height - (2 * margin)));
};
