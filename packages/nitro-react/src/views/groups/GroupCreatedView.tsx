/**
 * The welcome window a new group opens with (`group_created_window`). Both the close button and
 * `ok_button` close it and ask for the group's details, which opens the details window.
 */
import { TemplateWindow, useTemplateFrame } from '#base/theme';

export interface GroupCreatedViewProps {
    onClose: () => void;
}

export const GroupCreatedView = ({ onClose }: GroupCreatedViewProps) => {
    const frame = useTemplateFrame({ id: 'group_created_window', centered: true, rememberPosition: false, onClose });

    return (
        <TemplateWindow
            id="habbo-groups-com/group_created_window"
            frame={frame}
            bindings={{ ok_button: { onPointerTap: onClose } }}
        />
    );
};
