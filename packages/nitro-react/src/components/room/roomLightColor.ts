/**
 * The colour of a room dimmer that keeps the furniture lights unchanged (build 116's
 * `RoomDesktop._roomColor` with its flag): the room canvas multiplies its sprites by it and the
 * background toner's backdrop is multiplied by it, in place of the multiply layer over the whole
 * view. White while no such dimmer is on.
 */
let lightColor = 0xFFFFFF;
const listeners = new Set<() => void>();

export const getRoomLightColor = () => lightColor;

export const setRoomLightColor = (color: number) => {
    if (color === lightColor) return;

    lightColor = color;

    for (const listener of listeners) listener();
};

export const onRoomLightColor = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};
