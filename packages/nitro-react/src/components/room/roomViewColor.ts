/**
 * The room view's colorizer: a `multiply` rectangle over the room stage, faded to a dimmer's colour,
 * that lives as long as the room does.
 */
import { IRoomRenderingCanvas } from '@nitrodevco/nitro-api';
import { ColorTransitioner } from '@nitrodevco/nitro-renderer';

import { createRoomColorLayer } from './roomColorLayer';
import { setRoomLightColor } from './roomLightColor';

let roomCanvas: IRoomRenderingCanvas | undefined = undefined;
/** The dimmer keeps the furniture lights unchanged. */
let keepLights = false;

/**
 * Where the fade's colour goes: the multiply layer, or, keeping the lights, the canvas's sprites and
 * the toner's backdrop.
 */
const applyColor = (color: number) => {
    roomCanvas?.setSpriteColor(keepLights ? color : 0xFFFFFF);
    setRoomLightColor(keepLights ? color : 0xFFFFFF);
};

/** White multiplies to nothing, so the layer is hidden at it rather than drawn as a full-screen blend. */
const colorizer = createRoomColorLayer({
    label: 'room-view-colorizer',
    atBack: false,
    blendMode: 'multiply',
    neutral: 0xFFFFFF,
    createTransitioner: () => new ColorTransitioner(),
    display: color => (keepLights ? undefined : color),
    onColor: applyColor,
});

/**
 * Fades the room view's colorizer to a colour and brightness. It tints everything in the room,
 * planes, furni and people alike, where a background-only colour tints the planes alone
 * (`RoomLogic`). Nothing exists until a colour is first set.
 *
 * With `keepFurnitureLights`, the layer is filled white, the room canvas multiplies every sprite but
 * its lights by the colour, and the background toner's backdrop is multiplied by it too. The fade is
 * the same either way; only where its colour is put differs.
 */
export const SetRoomViewColor = (canvas: IRoomRenderingCanvas | undefined, color: number, light: number, keepFurnitureLights: boolean = false) => {
    roomCanvas = canvas;
    keepLights = keepFurnitureLights;

    colorizer.fadeTo(color, light);
    applyColor(colorizer.getColor());
    colorizer.redraw();
};

/**
 * What the colorizer multiplies the room view by now: white while a dimmer keeps the furniture
 * lights unchanged, as the canvas's sprites carry the colour then.
 */
export const GetRoomOverlayColor = () => (keepLights ? 0xFFFFFF : colorizer.getColor());

/** The colorizer goes with the room; the next room starts white. */
export const DisposeRoomViewColor = () => {
    colorizer.dispose();

    keepLights = false;
    applyColor(0xFFFFFF);
    roomCanvas = undefined;
};
