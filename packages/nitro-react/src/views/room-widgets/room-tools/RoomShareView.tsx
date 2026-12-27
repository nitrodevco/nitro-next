/**
 * The share panel behind the tool column's link button (layout `share_room`): the embed snippet, the
 * plain room link and the room's thumbnail, or the layout's default picture while there is none. The
 * widget copies the snippet to the clipboard as it opens, as Flash did.
 */
import { TemplateWindow } from '#base/theme';

export interface RoomShareViewProps {
    /** The embed snippet, already filled in - it is also what was put on the clipboard. */
    embedCode: string;
    /** The plain link to the room, for anyone who does not want to embed it. */
    directLink: string;
    thumbnailUrl: string;
    onClose: () => void;
}

const SHARE_TEMPLATE = 'habbo-room-ui-com/share_room_xml';

export const RoomShareView = ({ embedCode, directLink, thumbnailUrl, onClose }: RoomShareViewProps) => (
    <TemplateWindow
        id={SHARE_TEMPLATE}
        frame={{ id: 'room-share', centered: true, rememberPosition: false, onClose }}
        bindings={{
            embed_src_txt: { caption: embedCode },
            // Here to be selected and copied: typing into it changes nothing.
            embed_src_direct_txt: { caption: directLink },
            ...(thumbnailUrl.length ? { thumbnail_image: { asset: thumbnailUrl } } : {}),
        }}
    />
);
