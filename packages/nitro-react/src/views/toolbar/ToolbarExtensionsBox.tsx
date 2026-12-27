import { ReactNode } from 'react';

import { useCinematicControlled } from '#base/context/room';
import { Box } from '#base/theme';

/**
 * What is docked under the purse in the extension column. None of it shows while the cinematic
 * camera has the room, but the windows are kept.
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
