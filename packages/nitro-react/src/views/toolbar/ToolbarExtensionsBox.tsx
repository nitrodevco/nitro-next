import { ReactNode } from 'react';

import { useCinematicControlled } from '#base/context/room';
import { Box } from '#base/theme';

/**
 * What is docked under the purse in the extension column. While the cinematic camera has the room,
 * build 140's `ExtensionView` shows none of it and the column is as high as the purse alone; the
 * windows are kept, as they were.
 */
export const ToolbarExtensionsBox = ({ children }: { children: ReactNode }) => {
    const hidden = useCinematicControlled();

    return (
        <Box
            visible={!hidden}
            layout={{ display: hidden ? 'none' : 'flex', flexDirection: 'column', alignItems: 'flex-start', width: 192 }}
        >
            {children}
        </Box>
    );
};
