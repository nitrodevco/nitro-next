/**
 * Build 128's paid name change window - `_unmatched/UnknownClass_b2d590.open` and `refresh`:
 * `habbo-avatar-editor-com/avatar_editor_paid_name_change`, centred, under
 * `tutorial.name_change.title.main`, every text through build 128's `localize` (the English it
 * passes for a key the hotel lacks). What its buttons do is `paidNameChangeCommands`; the own
 * profile's `change_own_name` opens it.
 *
 * It shows one of three faces, beside the preview (`PaidNameChangePreview`) on all but the last:
 *
 * - the name form, while nothing blocks a change or what it needs is still to arrive: `new_name`
 *   starts empty under "Currently <name>", at most `register.name.max_length` long, and `name_rules`
 *   opens the rules as a tip (`PaidNameChangeRulesTip`, `showInstructions`); `costs` shows the price,
 *   `name_status` the message, else that the requirements are being checked or the cooldown; the
 *   name is checked (`check_name`), then reviewed (`purchase_name`, `available_icon`) - enabled as
 *   `refresh` enables them (`paidNameChangeControls`). The window is 480 wide and grows with the
 *   status (`paidNameChangeWindow`).
 * - the requirements, 500 wide, while a change is blocked (`paidNameChangeRequirementsPanel`), the
 *   funds row showing `costs`.
 * - the reserved names, from `manage_reserved` or `show_reserved` until `back_reservations`
 *   (`paidNameChangeReservationsList`), each with its `free_name`.
 *
 * The preview's name is the trimmed field - the user's own while it is empty or a change is blocked -
 * as the room's chat bubble in the user's chat style (`RoomUI.unk_040816`: the normal style where
 * `custom.chat.styles.enabled` is off) unless the user is spectating a room - from build 136 outside
 * a room too, with their own figure - else in `name_balloon`. Build 128 also takes a chat style picked in the chat input and not sent yet
 * (`ChatStyleSelector.unk_b0dd5e`), which the chat input keeps to itself here, and the normal style in
 * a game session, which the port has none of.
 */
import { CHAT_STYLE_DEFAULT_ID } from '@nitrodevco/nitro-theme/chat';
import { useMemo, useState } from 'react';

import { checkPaidNameChangeName, closePaidNameChange, confirmPaidNameChange, createPaidNameChangeLocalizer, editPaidNameChangeName, getPaidNameChangePrice, releaseReservedName, showPaidNameChangeReservations } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoom, useRoomIsSpectating } from '#base/context/room';
import { useConfigBoolean, useConfigData, useIsWindowVisible, useSystemStore, useTranslation } from '#base/context/system';
import { getPaidNameChangeRequirements, PAID_NAME_CHANGE_FRAME_ID, useOwnHasClub, useUserStore } from '#base/context/user';
import { useChatStyle, useReopenGuard } from '#base/hooks';
import { Box, getGlobalRect, GlobalRect, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';
import { configReader, PAID_NAME_CHANGE_MAX_LENGTH, PAID_NAME_CHANGE_MAX_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH, PAID_NAME_CHANGE_MIN_LENGTH_KEY, paidNameChangeControls } from '#base/utils';

import { PaidNameChangePreviewBubble, PaidNameChangePreviewRoom } from './PaidNameChangePreview';
import { arrangePaidNameChangeRequirements, paidNameChangeRequirementBindings } from './paidNameChangeRequirementsPanel';
import { arrangePaidNameChangeReservations, paidNameChangeReservationBindings, paidNameChangeReservationItems } from './paidNameChangeReservationsList';
import { PaidNameChangeRulesTip } from './PaidNameChangeRulesTip';
import { arrangePaidNameChangeForm, arrangePaidNameChangePreviewName, arrangePaidNameChangeRules, PAID_NAME_CHANGE_TEMPLATE, paidNameChangeCostBindings, paidNameChangeInstructions, paidNameChangeStatusText } from './paidNameChangeWindow';

/** `refresh`: the window's width with the requirements panel, and with either other face. */
const REQUIREMENTS_WIDTH = 500;
const FORM_WIDTH = 480;

/** `refresh`: the window is 50 taller than the reserved names face (`unk_e62586?.height ?? 220`). */
const RESERVATIONS_CHROME = 50;
const RESERVATIONS_HEIGHT = 220;

/** `UnknownClass_d4f944.render`: `costs` in the funds row, 28 in and 1 down. */
const FUNDS_COSTS_LAYOUT = { position: 'absolute', left: 28, top: 1 } as const;

export const PaidNameChangeView = () => (useIsWindowVisible('paid_name_change') ? <PaidNameChangeWindow /> : null);

const PaidNameChangeWindow = () => {
    const offer = useUserStore(x => x.paidNameChangeOffer);
    const reservedNames = useUserStore(x => x.reservedNames);
    const state = useUserStore(x => x.paidNameChangeState);
    const message = useUserStore(x => x.paidNameChangeMessage);
    const input = useUserStore(x => x.paidNameChangeInput);
    const reservations = useUserStore(x => x.paidNameChangeReservations);
    const userName = useUserStore(x => x.name);
    const credits = useUserStore(x => x.credits);
    const activityPoints = useUserStore(x => x.activityPoints);
    const preferredChatStyle = useUserStore(x => x.preferredChatStyle);
    const hasClub = useOwnHasClub();
    const room = useRoom();
    const spectating = useRoomIsSpectating();
    const customChatStyles = useConfigBoolean('custom.chat.styles.enabled');
    const config = useConfigData();
    const localizations = useSystemStore(x => x.localizations);
    const t = useTranslation();
    const { send } = useWebSocketContext();
    // `unk_9b3a8d.visible`: the name rules up, pointing at `name_rules` where it was pressed.
    const [ tip, setTip ] = useState<GlobalRect | null>(null);
    const tipGuard = useReopenGuard();
    // `onWindowEvent`'s `WE_RELOCATED` on the window hides the rules.
    const frame = useTemplateFrame({ id: PAID_NAME_CHANGE_FRAME_ID, centered: true, rememberPosition: false, onClose: closePaidNameChange, onPositionChange: () => setTip(null) });
    const localize = useMemo(() => createPaidNameChangeLocalizer(localizations, t), [ localizations, t ]);
    const styleId = customChatStyles ? preferredChatStyle : CHAT_STYLE_DEFAULT_ID;
    const chatStyle = useChatStyle(styleId);
    // `RoomUI.unk_80cb9a`: none for a spectator - and from build 136 one outside a room too.
    const bubbleShown = (!room || !spectating) && !!chatStyle;

    const { configInteger, configString } = configReader(config);
    const minLength = configInteger(PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH);
    const maxLength = configInteger(PAID_NAME_CHANGE_MAX_LENGTH_KEY, PAID_NAME_CHANGE_MAX_LENGTH);
    const reservedCount = reservedNames?.length ?? 0;
    const limit = offer?.reservedNamesLimit ?? 0;
    const requirements = getPaidNameChangeRequirements(offer, reservedNames?.length ?? null, hasClub, { credits, activityPoints });
    const { blocker } = requirements;
    const blocked = blocker !== undefined;
    const loading = blocker === 'loading';
    // `refresh`: the requirements while a change is blocked by what has arrived, unless the reserved names show.
    const notice = (!reservations && blocked && !loading) ? blocker : undefined;
    const formShown = !notice && !reservations;
    const controls = paidNameChangeControls(state.kind, blocked, reservedCount, input.trim().length, minLength);
    // `getActivityPointName`: the text of the key `activitypoint.name.<type>` names.
    const pointsKey = offer ? configString(`activitypoint.name.${offer.activityPointType}`) : '';
    const price = getPaidNameChangePrice(offer, t(pointsKey, pointsKey), localize);
    const instructions = paidNameChangeInstructions(localize, minLength, maxLength, configString('register.allowed.characters'));
    const rulesTitle = localize('avatareditor.name.rules', 'Name rules');
    const reservedNamesCaption = localize('avatareditor.name.reserved_names', 'Reserved names');
    // `refresh`'s `_preview.name`: none while a change is blocked; the preview falls back on the user's own.
    const previewName = (blocked ? '' : input.trim()) || userName;
    const costBindings = paidNameChangeCostBindings(offer, price);
    const requirementBindings = paidNameChangeRequirementBindings(requirements, offer, reservedCount, price.total, localize);

    // `refresh`'s `unk_4ad008`: a change blocked hides the rules.
    if (tip && blocked) setTip(null);

    const hideTip = () => {
        tipGuard.markClosed();
        setTip(null);
    };

    // `unk_e31886`: the rules shown, or hidden when up - a press that has just hidden them from outside leaves them hidden.
    const toggleTip = (anchor: GlobalRect) => {
        if (tipGuard.justClosed()) return;

        setTip(tip ? null : anchor);
    };

    // `unk_08653d`: the rules go, and the window turns to the reserved names or back.
    const showReservations = (shown: boolean) => {
        setTip(null);
        showPaidNameChangeReservations(shown);
    };

    // `open`'s placing of `name_rules`, the preview's balloon, the reserved names' `render`, then `refresh`'s face.
    const arrange = (windows: TemplateWindows) => {
        const window = windows.root();

        if (!window) return;

        arrangePaidNameChangeRules(windows);

        if (!bubbleShown) arrangePaidNameChangePreviewName(windows);

        const reservationsHeight = arrangePaidNameChangeReservations(windows, reservedCount);

        if (notice) {
            window.setWidth(REQUIREMENTS_WIDTH);
            arrangePaidNameChangeRequirements(windows, window, notice, limit);
        } else if (formShown) {
            window.setWidth(FORM_WIDTH);
            arrangePaidNameChangeForm(windows, window);
        } else {
            window.setWidth(FORM_WIDTH);
            window.setHeight(RESERVATIONS_CHROME + (reservationsHeight ?? RESERVATIONS_HEIGHT));
        }
    };

    return (
        <>
            <TemplateWindow
                id={PAID_NAME_CHANGE_TEMPLATE}
                frame={frame}
                arrange={arrange}
                bindings={{
                    '': { caption: localize('tutorial.name_change.title.main', 'Change your name') },
                    // Kept while the reserved names show, as Flash keeps the hidden previewer and its room.
                    preview: { visible: !reservations, keepMounted: true },
                    avatar_room: { children: <PaidNameChangePreviewRoom /> },
                    name_balloon: { visible: !bubbleShown && (previewName.length > 0) },
                    preview_name: { caption: previewName },
                    chat_balloon: {
                        visible: bubbleShown,
                        children: bubbleShown && (
                            <PaidNameChangePreviewBubble
                                name={previewName}
                                styleId={styleId}
                            />
                        ),
                    },
                    name_form: { visible: formShown },
                    new_name_label: { caption: localize('avatareditor.name.new_habbo_name', 'New Habbo name') },
                    current_name: { caption: localize('avatareditor.name.currently', `Currently ${userName}`, { name: userName }) },
                    new_name: { caption: input, maxChars: maxLength, disabled: !controls.nameEnabled, onChange: editPaidNameChangeName },
                    available_icon: { visible: controls.checked },
                    name_length: { caption: instructions.nameLength },
                    name_rules: { caption: rulesTitle, onPointerTap: event => toggleTip(getGlobalRect(event.currentTarget)) },
                    price_label: { caption: localize('catalog.purchase.confirmation.dialog.cost', 'Price') },
                    ...costBindings,
                    name_status: { caption: paidNameChangeStatusText(loading, message, localize) },
                    show_reserved: { caption: reservedNamesCaption, onPointerTap: () => showReservations(true) },
                    check_name: {
                        caption: localize('avatareditor.name.check_availability', 'Check availability'),
                        visible: !controls.checked,
                        disabled: !controls.checkEnabled,
                        onPointerTap: () => checkPaidNameChangeName(send),
                    },
                    purchase_name: {
                        caption: localize('avatareditor.name.review', 'Review change'),
                        visible: controls.checked,
                        disabled: !controls.checked,
                        onPointerTap: () => confirmPaidNameChange(send),
                    },
                    requirements: { visible: !!notice },
                    ...requirementBindings,
                    requirement_funds: {
                        ...requirementBindings.requirement_funds,
                        children: (
                            <Box layout={FUNDS_COSTS_LAYOUT}>
                                <TemplateWindow
                                    id={PAID_NAME_CHANGE_TEMPLATE}
                                    part="costs"
                                    bindings={costBindings}
                                />
                            </Box>
                        ),
                    },
                    manage_reserved: { ...requirementBindings.manage_reserved, caption: reservedNamesCaption, onPointerTap: () => showReservations(true) },
                    close_requirements: { caption: localize('generic.close', 'Close'), onPointerTap: closePaidNameChange },
                    // Moved onto the desktop as the window opens: never drawn in it.
                    rules_tip: { visible: false },
                    reservations: { visible: reservations },
                    ...paidNameChangeReservationBindings(reservedCount, limit, localize),
                    reserved_names: { items: paidNameChangeReservationItems(reservedNames ?? [], localize('avatareditor.name.release', 'Release name'), controls.releaseEnabled, reservedNameId => releaseReservedName(send, reservedNameId)) },
                    back_reservations: { caption: localize('generic.back', 'Back'), onPointerTap: () => showReservations(false) },
                }}
            />
            {tip && formShown && (
                <PaidNameChangeRulesTip
                    anchor={tip}
                    title={rulesTitle}
                    text={instructions.about}
                    onClose={hideTip}
                />
            )}
        </>
    );
};
