/**
 * A themed component's state (default, hovering, pressed or disabled), the pointer handlers that
 * track it, and `resolveByState` to pick a per-state value.
 */
import { useMemo, useState } from 'react';

import { compose, hasAnyPointerHandler, hasClickHandler, PointerHandlerProps } from '../utils/interaction';

export type InteractionState = 'default' | 'hovering' | 'pressed' | 'disabled';

export interface InteractionHandlers extends PointerHandlerProps {
    eventMode?: 'static' | 'none';
    /**
     * `'pointer'` only when the component's caller gave a click handler. A component with its own
     * cursor (`grab`, the scaler's arrows) spreads these handlers first and sets `cursor` after.
     */
    cursor?: string;
}

export interface InteractionStates<T> {
    default: T;
    hovering?: T;
    pressed?: T;
    disabled?: T;
    selected?: T;
}

export interface UseInteractionStateOptions extends PointerHandlerProps {
    disabled?: boolean;
    stopsPropagation?: boolean;
    /** Track hover/press even with no handler of any kind (a `dynamicStyle` host draws from the state alone). */
    interactive?: boolean;
}

/**
 * Turns a themed component's state into the pointer handlers and `eventMode` for its `<Box>`,
 * composed with the caller's own so both fire.
 *
 * Spread the whole result onto a `<Box>` or `ThemeImage`; callers never pass `eventMode` themselves,
 * as it is `'static'` while interactive and `'none'` while disabled (see `utils/interaction.ts`).
 * With no caller handler and not `disabled` it returns `{}`, so the component stays `passive` like a
 * plain `<Box>`.
 */
export const useInteractionState = ({
    disabled,
    stopsPropagation = false,
    interactive = false,
    onPointerOver,
    onPointerOut,
    onPointerDown,
    onPointerUp,
    onPointerUpOutside,
    onPointerTap,
}: UseInteractionStateOptions = {}): { state: InteractionState; handlers: InteractionHandlers } => {
    const [ state, setState ] = useState<InteractionState>('default');
    const isInteractive = interactive || hasAnyPointerHandler({ onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap });

    const handlers = useMemo<InteractionHandlers>(() => {
        if (disabled) return { eventMode: 'none' };

        if (!isInteractive) return {};

        return {
            eventMode: 'static',
            // Only the caller's own tap handler decides this: the hover and press tracking added
            // here says nothing about whether clicking does anything.
            cursor: hasClickHandler({ onPointerTap }) ? 'pointer' : 'default',
            onPointerOver: compose(() => setState('hovering'), onPointerOver),
            onPointerOut: compose(() => setState('default'), onPointerOut),
            onPointerDown: stopsPropagation ? compose(compose(() => setState('pressed'), onPointerDown), e => e.stopPropagation()) : compose(() => setState('pressed'), onPointerDown),
            onPointerUp: compose(() => setState('hovering'), onPointerUp),
            onPointerUpOutside: compose(() => setState('default'), onPointerUpOutside),
            onPointerTap,
        };
    }, [ disabled, stopsPropagation, isInteractive, onPointerOver, onPointerOut, onPointerDown, onPointerUp, onPointerUpOutside, onPointerTap ]);

    return { state: disabled ? 'disabled' : state, handlers };
};

/**
 * The art for a state, as `SkinContainer.getTheActualState` picks it: the highest of disabled,
 * pressed, selected, hovering and default that the state is in and the skin defines. A held button
 * is also hovered, so without pressed art it draws its hover or selected art.
 *
 * Where a skin's `pressed` is another state's art, the variant names it for `pressed` rather than
 * this guessing.
 */
export const resolveByState = <T>(states: InteractionStates<T>, state: InteractionState, selected?: boolean): T => {
    if (state === 'disabled' && states.disabled !== undefined) return states.disabled;
    if (state === 'pressed' && states.pressed !== undefined) return states.pressed;
    if (selected && states.selected !== undefined) return states.selected;
    if ((state === 'hovering' || state === 'pressed') && states.hovering !== undefined) return states.hovering;

    return states.default;
};
