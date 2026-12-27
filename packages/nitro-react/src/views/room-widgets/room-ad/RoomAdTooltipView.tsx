import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useRoom } from '#base/context/room';
import { useViewportSize } from '#base/hooks';
import { Box, Tooltip, useLayoutSize } from '#base/theme';

/** The tool tip hangs this far under the pointer. */
const POINTER_OFFSET_Y = 15;

/**
 * Flash's `bound_to_parent_rect`: no edge before the desktop's, then pulled back by whatever runs
 * past its far edge.
 */
const boundToDesktop = (position: number, size: number, desktopSize: number) => {
    const start = Math.max(0, position);

    return start - Math.max(0, start + size - desktopSize);
};

/**
 * The tool tip over a furni with an ad on it (`room_ad_tooltip`). It is never a mouse target, so the
 * room under it keeps its clicks.
 *
 * It follows the pointer, centred, `POINTER_OFFSET_Y` below. It mounts after the move that raised
 * it, so it starts where the pointer last was and follows the room canvas's moves from there; moves
 * over a window above the room leave it where it is.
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
