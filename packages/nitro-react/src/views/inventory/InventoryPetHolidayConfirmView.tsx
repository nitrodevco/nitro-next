import { closeInventoryPetHolidayConfirm, confirmInventoryPetHoliday } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useInventoryStore } from '#base/context/inventory';
import { LayoutImage, ModalDialog, TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';

export const INVENTORY_PET_HOLIDAY_CONFIRM_TEMPLATE = 'habbo-inventory-com/pet_holiday_confirm_xml';

/** The frame grows until `ok` is this far under the message or the icon. */
const BUTTON_MARGIN = 12;

const HOLIDAY_ICON = LayoutImage('habbo-inventory-com/notif_image_pet_holiday_100.png');

const arrange = ({ find, root }: TemplateWindows) => {
    const window = root();
    const message = find('message');
    const icon = find('holiday_icon');
    const ok = find('ok');

    if (!window || !message || !icon || !ok) return;

    window.setHeight(window.height + Math.max(message.y + message.height, icon.y + icon.height) + BUTTON_MARGIN - ok.y);
};

/**
 * The confirmation before a pet is sent on holiday, a modal dialog (`pet_holiday_confirm_xml`). The
 * frame grows until its buttons stand 12 under the message or the icon, whichever is lower.
 *
 * Drawn while the inventory store holds one, and only once its layout is in. It is mounted beside
 * the inventory window, not in the pets page's template: Flash's dialog outlives the window, and a
 * window nested in a template's binding draws through that template's layers, inside the inventory's
 * clip and under the modal backdrop.
 */
export const InventoryPetHolidayConfirmView = () => {
    const confirm = useInventoryStore(x => x.petHolidayConfirm);

    if (!confirm) return null;

    return (
        <HolidayConfirmDialog
            caption={confirm.caption}
            message={confirm.message}
        />
    );
};

const HolidayConfirmDialog = ({ caption, message }: { caption: string; message: string }) => {
    const { send } = useWebSocketContext();
    // Asked for here, not in the view above, which is mounted for good: the library is the inventory's, 1.5 MB.
    const template = useTemplate(INVENTORY_PET_HOLIDAY_CONFIRM_TEMPLATE);
    const onCancel = closeInventoryPetHolidayConfirm;
    const frame = useTemplateFrame({ id: 'pet_holiday_confirm', modal: true, rememberPosition: false, onClose: onCancel });

    if (!template) return null;

    return (
        <ModalDialog>
            <TemplateWindow
                id={INVENTORY_PET_HOLIDAY_CONFIRM_TEMPLATE}
                frame={frame}
                arrange={arrange}
                bindings={{
                    '': { caption },
                    message: { caption: message },
                    holiday_icon: { asset: HOLIDAY_ICON },
                    cancel: { onPointerTap: onCancel },
                    ok: { onPointerTap: () => confirmInventoryPetHoliday(send) },
                }}
            />
        </ModalDialog>
    );
};
