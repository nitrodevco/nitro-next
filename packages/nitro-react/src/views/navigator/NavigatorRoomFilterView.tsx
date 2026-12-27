import { useState } from 'react';

import { addRoomFilterWord, closeRoomFilter, removeRoomFilterWord } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useNavigatorActions, useNavigatorStore } from '#base/context/navigator';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { useFilterWordRows } from '#base/views/shared/useFilterWordRows';

/**
 * The room's word filter (`RoomFilterCtrl`, `iro_room_filter_framed_xml`).
 *
 * Remove takes the selected word out of the list at once, without asking for the list; the server's
 * answer only ever adds words. The close button disposes the window and its words, while a room
 * enter or exit only hides it. Flash keeps its selection on a removed word, so a second Remove sends
 * it again; here the row goes and nothing stays selected.
 */
const TEMPLATE = 'habbo-navigator-com/iro_room_filter_framed_xml';
const ROW_TEMPLATE = 'habbo-navigator-com/ros_badword_xml';

/** The add field's text as the layout has it, put back after Add. */
const ADD_WORD_DEFAULT = 'bobba';

export const NavigatorRoomFilterView = () => {
    const words = useNavigatorStore(x => x.roomFilterWords);
    const selectedIndex = useNavigatorStore(x => x.roomFilterSelectedIndex);
    const { setRoomFilterSelectedIndex } = useNavigatorActions();
    const { send } = useWebSocketContext();
    const frame = useTemplateFrame({ id: 'navigator_room_filter', centered: true, onClose: closeRoomFilter });
    const [ word, setWord ] = useState(ADD_WORD_DEFAULT);
    const rows = useFilterWordRows({ rowTemplate: ROW_TEMPLATE, textName: 'badword_txt', words, selectedIndex, onSelect: setRoomFilterSelectedIndex });

    const onAdd = () => {
        addRoomFilterWord(send, word);
        setWord(ADD_WORD_DEFAULT);
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            bindings={{
                roomfilter_addword_txt: { caption: word, onChange: setWord },
                badword_add_btn: { onPointerTap: onAdd },
                badword_remove_btn: { onPointerTap: () => removeRoomFilterWord(send) },
                badwords_itemlist: {
                    items: rows,
                },
            }}
        />
    );
};
