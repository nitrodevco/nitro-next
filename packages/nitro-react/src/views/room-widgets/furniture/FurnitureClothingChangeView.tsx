import { TemplateWindow } from '#base/theme';

/**
 * Which of the booth's two outfits to dress (`boygirl` layout). A clothing booth holds one look for
 * each gender, so this is asked before the avatar editor opens.
 */
export interface FurnitureClothingChangeViewProps {
    onSelectGender: (isMale: boolean) => void;
    onClose: () => void;
}

export const FurnitureClothingChangeView = ({ onSelectGender, onClose }: FurnitureClothingChangeViewProps) => (
    <TemplateWindow
        id="habbo-room-ui-com/boygirl"
        frame={{ id: 'furniture-clothing-change', centered: true, rememberPosition: false, onClose }}
        bindings={{
            Boy: { onPointerTap: () => onSelectGender(true) },
            Girl: { onPointerTap: () => onSelectGender(false) },
        }}
    />
);
