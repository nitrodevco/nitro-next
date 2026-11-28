/**
 * Which pointer event of `RoomCanvas`'s listeners a Pixi event is: a touch's `tap` is a click, and a
 * right click is told by its button - Pixi hands its `rightclick` listeners the click event itself,
 * whose type is still `click`, so the room took every right click for a click (it walked and
 * selected) and never heard one.
 */
export const roomCanvasPointerType = (event: { type: string; button: number }): string => {
    if (event.type === 'tap') return 'click';

    if ((event.type === 'click') && (event.button === 2)) return 'rightclick';

    return event.type;
};
