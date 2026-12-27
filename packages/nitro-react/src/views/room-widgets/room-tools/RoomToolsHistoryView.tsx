/**
 * The rooms visited this session, newest last (`RoomToolsHistory`, layout `room_tools_history`). A
 * click on a row goes to its room. The rows are wider than the panel and are cut at its edge.
 */
import { TemplateItem, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

export interface RoomToolsHistoryEntry {
    roomId: number;
    roomName: string;
}

export interface RoomToolsHistoryViewProps {
    entries: RoomToolsHistoryEntry[];
    onSelect: (roomId: number) => void;
}

const HISTORY_TEMPLATE = 'habbo-room-ui-com/room_tools_history_xml';
const ITEM_TEMPLATE = 'habbo-room-ui-com/room_tools_history_item_xml';

const PADDING = 5;
const SPACING = 2;

const arrange = ({ root }: TemplateWindows) => {
    const window = root();

    if (!window) return;

    let bottom = 0;

    for (const item of window.children) {
        item.setX(PADDING);
        item.setY(bottom ? (bottom + SPACING) : PADDING);
        bottom = item.y + item.height;
    }

    window.setHeight(bottom + (2 * PADDING));
};

export const RoomToolsHistoryView = ({ entries, onSelect }: RoomToolsHistoryViewProps) => {
    const itemTemplate = useTemplate(ITEM_TEMPLATE);

    if (!itemTemplate) return null;

    const added: TemplateItem[] = entries.map(entry => ({
        key: String(entry.roomId),
        from: itemTemplate,
        bindings: {
            '': { onPointerTap: () => onSelect(entry.roomId) },
            room_name: { caption: entry.roomName },
        },
    }));

    return (
        <TemplateWindow
            id={HISTORY_TEMPLATE}
            bindings={{ '': { added } }}
            arrange={arrange}
        />
    );
};
