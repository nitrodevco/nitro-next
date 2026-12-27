/** A reception widget in its slot, reporting the size the slot has to take. */
import { Container as PixiContainer } from 'pixi.js';
import { ReactNode, useEffect, useState } from 'react';

import { Box, useLayoutSize } from '#base/theme';

export interface HotelViewSlotSize {
    width: number;
    height: number;
}

export interface HotelViewMeasuredSlotProps {
    slot: number;
    onSize: (slot: number, size: HotelViewSlotSize) => void;
    children: ReactNode;
}

export const HotelViewMeasuredSlot = ({ slot, onSize, children }: HotelViewMeasuredSlotProps) => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const { width, height } = useLayoutSize(node);

    useEffect(() => {
        onSize(slot, { width: Math.ceil(width), height: Math.ceil(height) });
    }, [ slot, width, height, onSize ]);

    return (
        <Box
            ref={setNode}
            layout={{ position: 'absolute', left: 0, top: 0 }}
        >
            {children}
        </Box>
    );
};
