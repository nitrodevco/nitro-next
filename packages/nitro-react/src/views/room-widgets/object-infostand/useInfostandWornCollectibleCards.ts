/**
 * Which worn collectible badge of the user infostand has its cards open.
 *
 * - Over a badge opens its cards, unpinned; over the other badge moves them there.
 * - Leaving a badge or the cards closes them a moment later, unless pinned; over the cards keeps
 *   them.
 * - A click pins a badge's cards, or closes them if they are already pinned.
 * - Every update of the user shown closes them.
 *
 * Esc and a press outside close them from `InfostandWornCollectibleCardsView`, which listens only
 * while they are open.
 *
 * Decisions read the current state (`setState`'s updater), since a badge's next event can come
 * before React has rendered the last. So the timer starts on every leave and checks the pin when it
 * fires, where Flash checks before starting it. This is the same, as only a click on a badge pins
 * the cards and the hover before it stopped the timer.
 */
import { IAvatarCollectibles } from '@nitrodevco/nitro-api';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getGlobalRect, GlobalRect } from '#base/theme';
import { WornCollectibleTrigger } from '#base/utils';

const HIDE_DELAY_MS = 180;

export interface InfostandWornCollectibleCardsOpen {
    /** The badge they are open for. */
    trigger: WornCollectibleTrigger;
    /** A click pinned them, so the pointer leaving does not close them. */
    pinned: boolean;
    /** The badge's `getGlobalRectangle`: the cards centre on it, and a press on it does not close them. */
    anchor: GlobalRect;
    /** The infostand they open beside. */
    border: GlobalRect;
}

interface CardsState {
    /** The update the state belongs to: a new one closes the cards. */
    objectId: number;
    collectibles: IAvatarCollectibles | null | undefined;
    open: InfostandWornCollectibleCardsOpen | null;
}

/** A node's global rect on whole pixels, as in Flash. */
const wholeGlobalRect = (node: PixiContainer): GlobalRect => {
    const rect = getGlobalRect(node);

    return { x: Math.trunc(rect.x), y: Math.trunc(rect.y), width: Math.trunc(rect.width), height: Math.trunc(rect.height) };
};

const closed = (state: CardsState): CardsState => (state.open ? { ...state, open: null } : state);

export const useInfostandWornCollectibleCards = (objectId: number, collectibles: IAvatarCollectibles | null | undefined) => {
    /** A box filling `info_border`, to measure its global rect. */
    const borderRef = useRef<PixiContainer | null>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [ state, setState ] = useState<CardsState>({ objectId, collectibles, open: null });

    // A new user or new collectibles close the cards.
    if ((state.objectId !== objectId) || (state.collectibles !== collectibles)) setState({ objectId, collectibles, open: null });

    const clearTimer = useCallback(() => {
        if (hideTimer.current !== undefined) clearTimeout(hideTimer.current);

        hideTimer.current = undefined;
    }, []);

    const close = useCallback(() => {
        clearTimer();
        setState(closed);
    }, [ clearTimer ]);

    const hideDelayed = useCallback(() => {
        clearTimer();

        hideTimer.current = setTimeout(() => {
            hideTimer.current = undefined;
            setState(current => (current.open?.pinned ? current : closed(current)));
        }, HIDE_DELAY_MS);
    }, [ clearTimer ]);

    /** The badge's rect and the border's, or nothing while either is not drawn. */
    const measure = (event: FederatedPointerEvent): { anchor: GlobalRect; border: GlobalRect } | undefined => {
        const border = borderRef.current;

        if (!(event.currentTarget instanceof PixiContainer) || !border) return undefined;

        return { anchor: wholeGlobalRect(event.currentTarget), border: wholeGlobalRect(border) };
    };

    const over = (trigger: WornCollectibleTrigger, event: FederatedPointerEvent) => {
        clearTimer();

        const rects = measure(event);

        if (!rects) return;

        setState(current => ((current.open?.trigger === trigger) ? current : { ...current, open: { trigger, pinned: false, ...rects } }));
    };

    const tap = (trigger: WornCollectibleTrigger, event: FederatedPointerEvent) => {
        clearTimer();

        const rects = measure(event);

        setState((current) => {
            if (current.open?.trigger === trigger) return { ...current, open: current.open.pinned ? null : { ...current.open, pinned: true } };

            return rects ? { ...current, open: { trigger, pinned: true, ...rects } } : closed(current);
        });
    };

    useEffect(() => clearTimer, [ clearTimer ]);

    return {
        borderRef,
        /** The cards to show; `null` while they are closed. */
        openCards: ((state.objectId === objectId) && (state.collectibles === collectibles)) ? state.open : null,
        overBadge: over,
        tapBadge: tap,
        leaveCards: hideDelayed,
        keepCards: clearTimer,
        closeCards: close,
    };
};
