/**
 * A bubble that follows a room object - Flash's `ContextInfoView`, placed by
 * `useRoomObjectBubblePlacement`, and kept inside the window where its layout binds it to the screen.
 *
 * The bubble is drawn fully transparent until its own layout has been measured: positioning a
 * bubble whose width and height are still zero would put it somewhere else for a frame, and
 * that is the flicker on first open. Transparent rather than invisible, because yoga does not
 * measure an invisible node at all.
 *
 * A menu holds still while the pointer is over it (`ContextInfoView.onMouseHoverEvent`), so its
 * buttons do not slide out from under the pointer as its object walks; its minimise toggle places it
 * by its object again (`RoomObjectBubbleContext`, `setMinimized`). Flash's friend request dialog,
 * drawn in one of these, also held while pressed (`FriendRequestDialog.targetRect`); here only hovering holds it.
 *
 * It takes no `zIndex`: a non-zero one makes its parent sort, which lifts the bubble over the
 * window layer that follows the room in the tree. Room UI stays under every window.
 */
import { ISimpleRoomObjectData, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { Container as PixiContainer } from 'pixi.js';
import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { RoomObjectBubbleContext, useRoomObjectBubblePlacement } from '#base/hooks';
import { Box } from '#base/theme';

const LOCATION_STACK_SIZE: number = 25;
const FADE_DELAY = 5000;
const FADE_LENGTH = 75;

type RoomObjectMenuBubbleProps = {
    objectData: ISimpleRoomObjectData;
    /** Humanoid units get the taller gap above the head; furniture and pets leave this out. */
    userType?: RoomObjectUserType;
    fades?: boolean;
    /** How long, in ms, a fading bubble stays before its fade starts - `ContextInfoView`'s delay timer. */
    fadeDelay?: number;
    /**
     * Whether the layout's window is bound to the screen (`bound_to_parent_rect`), as the menus'
     * are. The name bubble's (`avatar_info_widget`), the high score board's and the quiz thumbs'
     * are not: those leave the screen with their object.
     */
    keepOnScreen?: boolean;
    /**
     * Whether it holds still under the pointer, as the menus do (`onMouseHoverEvent`). The name
     * bubbles, the high score board and the quiz thumbs do not.
     */
    holdOnHover?: boolean;
    children?: ReactNode;
    onClose?: () => void;
    /** The bubble's window, for whoever needs it as well (a hint target). */
    targetRef?: (node: PixiContainer | null) => void;
};

const isAvatar = (userType: RoomObjectUserType | undefined) => (userType === RoomObjectUserType.User) || (userType === RoomObjectUserType.Bot) || (userType === RoomObjectUserType.RentableBot);

export const RoomObjectMenuBubble = (props: RoomObjectMenuBubbleProps) => {
    const { objectData, userType, fades = false, fadeDelay = FADE_DELAY, keepOnScreen = true, holdOnHover = true, children, onClose = undefined, targetRef = undefined } = props;
    const { objectId, category } = objectData;
    const isFading = useRef<boolean>(false);
    const fadeTime = useRef<number>(1);
    const bubbleRef = useRef<PixiContainer>(null);
    const attachBubble = useCallback((node: PixiContainer | null) => {
        bubbleRef.current = node;
        targetRef?.(node);
    }, [ targetRef ]);

    const updateFade = (time: number) => {
        if (!isFading.current || !bubbleRef?.current) return;

        fadeTime.current += time;

        const newOpacity = (1 - (fadeTime.current / FADE_LENGTH));

        if (newOpacity <= 0) {
            bubbleRef.current.alpha = 0;

            if (onClose) onClose();

            return;
        }

        bubbleRef.current.alpha = newOpacity;
    };

    /*
     * The smoothing is this bubble's own: several of them can be up at once - a furniture menu,
     * a scoreboard, a guild menu - and one sharing its stack with another would be dragged
     * about by whatever that one is following.
     */
    const { setHovered, forcePlacement, getBottomCentre } = useRoomObjectBubblePlacement(bubbleRef, {
        objectId,
        category,
        isAvatar: isAvatar(userType),
        stackSize: LOCATION_STACK_SIZE,
        keepOnScreen,
        holdOnHover,
        onRendered: (placed, time) => {
            updateFade(time);

            if (placed && !isFading.current && bubbleRef.current) bubbleRef.current.alpha = 1;
        },
    });

    // The fade counts down afresh for every object the bubble follows.
    useEffect(() => {
        isFading.current = false;

        if (!fades) return;

        const timeout = setTimeout(() => isFading.current = true, fadeDelay);

        return () => clearTimeout(timeout);
    }, [ fades, fadeDelay, objectId, category ]);

    useLayoutEffect(() => {
        fadeTime.current = 1;
    }, [ objectId, category ]);

    // Pixi's enter and leave answer for the bubble and everything in it, as `WME_OVER` and a
    // `WME_OUT` that `hitTestGlobalPoint` finds off the window do; they reach only a hit target.
    return (
        <RoomObjectBubbleContext value={{ forcePlacement, getBottomCentre }}>
            <Box
                ref={attachBubble}
                layout={{ position: 'absolute', top: 0, left: 0 }}
                {...(holdOnHover && {
                    eventMode: 'static' as const,
                    onPointerEnter: () => setHovered(true),
                    onPointerLeave: () => setHovered(false),
                })}
            >
                {children}
            </Box>
        </RoomObjectBubbleContext>
    );
};
