/** The rects the cinematic camera measures room objects and places its speeches with. */
import type { IRoomObjectVisualization } from '@nitrodevco/nitro-api';

export interface CinematicRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const isEmptyRect = (rect: CinematicRect): boolean => (rect.width <= 0) || (rect.height <= 0);

export const intersectionArea = (a: CinematicRect, b: CinematicRect): number => {
    const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
    const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);

    return ((width > 0) && (height > 0)) ? (width * height) : 0;
};

export const rectsIntersect = (a: CinematicRect, b: CinematicRect): boolean => intersectionArea(a, b) > 0;

/** `AvatarVisualization`'s own bounds of the figure, which no other object has. */
interface FigureVisualization {
    figureBounds: CinematicRect;
    figureBoundsWithEffect: CinematicRect;
}

const isFigure = (visualization: object): visualization is FigureVisualization => 'figureBounds' in visualization;

/**
 * An object's bounds around its screen location: an avatar's figure without its bubbles and shadow
 * (`figureBounds`; moved with its effect, `unk_678ea6`), anything else's whole bounding rectangle.
 */
export const cinematicFigureBounds = (visualization: IRoomObjectVisualization, withEffect: boolean = false): CinematicRect => {
    if (isFigure(visualization)) return withEffect ? visualization.figureBoundsWithEffect : visualization.figureBounds;

    return visualization.getBoundingRectangle();
};
