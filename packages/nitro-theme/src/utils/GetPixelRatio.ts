/** The device pixel ratio, or 1 where the browser gives none. */
export const GetDeviceRatio = () => ((Number.isFinite(window.devicePixelRatio) && (window.devicePixelRatio > 0)) ? window.devicePixelRatio : 1);

/**
 * The renderer's resolution: the device pixel ratio cut to a whole number, at least 1. The canvas
 * covers the screen's own pixels (`PixiApplicationRoot`), so pixel art lands on them one to one and
 * is never resampled, though smaller than CSS pixels at 125% to 175% scaling. Stretching a
 * resolution 1 canvas (as Habbo's JavaScript client does) blurred every edge; a fractional
 * resolution doubles every fourth row and column at 1.25.
 */
export const GetPixelRatio = () => Math.max(1, Math.floor(GetDeviceRatio()));

/**
 * Whole pixels where the backing store matches the screen's pixels (the client's canvas, or any
 * whole ratio), smooth otherwise.
 */
export const GetCanvasImageRendering = (fitsScreenPixels: boolean) => ((fitsScreenPixels || Number.isInteger(GetDeviceRatio())) ? 'pixelated' : 'auto');

let stagePixelScale = 1;

/**
 * Stage pixels per CSS pixel: 1.25 at 125% scaling and 1 at whole ratios for the client's canvas, 1
 * for a canvas sized in CSS pixels (Nitro Studio's). Kept up to date by `PixiApplicationRoot`.
 */
export const GetStagePixelScale = () => stagePixelScale;

export const SetStagePixelScale = (scale: number) => {
    stagePixelScale = (Number.isFinite(scale) && (scale > 0)) ? scale : 1;
};

/**
 * For DOM lengths (`clientX` / `clientY` including Pixi's `client`, deltas, `innerWidth` /
 * `innerHeight`), which are not stage units.
 */
export const ClientToStage = (value: number) => value * stagePixelScale;

/** A DOM pointer position as a point on the stage of `canvas`. */
export const ClientPointToStage = (canvas: HTMLCanvasElement, clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();

    return { x: ClientToStage(clientX - rect.left), y: ClientToStage(clientY - rect.top) };
};

let desktopSize: { width: number; height: number } | undefined;

/** The stage's size when it covers the window (`PixiApplicationRoot`); undefined for any other canvas. */
export const SetDesktopSize = (size: { width: number; height: number } | undefined) => {
    desktopSize = size;
};

/** In stage pixels, Flash's `desktop` size, for clamping and centring windows. */
export const GetDesktopSize = () => (desktopSize
    ? { width: desktopSize.width, height: desktopSize.height }
    : { width: Math.floor(ClientToStage(window.innerWidth)), height: Math.floor(ClientToStage(window.innerHeight)) });
