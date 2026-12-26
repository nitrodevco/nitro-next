/**
 * What the room dimmer's window offers (`DimmerFurniWidget`), for Nitro Studio's mood light too.
 * `drift/constants.py` holds the colours to Flash's.
 */
export class RoomDimmerSettings {
    /** `AVAILABLE_COLORS`, the seven moods. */
    public static readonly COLORS: readonly number[] = [ 0x74F5F5, 0x0053F7, 0xE759DE, 0xEA4532, 0xF2F851, 0x82F349, 0x000000 ];

    /** `minLights`, the same for both effects, and `DimmerViewAlphaSlider`'s own max. */
    public static readonly MIN_BRIGHTNESS = 76;
    public static readonly MAX_BRIGHTNESS = 255;
}
