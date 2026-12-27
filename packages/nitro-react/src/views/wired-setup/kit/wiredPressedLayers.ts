/**
 * The pressed face of the container button skins the wired styles use, for buttons that stay down
 * while they are the selection. The theme's `selected` prop only switches art for skins with a
 * separate selected sheet, which none of these have, so the kit lays the skin's own `pressed` layer
 * over the button instead.
 */
import { BackgroundLayerConfig, themeVariantOf, ThemeWithStatesVariant } from '#base/theme';

export const wiredPressedLayer = (variant: string): BackgroundLayerConfig | undefined => themeVariantOf<ThemeWithStatesVariant>('containerButton', variant)?.states?.pressed;
