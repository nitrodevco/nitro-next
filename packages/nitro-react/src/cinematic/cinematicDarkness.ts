/**
 * The cinematic camera's darkness: black over the room but for a light around an object. The light
 * is a circle, or an ellipse on the floor, which may light the object itself as well, or everything
 * that stands in reach. `CinematicRoomLayers` draws it.
 */
import { CinematicTween } from './cinematicTween';

export const CINEMATIC_DARKNESS_ON = 0;

/** The light's shapes: a circle, a flat ellipse, and the ellipse with the object lit whole, or with everything within the radius. */
export const CINEMATIC_LIGHT_CIRCLE = 0;
export const CINEMATIC_LIGHT_ELLIPSE = 1;
export const CINEMATIC_LIGHT_OBJECT = 2;
export const CINEMATIC_LIGHT_OBJECTS_IN_RADIUS = 3;

/** Where the light starts to fall off, of 255, for the packet's softness: a hard edge, a soft one, else all of it. */
const INNER_RATIOS: Record<number, number> = { 0: 224, 1: 64 };

/** The packet's `speed` for a slow change, and the time each of the two speeds takes, in ms. */
const SLOW_TRANSITION = 1;
const SLOW_TRANSITION_TIME = 1000;
const TRANSITION_TIME = 200;

export interface CinematicDarkness {
    opacity: number;
    shape: number;
    /** In tile pixels: the geometry's and the canvas's scale are not in it. */
    radius: number;
    verticalScale: number;
    innerRatio: number;
    targetId: number;
    targetCategory: number;
    /** How far the light still is from the object it moves to, in unscaled room pixels. */
    centerOffsetX: number;
    centerOffsetY: number;
    transition: CinematicTween<CinematicDarkness>;
}

export const createCinematicDarkness = (): CinematicDarkness => {
    const darkness = { opacity: 0, shape: CINEMATIC_LIGHT_CIRCLE, radius: 0, verticalScale: 0, innerRatio: 0, targetId: -1, targetCategory: 0, centerOffsetX: 0, centerOffsetY: 0 } as CinematicDarkness;

    darkness.transition = new CinematicTween(darkness, TRANSITION_TIME);

    return darkness;
};

/** Room objects are lit as well, in their own shape. */
export const isObjectShapedLight = (darkness: CinematicDarkness): boolean => (darkness.shape === CINEMATIC_LIGHT_OBJECT) || (darkness.shape === CINEMATIC_LIGHT_OBJECTS_IN_RADIUS);

/** Fades the darkness to an opacity, its light moving onto its object meanwhile. */
export const fadeCinematicDarkness = (darkness: CinematicDarkness, opacity: number, time: number = TRANSITION_TIME): void => {
    darkness.transition = new CinematicTween(darkness, time).animate('opacity', opacity).animate('centerOffsetX', 0).animate('centerOffsetY', 0);
};

export interface CinematicDarknessSettings {
    opacity: number;
    radius: number;
    shape: number;
    softness: number;
    speed: number;
    targetCategory: number;
    targetId: number;
}

export const cinematicDarknessTime = (speed: number): number => ((speed === SLOW_TRANSITION) ? SLOW_TRANSITION_TIME : TRANSITION_TIME);

/**
 * Switches the darkness on. `centerOf` is where the light's centre is on screen for the darkness as
 * it stands, and `unit` a room pixel's size there: a light already showing glides from the object it
 * was on to its new one.
 */
export const setCinematicDarkness = (darkness: CinematicDarkness, settings: CinematicDarknessSettings, centerOf: () => { x: number; y: number } | undefined, unit: number): void => {
    fadeCinematicDarkness(darkness, settings.opacity, cinematicDarknessTime(settings.speed));

    const previous = (darkness.opacity > 0) ? centerOf() : undefined;

    darkness.targetCategory = settings.targetCategory;
    darkness.targetId = settings.targetId;
    darkness.shape = settings.shape;
    darkness.centerOffsetX = 0;
    darkness.centerOffsetY = 0;

    const verticalScale = ((darkness.shape === CINEMATIC_LIGHT_ELLIPSE) || isObjectShapedLight(darkness)) ? 0.5 : 1;
    const innerRatio = INNER_RATIOS[settings.softness] ?? 0;

    // Nothing to see change: the first light opens as it is set.
    if (darkness.opacity === 0) {
        darkness.radius = settings.radius;
        darkness.verticalScale = verticalScale;
        darkness.innerRatio = innerRatio;
    }

    const center = centerOf();

    if (previous && center) {
        darkness.centerOffsetX = (previous.x - center.x) / unit;
        darkness.centerOffsetY = (previous.y - center.y) / unit;
    }

    darkness.transition.animate('radius', settings.radius).animate('verticalScale', verticalScale).animate('innerRatio', innerRatio);
};

/** The light's falloff, a smootherstep. */
export const cinematicFalloff = (progress: number): number => Math.pow(progress, 3) * ((progress * ((progress * 6) - 15)) + 10);

/** How much light falls `distance` radii from the centre, 1 for all of it. */
export const cinematicLightAt = (darkness: CinematicDarkness, distance: number): number => {
    const inner = Math.round(darkness.innerRatio);

    if (inner >= 254) return (distance < 1) ? 1 : 0;

    return 1 - cinematicFalloff(Math.max(0, Math.min(1, ((distance * 255) - inner) / (255 - inner))));
};
