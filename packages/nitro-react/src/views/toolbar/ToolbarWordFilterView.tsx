/**
 * The toolbar's word filter window: the words this account filters out of what it is shown
 * (`WordFilterSettingsView`). Offered while `user.custom.filter.enabled`.
 *
 * The list is the server's: it changes only once the server answers an add or remove, so a refused
 * word never appears.
 */
import { useEffect, useState } from 'react';

import { addToCustomFilter, removeFromCustomFilter, requestCustomFilter } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useUserStore, useUserWordFilterActions } from '#base/context/user';
import { useFilterWordRows } from '#base/views/shared/useFilterWordRows';

import { ToolbarSettingsWindow } from './ToolbarSettingsWindow';

export const ToolbarWordFilterView = ({ onClose }: { onClose: () => void }) => {
    const { send } = useWebSocketContext();
    const filteredWords = useUserStore(x => x.filteredWords);
    const selectedWordIndex = useUserStore(x => x.selectedWordIndex);
    const { setSelectedWordIndex } = useUserWordFilterActions();
    const [ word, setWord ] = useState('');
    const rows = useFilterWordRows({ rowTemplate: 'habbo-toolbar-com/custom_word_filter_item_xml', textName: 'text', words: filteredWords, selectedIndex: selectedWordIndex, onSelect: setSelectedWordIndex });

    useEffect(() => requestCustomFilter(send), [ send ]);

    /** The field is cleared only if the word was actually sent. */
    const onAdd = () => {
        if (addToCustomFilter(send, word)) setWord('');
    };

    return (
        <ToolbarSettingsWindow
            windowId="toolbar_word_filter"
            templateId="habbo-toolbar-com/custom_word_filter_settings_xml"
            bindings={{
                add_word_input: { caption: word, onChange: setWord, onEnter: onAdd },
                add_btn: { onPointerTap: onAdd },
                remove_btn: { onPointerTap: () => removeFromCustomFilter(send) },
                back_btn: { onPointerTap: onClose },
                wordlist: {
                    items: rows,
                },
            }}
        />
    );
};
