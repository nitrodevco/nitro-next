import { Container as PixiContainer } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useNotificationActions } from '#base/context/notifications';
import { Box, useLayoutSize } from '#base/theme';

/**
 * Tells the notification stack where it starts: the bottom of the top right column that holds the
 * purse and what is docked under it. Mount it as that column's last child. It draws nothing and
 * measures its parent, which starts at the top of the screen.
 *
 * The bubbles cannot live in that column: a themed `Box` is only hit-tested over its own laid-out
 * area, and they hang below it.
 */
export const NotificationsExtensionAnchor = () => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const { setExtensionHeight } = useNotificationActions();

    const column = node?.parent ?? null;
    const { height } = useLayoutSize(column);

    useEffect(() => {
        setExtensionHeight(Math.ceil(height));
    }, [ height, setExtensionHeight ]);

    return (
        <Box
            ref={setNode}
            layout={{ position: 'absolute', width: 0, height: 0 }}
        />
    );
};
