/**
 * Who is ringing at the door (`DoorbellView`, `doorbell` layout). Closing the window turns everyone
 * away. Only rooms you may answer for fill it. The accept and deny regions have no tooltip, as in
 * Flash.
 */
import { TemplateItem, TemplateWindow, useTemplate } from '#base/theme';

export interface RoomDoorbellViewProps {
    /** Everyone waiting at the door, in the order they rang. */
    users: string[];
    onAccept: (username: string) => void;
    onDeny: (username: string) => void;
    /** Turns everyone away, as in Flash. */
    onClose: () => void;
}

const DOORBELL_TEMPLATE = 'habbo-room-ui-com/doorbell';
const ENTRY_TEMPLATE = 'habbo-room-ui-com/doorbell_list_entry';

/** An even row's colour. */
const EVEN_ROW_COLOR = 0xffffffff;

/** Where the layout places the frame. */
const LAYOUT_POSITION = { x: 95, y: 55 };

export const RoomDoorbellView = ({ users, onAccept, onDeny, onClose }: RoomDoorbellViewProps) => {
    const entryTemplate = useTemplate(ENTRY_TEMPLATE);

    if (!entryTemplate) return null;

    const items: TemplateItem[] = users.map((username, index) => ({
        key: username,
        from: entryTemplate,
        bindings: {
            '': (index % 2 === 0) ? { color: EVEN_ROW_COLOR } : {},
            user_name: { caption: username },
            accept: { onPointerTap: () => onAccept(username) },
            deny: { onPointerTap: () => onDeny(username) },
        },
    }));

    return (
        <TemplateWindow
            id={DOORBELL_TEMPLATE}
            frame={{ id: 'room-doorbell', defaultPosition: LAYOUT_POSITION, rememberPosition: false, onClose }}
            bindings={{ user_list: { items } }}
        />
    );
};
