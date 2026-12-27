import { TemplateWindow } from '#base/theme';

/**
 * The lock confirmation (`lock_confirm_xml`). Sealing a lock takes both people, so each is asked in
 * turn. The close and cancel buttons answer no.
 */
export interface FurnitureLockConfirmViewProps {
    /** `FriendFurniStartConfirmationMessage.isOwner`: only the owner is shown the lock and the other's answer. */
    isOwner: boolean;
    /** Set once the other half has agreed and the lock is only waiting on you. */
    otherLocked: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export const FurnitureLockConfirmView = ({ isOwner, otherLocked, onConfirm, onCancel }: FurnitureLockConfirmViewProps) => (
    <TemplateWindow
        id="habbo-room-ui-com/lock_confirm_xml"
        frame={{ id: 'lock_confirm', centered: true, rememberPosition: false, onClose: onCancel }}
        bindings={{
            lock: { asset: `\${image.library.url}furniextras/${otherLocked ? 'locked_image' : 'unlocked_image'}.png` },
            message: { visible: !isOwner || otherLocked },
            cancel_button: { onPointerTap: onCancel },
            confirm_button: { onPointerTap: onConfirm },
        }}
        arrange={({ find }) => {
            if (!isOwner) find('other_locked_container')?.setHeight(0);
        }}
    />
);
