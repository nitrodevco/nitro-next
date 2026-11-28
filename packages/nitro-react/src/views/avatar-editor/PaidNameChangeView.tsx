/**
 * Build 116's paid name change window - `UnknownClass_865deb.open` and `refresh`:
 * `habbo-avatar-editor-com/avatar_editor_paid_name_change`, centred, under
 * `avatareditor.name.change.title`. What its buttons do is `paidNameChangeCommands`.
 *
 * - `new_name` holds the user's name as the window opens, at most `register.name.max_length` (15)
 *   long; typing drops a check and the message (`editPaidNameChangeName`).
 * - `price` is the offer's price (`paidNameChangePrice`); `name_status` the last message, or else
 *   why a change is blocked (`paidNameChangeBlockReason`).
 * - `check_name`, `purchase_name`, `reserved_names` and `free_name` are enabled as `refresh`
 *   enables them (`paidNameChangeControls`), and `available_icon` shows a checked name.
 * - `reserved_names` lists the reserved names, or `avatareditor.name.no_reservations`, back on
 *   its first entry each time a list arrives (`unk_a5dbb2`); `free_name` releases the one it shows.
 */
import { useState } from 'react';

import { checkPaidNameChangeName, closePaidNameChange, confirmPaidNameChange, editPaidNameChangeName, releaseReservedName } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useIsWindowVisible, useTranslation } from '#base/context/system';
import { PAID_NAME_CHANGE_FRAME_ID, useOwnHasClub, useUserStore } from '#base/context/user';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { configReader, PAID_NAME_CHANGE_MAX_LENGTH, PAID_NAME_CHANGE_MAX_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH, PAID_NAME_CHANGE_MIN_LENGTH_KEY, paidNameChangeBlockReason, paidNameChangeControls, paidNameChangePrice } from '#base/utils';

export const PaidNameChangeView = () => (useIsWindowVisible('paid_name_change') ? <PaidNameChangeWindow /> : null);

const PaidNameChangeWindow = () => {
    const offer = useUserStore(x => x.paidNameChangeOffer);
    const reservedNames = useUserStore(x => x.reservedNames);
    const state = useUserStore(x => x.paidNameChangeState);
    const message = useUserStore(x => x.paidNameChangeMessage);
    const input = useUserStore(x => x.paidNameChangeInput);
    const hasClub = useOwnHasClub();
    const config = useConfigData();
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const frame = useTemplateFrame({ id: PAID_NAME_CHANGE_FRAME_ID, centered: true, rememberPosition: false, onClose: closePaidNameChange });
    // `unk_842f4d.selection`: the menu's entry, back to the first as the window opens and as each list arrives.
    const [ selection, setSelection ] = useState({ names: reservedNames, index: 0 });

    if (selection.names !== reservedNames) setSelection({ names: reservedNames, index: 0 });

    const selected = (selection.names === reservedNames) ? selection.index : 0;
    const { configInteger, configString } = configReader(config);
    const blockReason = paidNameChangeBlockReason(offer, hasClub, reservedNames.length, t);
    const controls = paidNameChangeControls(state.kind, blockReason !== '', reservedNames.length, input.trim().length, configInteger(PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH));
    // `getActivityPointName`: the text of the key `activitypoint.name.<type>` names.
    const pointsKey = offer ? configString(`activitypoint.name.${offer.activityPointType}`) : '';

    return (
        <TemplateWindow
            id="habbo-avatar-editor-com/avatar_editor_paid_name_change"
            frame={frame}
            bindings={{
                '': { caption: t('avatareditor.name.change.title', 'Change username') },
                new_name: {
                    caption: input,
                    maxChars: configInteger(PAID_NAME_CHANGE_MAX_LENGTH_KEY, PAID_NAME_CHANGE_MAX_LENGTH),
                    disabled: !controls.nameEnabled,
                    onChange: editPaidNameChangeName,
                },
                available_icon: { visible: controls.checked },
                price: { caption: paidNameChangePrice(offer, t(pointsKey, pointsKey), t) },
                name_status: { caption: message || blockReason },
                check_name: { caption: t('tutorial.name_change.check', 'Check name'), disabled: !controls.checkEnabled, onPointerTap: () => checkPaidNameChangeName(send) },
                purchase_name: { caption: t('generic.confirm', 'Confirm'), disabled: !controls.checked, onPointerTap: () => confirmPaidNameChange(send) },
                reserved_names_label: { caption: t('avatareditor.name.reserved_names', 'Reserved names') },
                reserved_names: {
                    options: reservedNames.length ? reservedNames.map(reserved => reserved.name) : [ t('avatareditor.name.no_reservations', 'No reserved names') ],
                    selection: selected,
                    disabled: !controls.releaseEnabled,
                    onSelect: index => setSelection({ names: reservedNames, index }),
                },
                free_name: { caption: t('avatareditor.name.release', 'Release name'), disabled: !controls.releaseEnabled, onPointerTap: () => releaseReservedName(send, reservedNames[selected]) },
            }}
        />
    );
};
