/**
 * How the theme's components take the pointer: shared handler props, when a container becomes a hit
 * target and its cursor.
 */
import { Container, EventMode, FederatedPointerEvent } from 'pixi.js';

/** Every pointer callback gets Pixi's event; a zero-argument callback is still assignable. */
export type PointerHandler = (event: FederatedPointerEvent) => void;

export interface PointerHandlerProps {
    stopsPropagation?: boolean;
    onPointerOver?: PointerHandler;
    onPointerOut?: PointerHandler;
    onPointerDown?: PointerHandler;
    onPointerUp?: PointerHandler;
    onPointerUpOutside?: PointerHandler;
    onPointerTap?: PointerHandler;
}

/**
 * Only presence is tested, never a call, so the parameter is `never` to accept any one-argument
 * function, including Pixi's JSX prop types (which allow `null`).
 */
type PointerHandlerLike = ((event: never) => void) | null | undefined;

interface PointerHandlerDetection {
    onPointerOver?: PointerHandlerLike;
    onPointerOut?: PointerHandlerLike;
    onPointerDown?: PointerHandlerLike;
    onPointerUp?: PointerHandlerLike;
    onPointerUpOutside?: PointerHandlerLike;
    onPointerTap?: PointerHandlerLike;
}

export const hasAnyPointerHandler = (handlers: PointerHandlerDetection): boolean => !!(
    handlers.onPointerOver || handlers.onPointerOut || handlers.onPointerDown
    || handlers.onPointerUp || handlers.onPointerUpOutside || handlers.onPointerTap
);

/**
 * Combines a component's own handler (activate-on-click, hover tracking) with the caller's, so
 * neither replaces the other.
 */
export const compose = (a: PointerHandler | undefined, b: PointerHandler | undefined): PointerHandler | undefined => {
    if (!a) return b;
    if (!b) return a;

    return (event) => {
        a(event);
        b(event);
    };
};

/**
 * A container stays `passive` (children still interactive) unless it has a pointer handler of its
 * own, then `static`. An explicit `eventMode` wins.
 */
export const resolveEventMode = (explicit: EventMode | undefined, handlers: PointerHandlerDetection): EventMode | undefined =>
    explicit ?? (hasAnyPointerHandler(handlers) ? 'static' : undefined);

/**
 * Only `onPointerTap` counts as clicking doing something. Hovering only hosts a tooltip or
 * highlight, and a press alone drives things you hold (window drag, scrollbar thumb, scaler, scroll
 * arrow), which Flash showed no pointer for either; those set their own `cursor`.
 */
export const hasClickHandler = (handlers: PointerHandlerDetection): boolean => !!handlers.onPointerTap;

/** The event modes Pixi's `EventBoundary` tests against. */
export const isHitTarget = (eventMode: EventMode | undefined): boolean => eventMode === 'static' || eventMode === 'dynamic';

/**
 * The default cursor. The pointer follows the attached handlers, never the `eventMode`, as an
 * element is often `static` only for hovers or a wheel. A non-actionable target says `default`, as
 * Pixi reads the hit target's own cursor.
 */
export const cursorForHandlers = (eventMode: EventMode | undefined, handlers: PointerHandlerDetection): string | undefined => {
    if (hasClickHandler(handlers)) return 'pointer';

    return isHitTarget(eventMode) ? 'default' : undefined;
};

/**
 * A hit area following the laid-out box, as a plain container is otherwise hit only where a child
 * is. `contains` reads the computed size on each test, so resizes need no sync. A container with its
 * own `hitArea` keeps it.
 */
export const attachBoxHitArea = (node: Container): void => {
    if (node.hitArea) return;

    node.hitArea = {
        contains: (x: number, y: number) => {
            const computed = node.layout?.computedLayout;

            return (x >= 0) && (x <= (computed?.width ?? node.width)) && (y >= 0) && (y <= (computed?.height ?? node.height));
        },
    };
};
