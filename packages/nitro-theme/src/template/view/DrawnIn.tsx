import { Container as PixiContainer, RenderLayer } from 'pixi.js';
import { ReactNode, useEffect, useState } from 'react';

import { Box } from '../../Box';
import { FILL } from './templateRects';

/** A child at its place in the tree, for hit testing, drawn through `layer`. */
export const DrawnIn = ({ layer, children }: { layer: RenderLayer; children: ReactNode }) => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);

    useEffect(() => {
        if (!node) return;

        layer.attach(node);

        return () => {
            layer.detach(node);
        };
    }, [ node, layer ]);

    return (
        <Box
            ref={setNode}
            pointerTransparent
            layout={FILL}
        >
            {children}
        </Box>
    );
};
