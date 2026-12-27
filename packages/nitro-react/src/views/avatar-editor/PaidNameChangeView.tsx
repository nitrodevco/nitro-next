/**
 * The paid name change window (`avatar_editor_paid_name_change`). What its buttons do is
 * `paidNameChangeCommands`; the own profile's `change_own_name` opens it. A text the hotel lacks
 * falls back on the English passed for it.
 *
 * It shows one of three faces, with the preview (`PaidNameChangePreview`) beside all but the last:
 * - the name form, while nothing blocks a change or what it needs is still to arrive: the name is
 *   checked (`check_name`), then reviewed (`purchase_name`);
 * - the requirements, while a change is blocked;
 * - the reserved names, from `manage_reserved` or `show_reserved` until `back_reservations`.
 *
 * The preview's name is the trimmed field, or the user's own while it is empty or a change is
 * blocked. It is said as the room's chat bubble in the user's chat style (the normal style where
 * `custom.chat.styles.enabled` is off) unless the user is spectating a room, else it is in
 * `name_balloon`. Habbo's JavaScript client also takes a chat style picked in the chat input and not
 * sent yet, which the chat input keeps to itself here, and the normal style in a game session, which
 * the port has none of.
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

/** The window's width with the requirements panel, and with either other face. */
const REQUIREMENTS_WIDTH = 500;
const FORM_WIDTH = 480;

/** The window is this much taller than the reserved names face. */
const RESERVATIONS_CHROME = 50;
const RESERVATIONS_HEIGHT = 220;

/** `costs` in the funds row. */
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
    // The name rules tip when up, pointing at `name_rules` where it was pressed.
    const [ tip, setTip ] = useState<GlobalRect | null>(null);
    const tipGuard = useReopenGuard();
    // Moving the window hides the rules.
    const frame = useTemplateFrame({ id: PAID_NAME_CHANGE_FRAME_ID, centered: true, rememberPosition: false, onClose: closePaidNameChange, onPositionChange: () => setTip(null) });
    const localize = useMemo(() => createPaidNameChangeLocalizer(localizations, t), [ localizations, t ]);
    const styleId = customChatStyles ? preferredChatStyle : CHAT_STYLE_DEFAULT_ID;
    const chatStyle = useChatStyle(styleId);
    // No bubble for a spectator; outside a room there is one too.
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
    // The requirements show while something that has arrived blocks a change, unless the reserved
    // names show.
    const notice = (!reservations && blocked && !loading) ? blocker : undefined;
    const formShown = !notice && !reservations;
    const controls = paidNameChangeControls(state.kind, blocked, reservedCount, input.trim().length, minLength);
    // The text of the key `activitypoint.name.<type>` names.
    const pointsKey = offer ? configString(`activitypoint.name.${offer.activityPointType}`) : '';
    const price = getPaidNameChangePrice(offer, t(pointsKey, pointsKey), localize);
    const instructions = paidNameChangeInstructions(localize, minLength, maxLength, configString('register.allowed.characters'));
    const rulesTitle = localize('avatareditor.name.rules', 'Name rules');
    const reservedNamesCaption = localize('avatareditor.name.reserved_names', 'Reserved names');
    // None while a change is blocked; the preview falls back on the user's own.
    const previewName = (blocked ? '' : input.trim()) || userName;
    const costBindings = paidNameChangeCostBindings(offer, price);
    const requirementBindings = paidNameChangeRequirementBindings(requirements, offer, reservedCount, price.total, localize);

    // A blocked change hides the rules.
    if (tip && blocked) setTip(null);

    const hideTip = () => {
        tipGuard.markClosed();
        setTip(null);
    };

    // Shows the rules, or hides them when up. A press that has just hidden them from outside leaves
    // them hidden.
    const toggleTip = (anchor: GlobalRect) => {
        if (tipGuard.justClosed()) return;

        setTip(tip ? null : anchor);
    };

    // The rules go, and the window turns to the reserved names or back.
    const showReservations = (shown: boolean) => {
        setTip(null);
        showPaidNameChangeReservations(shown);
    };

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
