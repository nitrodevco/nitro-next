/**
 * Build 140's `UnknownDefaultActionType_9620d3` - takes control of the affected users' camera, and says
 * what they may still do meanwhile.
 *
 * Int params: `[ walking, chat, zoom, initial zoom in percent, zoom duration in ms, furniture
 * interaction, skip, room speech visible, clicking users, clicking furni ]`. The chat bar is an option
 * under "keep room speech visible": without the speech it is neither opened nor saved as on.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { CINEMATIC_VIEWER_SOURCES } from './cinematicSources';

export interface ControlCinematicCameraActionForm {
    walking: boolean;
    /** Only with `roomSpeech`. */
    chat: boolean;
    zooming: boolean;
    furnitureInteraction: boolean;
    skip: boolean;
    roomSpeech: boolean;
    clickingUsers: boolean;
    clickingFurni: boolean;
    zoom: number;
    zoomDuration: number;
}

export const controlCinematicCameraAction: WiredElementDefinition<ControlCinematicCameraActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.CONTROL_CINEMATIC_CAMERA,
    createForm: triggerable => ({
        walking: getWiredBoolean(triggerable, 0),
        chat: getWiredBoolean(triggerable, 7) && getWiredBoolean(triggerable, 1),
        zooming: getWiredBoolean(triggerable, 2),
        zoom: getWiredInt(triggerable, 3),
        zoomDuration: getWiredInt(triggerable, 4),
        furnitureInteraction: getWiredBoolean(triggerable, 5),
        skip: getWiredBoolean(triggerable, 6),
        roomSpeech: getWiredBoolean(triggerable, 7),
        clickingUsers: getWiredBoolean(triggerable, 8),
        clickingFurni: getWiredBoolean(triggerable, 9),
    }),
    readIntParams: form => [
        form.walking ? 1 : 0,
        (form.roomSpeech && form.chat) ? 1 : 0,
        form.zooming ? 1 : 0,
        form.zoom,
        form.zoomDuration,
        form.furnitureInteraction ? 1 : 0,
        form.skip ? 1 : 0,
        form.roomSpeech ? 1 : 0,
        form.clickingUsers ? 1 : 0,
        form.clickingFurni ? 1 : 0,
    ],
    ...CINEMATIC_VIEWER_SOURCES,
};
