import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useRoom } from '#base/context/room';
import { useViewportSize } from '#base/hooks';
import { Box, Tooltip, useLayoutSize } from '#base/theme';

/** `RoomDesktop.canvasMouseHandler`: the tool tip hangs this far under the pointer. */
const POINTER_OFFSET_Y = 15;

/**
 * `bound_to_parent_rect` (window param 32), as `WindowController.setRectangle` applies it to a
 * move: no edge before the desktop's, then pulled back by whatever runs past its far edge.
 */
const boundToDesktop = (position: number, size: number, desktopSize: number) => {
    const start = Math.max(0, position);

    return start - Math.max(0, start + size - desktopSize);
};

/**
 * The `room_ad_tooltip` window `RoomDesktop.handleRoomAdTooltip` builds over a furni with an ad
 * on it: a tool tip (window type 8, style 0, `bound_to_parent_rect`) carrying the text, never a
 * mouse target - the room under it keeps its clicks.
 *
 * Flash `center()`s it on the desktop, but `canvasMouseHandler` moves it on every mouse move over
 * the room - the move that showed it among them, as the hover is raised while that move is
 * handled - to the pointer, centred under it and `POINTER_OFFSET_Y` below. Here it mounts after
 * that move, so it starts where the pointer last was (`EventSystem.pointer`) and follows the room
 * canvas's own moves from there; moves over a window above the room leave it where it is.
 */
export interface RoomAdTooltipViewProps {
    text: string;
}

export const RoomAdTooltipView = ({ text }: RoomAdTooltipViewProps) => {
    const room = useRoom();
    const desktop = useViewportSize();
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const size = useLayoutSize(node);
    const [ pointer, setPointer ] = useState(() => {
        const { x, y } = GetRenderer().events.pointer.global;

        return { x, y };
    });

    useEffect(() => {
        const container = room?.canvas?.master;

        if (!container) return;

        const onMove = (event: FederatedPointerEvent) => setPointer({ x: event.global.x, y: event.global.y });

        container.on('pointermove', onMove);

        return () => {
            container.off('pointermove', onMove);
        };
    }, [ room ]);

    const width = Math.round(size.width);
    const height = Math.round(size.height);
    const left = boundToDesktop(Math.trunc(pointer.x - (width / 2)), width, desktop.width);
    const top = boundToDesktop(Math.trunc(pointer.y + POINTER_OFFSET_Y), height, desktop.height);

    return (
        <Box
            eventMode="none"
            pointerTransparent
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        >
            <Tooltip
                ref={setNode}
                layout={{ position: 'absolute', left, top }}
            >
                {text}
            </Tooltip>
        </Box>
    );
};
