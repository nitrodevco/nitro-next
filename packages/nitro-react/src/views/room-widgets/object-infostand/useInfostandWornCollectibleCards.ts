/**
 * Which worn collectible badge of the user infostand has its cards open - build 128's
 * `UnknownClass_16f02a`, which `InfoStandUserView` makes over its `info_border`:
 *
 * - `WME_OVER` on `nft_trigger` or `ltd_trigger` opens that badge's cards (`open`), unless they are
 *   open already; over the other badge they move to it, no longer pinned (`open` closes first).
 * - `WME_OUT` on a badge or the cards closes them 180 ms later (`unk_4bdb63`), unless a click pinned
 *   them; `WME_OVER` on the cards keeps them (`unk_625356`).
 * - `WME_CLICK` on a badge pins its cards, opening them if they are not; on the badge whose cards are
 *   pinned it closes them.
 * - Every update of the user shown closes them (`update`, from `updateBadges2`): another user, and
 *   each `UserChangeMessage` (`updateUserData`), whose collectibles the room store replaces.
 *
 * Esc and a press outside the cards and their badge close them too, from the cards' view
 * (`InfostandWornCollectibleCardsView`), which listens only while they are open, as Flash does.
 *
 * Every decision reads the state as it is then (`setState`'s updater), not as the last render saw
 * it: a badge's next event can come before React has rendered the one before. So the timer is
 * started on every `WME_OUT` and asks whether the cards are pinned when it fires, where Flash asks
 * before starting it. That is the same: only a click on a badge pins them, and the `WME_OVER` that
 * put the pointer there stopped the timer.
 */
import { IAvatarCollectibles } from '@nitrodevco/nitro-api';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getGlobalRect, GlobalRect } from '#base/theme';
import { WornCollectibleTrigger } from '#base/utils';

/** `unk_4bdb63`: `setTimeout(close, 180)`. */
const HIDE_DELAY_MS = 180;

/** The cards as `open` left them. */
export interface InfostandWornCollectibleCardsOpen {
    /** `unk_a9c142`: the badge they are open for. */
    trigger: WornCollectibleTrigger;
    /** `unk_7979de`: a click pinned them, so the pointer leaving does not close them. */
    pinned: boolean;
    /** The badge's `getGlobalRectangle`: the cards centre on it, and a press on it does not close them. */
    anchor: GlobalRect;
    /** `_border.getGlobalRectangle`: the infostand they open beside. */
    border: GlobalRect;
}

interface CardsState {
    /** The update the state belongs to: a new one closes the cards. */
    objectId: number;
    collectibles: IAvatarCollectibles | null | undefined;
    open: InfostandWornCollectibleCardsOpen | null;
}

/** A node's global rect on whole pixels, as Flash's `getGlobalRectangle` is. */
const wholeGlobalRect = (node: PixiContainer): GlobalRect => {
    const rect = getGlobalRect(node);

    return { x: Math.trunc(rect.x), y: Math.trunc(rect.y), width: Math.trunc(rect.width), height: Math.trunc(rect.height) };
};

const closed = (state: CardsState): CardsState => (state.open ? { ...state, open: null } : state);

export const useInfostandWornCollectibleCards = (objectId: number, collectibles: IAvatarCollectibles | null | undefined) => {
    /** A box filling `info_border`, for `_border.getGlobalRectangle`. */
    const borderRef = useRef<PixiContainer | null>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [ state, setState ] = useState<CardsState>({ objectId, collectibles, open: null });

    // `update` closes the cards first.
    if ((state.objectId !== objectId) || (state.collectibles !== collectibles)) setState({ objectId, collectibles, open: null });

    /** `unk_625356`. */
    const clearTimer = useCallback(() => {
        if (hideTimer.current !== undefined) clearTimeout(hideTimer.current);

        hideTimer.current = undefined;
    }, []);

    /** `close`. */
    const close = useCallback(() => {
        clearTimer();
        setState(closed);
    }, [ clearTimer ]);

    /** `unk_4bdb63`: `WME_OUT` on a badge or the cards. */
    const hideDelayed = useCallback(() => {
        clearTimer();

        hideTimer.current = setTimeout(() => {
            hideTimer.current = undefined;
            setState(current => (current.open?.pinned ? current : closed(current)));
        }, HIDE_DELAY_MS);
    }, [ clearTimer ]);

    /** What `open` measures: the badge's rect and the border's, or nothing while either is not drawn. */
    const measure = (event: FederatedPointerEvent): { anchor: GlobalRect; border: GlobalRect } | undefined => {
        const border = borderRef.current;

        if (!(event.currentTarget instanceof PixiContainer) || !border) return undefined;

        return { anchor: wholeGlobalRect(event.currentTarget), border: wholeGlobalRect(border) };
    };

    /** `WME_OVER` on a badge: `open`. */
    const over = (trigger: WornCollectibleTrigger, event: FederatedPointerEvent) => {
        clearTimer();

        const rects = measure(event);

        if (!rects) return;

        setState(current => ((current.open?.trigger === trigger) ? current : { ...current, open: { trigger, pinned: false, ...rects } }));
    };

    /** `WME_CLICK` on a badge: `close` on the pinned badge, else `open` and pinned. */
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
        /** `WME_OUT` on a badge or the cards. */
        leaveCards: hideDelayed,
        /** `WME_OVER` on the cards. */
        keepCards: clearTimer,
        closeCards: close,
    };
};
