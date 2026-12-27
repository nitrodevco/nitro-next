import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateWindow } from '#base/theme';

/**
 * A Vimeo screen (`VimeoDisplayWidget`, `vimeo_viewer_xml`). Staff set the video id in the strip at
 * the top. The client draws into one Pixi canvas with no DOM to embed a player in, so
 * `video_wrapper` stays hidden and `no_videos_label` names the video's id instead. The window keeps
 * its opening size, as resizing only mattered for the player.
 *
 * Not ported: the video player.
 */
const VIMEO_TEMPLATE = 'habbo-room-ui-com/vimeo_viewer_xml';

/** The layout's own `video_id` text, which Flash never overwrites. */
const DEFAULT_VIDEO_ID_INPUT = '40036380';

export interface FurnitureVimeoViewProps {
    /** The video on the screen; 0 for none. */
    videoId: number;
    /** `hasSecurity(5)`: staff get the `video_id_editor` over the picture. */
    canEdit: boolean;
    /** Enter in the id input: the new id, already the number `int(caption)` makes of it. */
    onSetVideo: (videoId: number) => void;
    onClose: () => void;
}

export const FurnitureVimeoView = ({ videoId, canEdit, onSetVideo, onClose }: FurnitureVimeoViewProps) => {
    const t = useTranslation();
    const [ videoIdInput, setVideoIdInput ] = useState(DEFAULT_VIDEO_ID_INPUT);

    const bindings: TemplateBindings = {
        no_videos_label: { caption: (videoId > 0) ? String(videoId) : t('widget.furni.video_viewer.no_videos') },
        video_id_editor: { visible: canEdit },
        video_id: {
            caption: videoIdInput,
            onChange: setVideoIdInput,
            onEnter: () => onSetVideo(parseInt(videoIdInput, 10) | 0),
        },
    };

    return (
        <TemplateWindow
            id={VIMEO_TEMPLATE}
            bindings={bindings}
            frame={{ id: 'vimeo_viewer', centered: true, rememberPosition: false, onClose }}
        />
    );
};
