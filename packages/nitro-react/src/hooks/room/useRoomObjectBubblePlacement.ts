/**
 * Places a bubble over a room object on every `RoomRenderedEvent` - Flash's `ContextInfoView.update`.
 * The bubble is moved straight on its Pixi container: the room's screen location and bounding
 * rectangle are already in canvas pixels, the same space as a `position: 'absolute', top: 0, left: 0` node.
 *
 * Its bottom edge sits the gap above the highest of the object's recent heights, so it rises as
 * fast as the object does but falls at most a few pixels a frame, and never more than
 * `MAX_VERTICAL_LEAD_RATIO` of the object's height above its top. A bubble with no measured size
 * yet is not placed: placing a zero-sized node would put it somewhere else for a frame.
 *
 * A bubble whose content changes (another object's menu, a sub-menu, the minimised view) is placed
 * again from the same room frame by its new size (`useRoomFramePlacement`).
 *
 * A menu holds still while the pointer is over it (`holdOnHover`, `ContextInfoView.onMouseHoverEvent`):
 * its frames neither move it nor feed the drop smoothing, and a change of its size leaves its corner
 * where it is. `forcePlacement` (`_forcedPositionUpdate`, which `setMinimized` sets) has it placed by
 * its object once more, at the size its new content is laid out at: the force lasts until the
 * layout pass has placed it, as Flash's next `update` came after `updateWindow` had swapped the window.
 *
 * Given another object, the bubble starts over, hidden until placed and not held
 * (`ContextInfoView.setupContext`). Showing it again is the caller's, from `onRendered`.
 */
import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { Container as PixiContainer, PointData, Rectangle } from 'pixi.js';
import { createContext, RefObject, useLayoutEffect, useRef } from 'react';

import { useRoom } from '#base/context/room';
import { GetDesktopSize, useLatest } from '#base/theme';
import { FixedSizeStack } from '#base/utils';

import { getLayoutSize, useRoomFramePlacement } from './useRoomFramePlacement';

const BUBBLE_DROP_SPEED = 3;
/** `getMaximumVerticalLead`: the smoothed top may not lag the real one by more than this share of the object's height. */
const MAX_VERTICAL_LEAD_RATIO = 0.05;

/** `AvatarContextInfoView.getOffset`: a bubble over a person clears the head by this much... */
const AVATAR_GAP = 10;
/** ...and one over anything else (`ContextInfoView.getOffset`) by this. */
const OBJECT_GAP = 4;

/** Where the drop smoothing starts from, before any real height has been seen. */
const INITIAL_MAX_STACK = -1000000;

export interface RoomObjectBubblePlacementOptions {
    objectId: number;
    category: RoomObjectCategoryEnum;
    /** Humanoid units get the taller gap above the head. */
    isAvatar: boolean;
    /** How many recent heights the drop smoothing takes its maximum over. */
    stackSize: number;
    /**
     * Keep the bubble inside the window, edge to edge: a layout whose window carries
     * `bound_to_parent_rect` (the menus). One without it (a name, the high score board) leaves the
     * screen with its object.
     */
    keepOnScreen?: boolean;
    /**
     * Hold still while the pointer is over the bubble - the menus' windows listen for `WME_OVER` and
     * `WME_OUT` (`onMouseHoverEvent`); a name, a score board or a vote does not. The bubble says
     * where the pointer is through the returned `setHovered`.
     */
    holdOnHover?: boolean;
    /**
     * Called after every room frame with whether the bubble could be placed, and again, with no
     * time passed, after a change of its size.
     */
    onRendered?: (placed: boolean, time: number) => void;
}

/**
 * What a bubble hands what it holds: `forcePlacement` - a menu minimised or brought back
 * (`ContextInfoView.setMinimized`) is placed by its object though the pointer is over it - and
 * where it is.
 */
export interface RoomObjectBubbleContextValue {
    forcePlacement: () => void;
    /** The bottom centre of the bubble's window on the desktop, where what a menu opens is put (`RentableBotMenuView.buttonEventProc`). */
    getBottomCentre: () => PointData;
}

export const RoomObjectBubbleContext = createContext<RoomObjectBubbleContextValue | undefined>(undefined);

/** The object as the last room frame saw it, with the smoothed height above its location. */
interface ObjectSample {
    bounds: Rectangle;
    location: PointData;
    highest: number;
}

export const useRoomObjectBubblePlacement = (bubbleRef: RefObject<PixiContainer | null>, options: RoomObjectBubblePlacementOptions) => {
    const { objectId, category, stackSize } = options;
    const room = useRoom();
    const locationStack = useRef(new FixedSizeStack(stackSize));
    const maxStack = useRef(INITIAL_MAX_STACK);
    const sample = useRef<ObjectSample | undefined>(undefined);
    const optionsRef = useLatest(options);
    /** `§_-S2x§`: the pointer is over the bubble. */
    const hovered = useRef(false);
    /** `_forcedPositionUpdate`: placed by its object, held or not, until a layout pass has placed it. */
    const forced = useRef(false);
    /** A room frame is being placed, not a layout pass. */
    const framePlacing = useRef(false);
    /** Placed over this object yet: until then the (transparent) bubble sits at the corner, and is no place to hold. */
    const placedOnce = useRef(false);

    const isHeld = () => (!!optionsRef.current.holdOnHover && hovered.current && !forced.current && placedOnce.current);

    /** Reads the object from the room and moves the drop smoothing on by one frame. */
    const takeSample = (): ObjectSample | undefined => {
        const { objectId, category } = optionsRef.current;

        if (!room) return undefined;

        const bounds = room.getRoomObjectBoundingRectangle(objectId, category);
        const location = room.getRoomObjectScreenLocation(objectId, category);

        if (!bounds || !location) return undefined;

        locationStack.current.addValue(location.y - bounds.top);

        const highest = Math.max(locationStack.current.getMax(), (maxStack.current - BUBBLE_DROP_SPEED));

        maxStack.current = highest;

        return { bounds, location, highest };
    };

    /** Puts the bubble over the last sample by its current size; a held one keeps its corner. */
    const place = (node: PixiContainer): boolean => {
        const { isAvatar, keepOnScreen = false } = optionsRef.current;

        if (!sample.current) return false;

        const { bounds, location, highest } = sample.current;
        const { width: nodeWidth, height: nodeHeight } = getLayoutSize(node);

        if (!nodeWidth || !nodeHeight) return false;

        let x = node.x;
        let y = node.y;

        if (!isHeld()) {
            // `getOffset`.
            const offset = -nodeHeight - (isAvatar ? AVATAR_GAP : OBJECT_GAP);
            const lowest = (bounds.top + offset) - Math.trunc(bounds.height * MAX_VERTICAL_LEAD_RATIO);

            x = Math.trunc(location.x - (nodeWidth / 2));
            y = Math.trunc(Math.max((location.y - highest) + offset, lowest));
        }

        // `WindowController.setRectangle` under `bound_to_parent_rect`: not past the left or top edge,
        // then pulled back by whatever still hangs over the right or bottom one.
        if (keepOnScreen) {
            const desktop = GetDesktopSize();

            if (x < 0) x = 0;
            if (y < 0) y = 0;

            if ((x + nodeWidth) > desktop.width) x -= ((x + nodeWidth) - desktop.width);
            if ((y + nodeHeight) > desktop.height) y -= ((y + nodeHeight) - desktop.height);
        }

        node.x = x;
        node.y = y;
        placedOnce.current = true;

        return true;
    };

    useRoomFramePlacement(bubbleRef, {
        // `update`: a held bubble takes nothing from the frame - an object gone still leaves it be.
        sample: () => {
            framePlacing.current = true;

            if (isHeld() && sample.current) return;

            sample.current = takeSample();
        },
        place,
        onPlaced: (placed, time) => {
            // A frame comes before the layout pass, and places new content by its old size: the
            // force is spent once the layout pass has placed it by the size it is drawn at.
            if (framePlacing.current) framePlacing.current = false;
            else if (placed) forced.current = false;

            optionsRef.current.onRendered?.(placed, time);
        },
    });

    // A layout effect, so the ticker cannot draw the bubble at its old place before this runs.
    useLayoutEffect(() => {
        locationStack.current = new FixedSizeStack(stackSize);
        maxStack.current = INITIAL_MAX_STACK;
        sample.current = undefined;
        hovered.current = false;
        forced.current = false;
        placedOnce.current = false;

        if (bubbleRef.current) bubbleRef.current.alpha = 0;
    }, [ objectId, category, stackSize ]);

    return {
        /** `onMouseHoverEvent`: the pointer came onto the bubble or left it. */
        setHovered: (value: boolean) => {
            hovered.current = value;
        },
        /** Call once the new content is in the tree (a layout effect), so the next layout pass is its. */
        forcePlacement: () => {
            forced.current = true;
        },
        getBottomCentre: (): PointData => {
            const node = bubbleRef.current;

            if (!node) return { x: 0, y: 0 };

            const { width, height } = getLayoutSize(node);

            return { x: node.x + (width / 2), y: node.y + height };
        },
    };
};
