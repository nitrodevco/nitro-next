/**
 * The background toner's backdrop: one flat rectangle at the back of the room stage, faded to the
 * toner's colour, that lives as long as the room does.
 */
import { ColorConverter, IRoomRenderingCanvas } from '@nitrodevco/nitro-api';
import { ColorTransitioner } from '@nitrodevco/nitro-renderer';

import { createRoomColorLayer } from './roomColorLayer';
import { getRoomLightColor, onRoomLightColor } from './roomLightColor';

let roomCanvas: IRoomRenderingCanvas | undefined = undefined;

/**
 * Colour 0 is no toner, and the backdrop is hidden. The room canvas paints its own black backing
 * where Flash's canvas was transparent over the stage, so while the toner shows that backing is put
 * away, and it comes back with the black. The fade starts from black at brightness 0.
 *
 * Under a dimmer that keeps the furniture lights unchanged, the backdrop is filled with the toner's
 * colour multiplied by the dimmer's, channel by channel, since no multiply layer covers it then.
 */
const multiply = (color: number, by: number): number => (Math.round((((color >> 16) & 0xFF) * ((by >> 16) & 0xFF)) / 255) << 16)
    | (Math.round((((color >> 8) & 0xFF) * ((by >> 8) & 0xFF)) / 255) << 8)
    | Math.round(((color & 0xFF) * (by & 0xFF)) / 255);

/** What the backdrop is filled with for the toner's colour. */
const backgroundFill = (color: number) => ((getRoomLightColor() === 0xFFFFFF) ? color : multiply(color, getRoomLightColor()));

const backdrop = createRoomColorLayer({
    label: 'room-background-color',
    atBack: true,
    neutral: 0,
    createTransitioner: () => new ColorTransitioner(0, 0),
    onRedraw: visible => roomCanvas?.setBackgroundVisible(!visible),
    display: backgroundFill,
});

onRoomLightColor(() => backdrop.redraw());

/**
 * The colour a background toner puts behind the room: a flat rectangle at the back of the room
 * stage, not a tint, so the furniture and the people keep their own colours. A toner switched off
 * fades to 0 and is hidden once there. Nothing exists until a toner is first switched on.
 */
export const SetRoomBackgroundColor = (canvas: IRoomRenderingCanvas | undefined, hue: number, saturation: number, lightness: number) => {
    roomCanvas = canvas;

    backdrop.fadeTo(ColorConverter.hslToRGB(((hue & 0xFF) << 16) + ((saturation & 0xFF) << 8) + (lightness & 0xFF)), lightness);
};

/** The backdrop goes with the room; the next room starts without one. */
export const DisposeRoomBackgroundColor = () => {
    if (!backdrop.dispose()) return;

    roomCanvas?.setBackgroundVisible(true);
    roomCanvas = undefined;
};

/** The toner's colour as it shows now, 0 without one. */
export const GetRoomBackgroundColor = () => backdrop.getColor();

/**
 * The toner's colour as the backdrop is filled with it (multiplied by a dimmer that keeps the
 * furniture lights unchanged), 0 without one.
 */
export const GetRoomBackgroundFill = () => backgroundFill(backdrop.getColor());
