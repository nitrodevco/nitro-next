import { useState } from 'react';

import { TemplateWindow } from '#base/theme';

export interface FloorPlanImportExportViewProps {
    /** The map as it was when the dialog was shown. */
    modelData: string;
    /** What the revert button puts back. */
    receivedModel: string;
    canSave: boolean;
    onSave: (modelData: string) => void;
    onClose: () => void;
}

/**
 * The floor plan editor's import/export dialog (`ImportExportDialog`, `floor_plan_export_import`):
 * the map as text in `data`, to copy out of or paste into. `data` is `multiline` without
 * `word_wrap`, so every row of the map stays one line.
 *
 * Its save is not the editor's: as in Flash, it sends the text with the entry point and the two
 * thicknesses but no fixed wall height, so the room keeps the one it had. The typed text is never
 * written back into the editor; the server's fresh `FloorHeightMapMessage` becomes the map.
 */
export const FloorPlanImportExportView = ({ modelData, receivedModel, canSave, onSave, onClose }: FloorPlanImportExportViewProps) => {
    const [ value, setValue ] = useState(modelData);

    return (
        <TemplateWindow
            id="habbo-window-manager-com/floor_plan_export_import_xml"
            frame={{ id: 'floor-plan-import-export', centered: true, onClose }}
            bindings={{
                data: { caption: value, onChange: setValue },
                revert: { onPointerTap: () => setValue(receivedModel) },
                // Only with Builder's Club time left, or `hasSecurity(4)`.
                save: { disabled: !canSave, onPointerTap: () => onSave(value) },
            }}
        />
    );
};
