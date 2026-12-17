/**
 * The cinematic camera's "skip" button - the `cinematic_skip` window build 140's `UnknownClass_6a3629`
 * takes out of its template and lays right over the chat, in the middle of the upper bar.
 */
import { useSyncExternalStore } from 'react';

import type { CinematicCamera } from '#base/cinematic/CinematicCamera';
import { useTranslation } from '#base/context/system';
import { useViewportSize } from '#base/hooks';
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

const TEMPLATE = 'habbo-room-ui-com/cinematic_camera_xml';
const ICON = 'habbo-room-ui-com-cinematic_camera_skip';
const BAR_RATIO = 0.12;
const BUTTON_HEIGHT = 23;

export const CinematicSkipView = ({ camera }: { camera: CinematicCamera }) => {
    const t = useTranslation();
    const { width, height } = useViewportSize();
    const { progress } = useSyncExternalStore(camera.subscribe, camera.getFrame);

    const arrange = ({ root, find }: TemplateWindows) => {
        const button = root();
        const text = find('cinematic_skip_text');

        if (!button || !text) return;

        button.setWidth(text.x + text.width + 6);
    };

    if (progress === 0) return null;

    return (
        <Box
            pointerTransparent
            layout={{ position: 'absolute', left: 0, top: Math.max(0, Math.round(((height * BAR_RATIO * progress) - BUTTON_HEIGHT) / 2)), width, flexDirection: 'row', justifyContent: 'center' }}
        >
            <TemplateWindow
                id={TEMPLATE}
                part="cinematic_skip"
                arrange={arrange}
                bindings={{
                    '': { visible: true, alpha: progress, onPointerTap: camera.skip },
                    cinematic_skip_text: { caption: t('wired.cinematic.skip') },
                    cinematic_skip_icon: { asset: ICON },
                }}
            />
        </Box>
    );
};
