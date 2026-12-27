import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { FurnitureTemplatePanel } from '#base/views/room-widgets/furniture/FurnitureTemplatePanel';

/**
 * The pet infostand's rename dialog (layout `name_configuration_xml`, the bots' name bubble). Save
 * is enabled while the trimmed name is not empty, is not the pet's name, and no name is with the
 * server. Cancel or Escape closes, unless a name is with the server. A refused name puts the pet's
 * own back in the field.
 *
 * Flash hears Enter and Escape on the whole window; here they are keys of the field, which holds the
 * focus from the start.
 */
export interface InfostandPetRenameViewProps {
    /** The pet's name as the dialog opened. */
    name: string;
    /** A name was sent and not answered. */
    pending: boolean;
    /** How many names the server has refused. */
    rejections: number;
    onSave: (text: string) => void;
    onCancel: () => void;
}

export const InfostandPetRenameView = ({ name, pending, rejections, onSave, onCancel }: InfostandPetRenameViewProps) => {
    const t = useTranslation();
    const [ text, setText ] = useState(name);
    const [ focused, setFocused ] = useState(true);
    const [ restoredFor, setRestoredFor ] = useState(rejections);

    // After a refusal the field goes back to the pet's name.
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
