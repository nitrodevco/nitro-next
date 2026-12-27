import { IRoom } from '@nitrodevco/nitro-api';

import { getRoom } from '#base/context/room';

/** The geometry scale a room is drawn at unzoomed. */
const BASE_GEOMETRY_SCALE = 64;

/** The room's zoom as a factor, 1 at the default zoom. */
export const getRoomOverlayScale = (room: IRoom | null | undefined = getRoom()): number => {
    const canvas = room?.canvas;

    if (!canvas) return 1;

    return (canvas.geometry.scale / BASE_GEOMETRY_SCALE) * Math.abs(canvas.scale);
};
