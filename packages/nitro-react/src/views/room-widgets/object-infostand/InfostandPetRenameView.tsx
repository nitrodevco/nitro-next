import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { FurnitureTemplatePanel } from '#base/views/room-widgets/furniture/FurnitureTemplatePanel';

/**
 * The pet infostand's rename dialog - `UnknownClass_1e4f20` of Habbo's build 116, drawn from the
 * layout it builds (`habbo-room-ui-com/name_configuration_xml`, the bots' name bubble) and centres
 * on the desktop.
 *
 * `open` is the bindings: the title and the label take the rename's texts over the layout's bot
 * ones, `name_input` starts on the pet's name, focused, with all of it selected, and `save_button`
 * starts disabled. `onWindowEvent`: the save button is enabled while the trimmed text is not empty,
 * not the pet's name and no name is with the server; a click on it or Enter submits; `cancel_button`
 * or Escape closes, unless a name is with the server. `onResult`: a refused name puts the pet's own
 * back in the field (once per `rejections`), which disables the save button again.
 *
 * Flash hears Enter and Escape on the whole window; here they are the field's keys, which holds
 * the focus from the start.
 */
export interface InfostandPetRenameViewProps {
    /** The pet's name as the dialog opened. */
    name: string;
    /** A name was sent and not answered. */
    pending: boolean;
    /** How many names the server has refused. */
    rejections: number;
    /** `submit`, with the field's text. */
    onSave: (text: string) => void;
    onCancel: () => void;
}

export const InfostandPetRenameView = ({ name, pending, rejections, onSave, onCancel }: InfostandPetRenameViewProps) => {
    const t = useTranslation();
    const [ text, setText ] = useState(name);
    const [ focused, setFocused ] = useState(true);
    const [ restoredFor, setRestoredFor ] = useState(rejections);

    // `onResult`: `_input.text = _petName` after a refusal.
    if (restoredFor !== rejections) {
        setRestoredFor(rejections);
        setText(name);
    }

    const trimmed = text.trim();
    const canSave = !pending && (trimmed.length > 0) && (trimmed !== name);

    const cancel = () => {
        if (!pending) onCancel();
    };

    return (
        <FurnitureTemplatePanel
            id="habbo-room-ui-com/name_configuration_xml"
            position="center"
            bindings={{
                configuration_title: { caption: t('infostand.pet.rename.title', 'Rename pet') },
                configuration_label: { caption: t('infostand.pet.rename.name', 'New name') },
                name_input: {
                    caption: text,
                    onChange: setText,
                    onEnter: () => onSave(text),
                    onKeyDown: (key) => {
                        if (key === 'Escape') cancel();
                    },
                    // `_input.focus()` and `_input.setSelection(0, _petName.length)`.
                    focused,
                    onFocus: () => setFocused(true),
                    onBlur: () => setFocused(false),
                    selectRange: { begin: 0, end: name.length, request: 1 },
                },
                save_button: { disabled: !canSave, onPointerTap: () => canSave && onSave(text) },
                cancel_button: { onPointerTap: cancel },
            }}
        />
    );
};
