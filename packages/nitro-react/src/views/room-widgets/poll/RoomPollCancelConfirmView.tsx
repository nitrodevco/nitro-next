import { TemplateWindow } from '#base/theme';

export interface RoomPollCancelConfirmViewProps {
    onConfirm: () => void;
    onClose: () => void;
}

export const ROOM_POLL_CANCEL_CONFIRM_FRAME_ID = 'poll_cancel_confirm';

/** Asks before a started poll is given up (`PollContentDialog`, layout `poll_cancel_confirm`). */
export const RoomPollCancelConfirmView = ({ onConfirm, onClose }: RoomPollCancelConfirmViewProps) => (
    <TemplateWindow
        id="habbo-room-ui-com/poll_cancel_confirm"
        frame={{ id: ROOM_POLL_CANCEL_CONFIRM_FRAME_ID, centered: true, rememberPosition: false, onClose }}
        bindings={{
            poll_cancel_confirm_button_cancel: { onPointerTap: onClose },
            poll_cancel_confirm_button_ok: { onPointerTap: onConfirm },
        }}
    />
);
