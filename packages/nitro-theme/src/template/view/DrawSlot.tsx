import { Container as PixiContainer, RenderLayer } from 'pixi.js';
import { useEffect, useState } from 'react';

import { Box } from '../../Box';

/** A `RenderLayer` at its place among its siblings: what is attached to it draws here. */
export const DrawSlot = ({ layer }: { layer: RenderLayer }) => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);

    useEffect(() => {
        if (!node) return;

        node.addChild(layer);

        return () => {
            node.removeChild(layer);
        };
    }, [ node, layer ]);

    return (
        <Box
            ref={setNode}
            pointerTransparent
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}
        />
    );
};
