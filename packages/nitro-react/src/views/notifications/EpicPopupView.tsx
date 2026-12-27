import { TemplateWindow, useTemplateFrame } from '#base/theme';

/** A centred popup showing the packet's picture (`HabboEpicPopupView`, `epic_popup_frame_xml`). */
const TEMPLATE = 'habbo-friend-bar-com/epic_popup_frame_xml';

export interface EpicPopupViewProps {
    imageUri: string;
    onClose: () => void;
}

export const EpicPopupView = ({ imageUri, onClose }: EpicPopupViewProps) => {
    const frame = useTemplateFrame({ id: 'epic_popup_frame', centered: true, rememberPosition: false, onClose });

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            bindings={{
                content_static_bitmap: { asset: imageUri },
                close_button: { onPointerTap: onClose },
            }}
        />
    );
};
