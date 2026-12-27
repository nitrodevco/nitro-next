import { useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows } from '#base/theme';

/**
 * A video display (`YoutubeDisplayWidget`, layout `video_viewer_xml`): the picture on the left and,
 * for whoever may control it, the playlists on the right.
 *
 * The video itself is not played: the port draws into one Pixi canvas with no room for an embedded
 * player, so a label names the id of what is on, or says there are no videos. Flash had no pause or
 * play button, as a click on its player did that.
 *
 * Not ported: the embedded video player, pausing and continuing, and resizing the window.
 */
const VIDEO_TEMPLATE = 'habbo-room-ui-com/video_viewer_xml';

export interface FurnitureYoutubePlaylist {
    playlistId: string;
    title: string;
    description: string;
}

export interface FurnitureYoutubeViewProps {
    playlists: FurnitureYoutubePlaylist[];
    selectedPlaylistId: string;
    /** What the display is playing, if it has told us. */
    videoId: string;
    /** Only whoever may decorate the room changes what is on. */
    canControl: boolean;
    onSelectPlaylist: (playlistId: string) => void;
    onControl: (commandId: number) => void;
    onClose: () => void;
}

/** The playback commands. Pause (2) and continue (3) are never sent: there is no player to click. */
const COMMAND_PREVIOUS = 0;
const COMMAND_NEXT = 1;

/** The background of the selected playlist; the others are white. */
const SELECTED_ITEM_COLOR = 0xccddff;
const ITEM_COLOR = 0xffffff;

/** Without control the background is the window's width less this, and the window is 250 narrower. */
const NO_CONTROL_BACKGROUND_INSET = 20;
const NO_CONTROL_WIDTH_REDUCTION = 250;

/** `video_background`'s `scale_horizontal` flag: it stretches with the window. */
const PARAM_SCALE_HORIZONTAL = 128;

export const FurnitureYoutubeView = ({
    playlists,
    selectedPlaylistId,
    videoId,
    canControl,
    onSelectPlaylist,
    onControl,
    onClose,
}: FurnitureYoutubeViewProps) => {
    const t = useTranslation();
    const hasSelection = !!selectedPlaylistId.length;

    const items: TemplateItem[] = playlists.map((playlist) => {
        const selected = (playlist.playlistId === selectedPlaylistId);

        return {
            key: playlist.playlistId,
            from: 'item',
            bindings: {
                '': { onPointerTap: () => onSelectPlaylist(selected ? '' : playlist.playlistId) },
                item_background: { color: selected ? SELECTED_ITEM_COLOR : ITEM_COLOR },
                item_title: { caption: playlist.title },
                item_description: { caption: playlist.description.replace(/\r/g, '') },
            },
        };
    });

    const bindings: TemplateBindings = {
        no_videos_label: { caption: videoId.length ? videoId : t('widget.furni.video_viewer.no_videos') },
        right_pane: { visible: canControl },
        playlist_prev: { disabled: !hasSelection, onPointerTap: hasSelection ? () => onControl(COMMAND_PREVIOUS) : undefined },
        playlist_next: { disabled: !hasSelection, onPointerTap: hasSelection ? () => onControl(COMMAND_NEXT) : undefined },
        playlists: { items },
    };

    const arrange = ({ root, find }: TemplateWindows) => {
        if (canControl) return;

        const window = root();
        const background = find('video_background');

        if (!window || !background) return;

        background.setWidth(window.width - NO_CONTROL_BACKGROUND_INSET);
        background.setParamFlag(PARAM_SCALE_HORIZONTAL, true);
        window.setWidth(window.width - NO_CONTROL_WIDTH_REDUCTION);
    };

    return (
        <TemplateWindow
            id={VIDEO_TEMPLATE}
            bindings={bindings}
            arrange={arrange}
            frame={{ id: 'video_viewer', centered: true, rememberPosition: false, onClose }}
        />
    );
};
