/**
 * Build 128's paid name change - the methods of its controller `_unmatched/UnknownClass_b2d590`
 * (`HabboAvatarEditorManager.initComponent` makes it): opening and closing the window, the field's
 * edits, turning between the name form and the reserved names (`unk_08653d`), checking a name
 * (`checkName`) and hearing the answer (`unk_835799`), the change with its confirmation (`unk_686dc4`)
 * and its result (`unk_ed8c84`), releasing a reserved name with its confirmation (`unk_22cddb`) and
 * the list that ends it - and what `refresh` does to the state: a change blocked meanwhile drops a
 * check under way or done, and the confirmation of a checked name.
 *
 * Build 128 refreshes on the purse's updates while the window is up (`PurseUpdateEvent`) and on
 * every `UserRightsMessageEvent`, as well as on its own packets; the offer, the reserved names, the
 * club and the purse are all the user store's here, so the window open watches that store.
 *
 * The confirmation up is this module's, as it is the controller's own field; the offer, the reserved
 * names and the window's state are `UserPaidNameChangeSlice`'s. The window is
 * `views/avatar-editor/PaidNameChangeView`; the own profile's `change_own_name`
 * (`avatareditor/namechange`) opens it. Build 128 also refuses to check or send without a
 * connection; the port's `send` says nothing of that, so a request is taken as sent.
 */
import { ClubLevelEnum } from '@nitrodevco/nitro-api';
import { CheckUserNameComposer, GetExtendedProfileComposer, InfoRetrieveComposer, IPaidNameChangeOffer, IReservedName, PurchaseNameChangeComposer, ReleaseReservedNameComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configInteger, configString, systemStore, translate } from '#base/context/system';
import { getPaidNameChangeRequirements, isPaidNameChangeNameAvailable, PAID_NAME_CHANGE_CHECK_RESULT, PAID_NAME_CHANGE_FRAME_ID, PaidNameChangeState, userStore } from '#base/context/user';
import { PAID_NAME_CHANGE_MIN_LENGTH, PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_RESULT } from '#base/utils';

const IDLE: PaidNameChangeState = { kind: 'idle' };

/** The activity point type `price` calls "Diamonds" when the catalogue has no name for it, and `costs` shows with `currency_icon`. */
export const PAID_NAME_CHANGE_DIAMONDS_TYPE = 5;

/** Build 128's `localize(key, fallback, ...params)`: a text key, its English, and the parameters it fills. */
export type PaidNameChangeLocalizer = (key: string, fallback: string, parameters?: Record<string, string>) => string;

/**
 * Build 128's `localize`: the English for a key the hotel's texts do not have - not the key itself,
 * as a key with parameters would otherwise read - and for a text that comes back as its own key or
 * `${key}`; else the hotel's text with the parameters filled.
 */
export const createPaidNameChangeLocalizer = (localizations: Readonly<Record<string, string>>, getText: (key: string, fallback: string, parameters?: Record<string, string>) => string): PaidNameChangeLocalizer => (key, fallback, parameters) => {
    if (localizations[key] === undefined) return fallback;

    const text = getText(key, fallback, parameters);

    return (text && (text !== key) && (text !== `\${${key}}`)) ? text : fallback;
};

/** What a change costs, as `refresh` and the confirmation word it. */
export interface PaidNameChangePrice {
    /** `unk_368e6a`: "n Credits", or empty when it costs none. */
    credits: string;
    /** `unk_ba4dad`: "n <activity points>", or empty when it costs none. */
    points: string;
    /** `price`: both, joined with " + ", or free. */
    total: string;
}

/**
 * `unk_368e6a`, `unk_ba4dad` and `price`: the activity points by the catalogue's name for their type
 * (`activityPointName`, `getActivityPointName`), else "Diamonds" for type 5 and "points" for any other.
 */
export const getPaidNameChangePrice = (offer: IPaidNameChangeOffer | null, activityPointName: string, localize: PaidNameChangeLocalizer): PaidNameChangePrice => {
    const credits = (offer && (offer.credits > 0)) ? `${offer.credits} ${localize('purse_coins', 'Credits')}` : '';
    const pointsName = activityPointName || ((offer?.activityPointType === PAID_NAME_CHANGE_DIAMONDS_TYPE) ? localize('achievements.activitypoint.5', 'Diamonds') : localize('avatareditor.name.points', 'points'));
    const points = (offer && (offer.activityPoints > 0)) ? `${offer.activityPoints} ${pointsName}` : '';

    return { credits, points, total: [ credits, points ].filter(Boolean).join(' + ') || localize('catalog.purchase.price.none', 'Free!') };
};

/** `unk_ef8f99`: the confirmation while it is up; there is one at a time. */
let confirmId: number | undefined;

/** The window's watch on the user store, while it is open. */
let unwatch: (() => void) | undefined;

/** `localize`, over the texts as they are now. */
const localize: PaidNameChangeLocalizer = (key, fallback, parameters) => createPaidNameChangeLocalizer(systemStore.getState().localizations, translate)(key, fallback, parameters);

/** `_window != null`. */
const isPaidNameChangeOpen = () => !!systemStore.getState().visibleWindows.paid_name_change;

/** `idle` or `checked`: nothing sent that waits for its answer. */
const isPaidNameChangeIdle = (state: PaidNameChangeState) => (state.kind === 'idle') || (state.kind === 'checked');

/** `requirements`, over what the store holds now. */
const requirements = () => {
    const { paidNameChangeOffer, reservedNames, clubLevel, credits, activityPoints } = userStore.getState();

    return getPaidNameChangeRequirements(paidNameChangeOffer, reservedNames?.length ?? null, clubLevel >= ClubLevelEnum.Club, { credits, activityPoints });
};

/** `price`, the activity points by `getActivityPointName`: the text of the key `activitypoint.name.<type>` names. */
const price = () => {
    const offer = userStore.getState().paidNameChangeOffer;
    const nameKey = offer ? configString(`activitypoint.name.${offer.activityPointType}`) : '';

    return getPaidNameChangePrice(offer, translate(nameKey, nameKey), localize).total;
};

/** `unk_27657d`: why the server refused a checked name. */
const checkFailureText = (resultCode: number) => {
    switch (resultCode) {
        case PAID_NAME_CHANGE_CHECK_RESULT.TooShort:
        case PAID_NAME_CHANGE_CHECK_RESULT.InvalidFormat:
            return localize('login.create_avatar.choose_name.name_too_short', 'Sorry, the name you picked is too short.');
        case PAID_NAME_CHANGE_CHECK_RESULT.TooLong:
            return localize('login.create_avatar.choose_name.name_too_long', 'Sorry, the name you picked is too long.');
        case PAID_NAME_CHANGE_CHECK_RESULT.Invalid:
            return localize('login.create_avatar.choose_name.invalid_name', 'Sorry, the name you picked cannot be used.');
        case PAID_NAME_CHANGE_CHECK_RESULT.InUse:
            return localize('login.create_avatar.choose_name.name_already_in_use', 'Sorry, the name you picked is already in use.');
        case PAID_NAME_CHANGE_CHECK_RESULT.ChangeNotAllowed:
            return localize('login.create_avatar.choose_name.change_not_allowed', 'The hotel does not allow a username change on this account.');
        default:
            return localize('help.tutorial.name.merge_hotel.down', 'We\'re currently having technical problems verifying new Habbo names. Please try again in a few minutes!');
    }
};

/** `confirm`: a modal confirmation under the window's title, unless one is up already; `onOk` runs on its OK. */
const confirmPaidNameChangeStep = (message: string, onOk: () => void) => {
    if (confirmId !== undefined) return;

    confirmId = systemStore.getState().showConfirm(localize('tutorial.name_change.title.main', 'Change your name'), message, onOk, {
        modal: true,
        onClose: () => {
            confirmId = undefined;
        },
    });
};

/** `unk_ef8f99?.dispose()`. */
const closeConfirmation = () => {
    if (confirmId !== undefined) systemStore.getState().closeDialog(confirmId);

    confirmId = undefined;
};

/**
 * `refresh`, for what it does to the state: with a change blocked, the confirmation of a checked name
 * goes (unless the reserved names show, where a release may be confirming), and a check under way or
 * done is dropped with its message.
 */
const refreshPaidNameChange = () => {
    if (!isPaidNameChangeOpen() || (requirements().blocker === undefined)) return;

    const { paidNameChangeState, paidNameChangeReservations, updatePaidNameChange } = userStore.getState();

    if ((paidNameChangeState.kind === 'checked') && !paidNameChangeReservations) closeConfirmation();

    if ((paidNameChangeState.kind === 'checking') || (paidNameChangeState.kind === 'checked')) updatePaidNameChange({ paidNameChangeState: IDLE, paidNameChangeMessage: '' });
};

/**
 * `open`: the window up already comes to the front; otherwise it opens centred on the name form with
 * `new_name` empty, and is refreshed as what it reads changes until it closes. It opens with or
 * without an offer - without one it says changes are unavailable.
 */
export const openPaidNameChange = () => {
    const { visibleWindows, showWindow, bringWindowToFront } = systemStore.getState();

    if (visibleWindows.paid_name_change) {
        bringWindowToFront(PAID_NAME_CHANGE_FRAME_ID);

        return;
    }

    userStore.getState().updatePaidNameChange({ paidNameChangeInput: '', paidNameChangeReservations: false });
    showWindow('paid_name_change');

    unwatch?.();
    unwatch = userStore.subscribe(refreshPaidNameChange);
    refreshPaidNameChange();
};

/**
 * `close`: the watch, the confirmation and the window go, back on the name form for the next
 * opening, and - unless a change or a release is under way, which is still answered - the state and
 * the message with them.
 */
export const closePaidNameChange = () => {
    unwatch?.();
    unwatch = undefined;
    closeConfirmation();
    systemStore.getState().hideWindow('paid_name_change');

    const { paidNameChangeState, updatePaidNameChange } = userStore.getState();
    const answered = (paidNameChangeState.kind !== 'purchasing') && (paidNameChangeState.kind !== 'releasing');

    updatePaidNameChange({ paidNameChangeReservations: false, ...(answered && { paidNameChangeState: IDLE, paidNameChangeMessage: '' }) });
};

/** `onWindowEvent`'s `WE_CHANGE` on `new_name`: the field holds what was typed, a check is dropped and the message goes. */
export const editPaidNameChangeName = (text: string) => {
    const { paidNameChangeState, updatePaidNameChange } = userStore.getState();

    updatePaidNameChange({
        paidNameChangeInput: text,
        paidNameChangeMessage: '',
        ...((paidNameChangeState.kind === 'checked') && { paidNameChangeState: IDLE }),
    });
};

/** `unk_08653d`: the reserved names (`manage_reserved`, `show_reserved`), or the name form again (`back_reservations`). */
export const showPaidNameChangeReservations = (shown: boolean) => userStore.getState().updatePaidNameChange({ paidNameChangeReservations: shown });

/**
 * `checkName`: with nothing waiting and nothing blocking a change, the trimmed name - at least
 * `register.name.min_length` long - is asked about, unless it is the user's own name exactly.
 */
export const checkPaidNameChangeName = (send: Send) => {
    const { paidNameChangeState, paidNameChangeInput, name: userName, updatePaidNameChange } = userStore.getState();

    if (!isPaidNameChangeIdle(paidNameChangeState) || (requirements().blocker !== undefined)) return;

    const name = paidNameChangeInput.trim();

    if (name.length < configInteger(PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH)) return;

    if (name === userName) {
        updatePaidNameChange({ paidNameChangeMessage: localize('hotel_merge.name_change.current', `Your current name is ${name}`, { name }) });

        return;
    }

    updatePaidNameChange({ paidNameChangeState: { kind: 'checking', name }, paidNameChangeMessage: localize('help.tutorial.name.wait_while_checking', 'Checking username…') });
    send(new CheckUserNameComposer({ name }));
};

/**
 * `unk_835799`: the answer to the window's check, for the name asked about (case aside). An
 * available name (`isPaidNameChangeNameAvailable`) goes into the field in the answer's spelling and
 * is checked - while the window is up; one closed meanwhile is left unchecked. A refused one says why.
 */
export const onPaidNameChangeNameChecked = (resultCode: number, name: string) => {
    const { paidNameChangeState, reservedNames, name: userName, updatePaidNameChange } = userStore.getState();

    if ((paidNameChangeState.kind !== 'checking') || (paidNameChangeState.name.toLowerCase() !== name.toLowerCase())) return;

    const available = isPaidNameChangeNameAvailable(resultCode, name, reservedNames, userName);
    const open = isPaidNameChangeOpen();

    updatePaidNameChange({
        ...((available && open) && { paidNameChangeInput: name }),
        paidNameChangeState: (available && open) ? { kind: 'checked', name } : IDLE,
        paidNameChangeMessage: available ? localize('help.tutorial.name.available', `Habbo name ${name} is free, so you can get it.`, { name }) : checkFailureText(resultCode),
    });
};

/**
 * `unk_686dc4`: the checked name, while the field still holds it (case aside) and nothing blocks a
 * change, is confirmed with its price; the OK - for the same check, at the same price, still
 * unblocked - sends the change.
 */
export const confirmPaidNameChange = (send: Send) => {
    const { paidNameChangeState, paidNameChangeInput } = userStore.getState();

    if ((paidNameChangeState.kind !== 'checked') || (requirements().blocker !== undefined)) return;

    const { name } = paidNameChangeState;

    if (paidNameChangeInput.trim().toLowerCase() !== name.toLowerCase()) return;

    const quoted = price();
    const message = [
        localize('profile.namechange.beforepurchase01', 'Are you sure you want to change your name?'),
        `${localize('profile.namechange.beforepurchase02', 'Your new name will be:')} ${name}`,
        `${localize('catalog.purchase.confirmation.dialog.cost', 'Price:')} ${quoted}`,
    ].join('\n');

    confirmPaidNameChangeStep(message, () => {
        const { paidNameChangeState: current, updatePaidNameChange } = userStore.getState();

        if ((current.kind !== 'checked') || (current.name !== name) || (price() !== quoted) || (requirements().blocker !== undefined)) return;

        updatePaidNameChange({ paidNameChangeState: { kind: 'purchasing' }, paidNameChangeMessage: localize('generic.processing.purchase', 'Processing purchase') });
        send(new PurchaseNameChangeComposer({ name }));
    });
};

/**
 * `unk_22cddb`: the reserved name of the row's `free_name`, by its id, with nothing waiting, is
 * confirmed; the OK - for a name the list still holds - sends the release, which the next list ends
 * (`onReservedNames`).
 */
export const releaseReservedName = (send: Send, reservedNameId: number) => {
    const { paidNameChangeState, reservedNames } = userStore.getState();

    if (!isPaidNameChangeIdle(paidNameChangeState)) return;

    const reservedName = reservedNames?.find(reserved => reserved.id === reservedNameId);

    if (!reservedName) return;

    const message = [ localize('profile.notification.freeupname', 'Are you sure you want to free up this name for other Habbos to use?'), reservedName.name ].join('\n');

    confirmPaidNameChangeStep(message, () => {
        const { reservedNames: current, updatePaidNameChange } = userStore.getState();

        if (!current?.includes(reservedName)) return;

        updatePaidNameChange({ paidNameChangeState: { kind: 'releasing' }, paidNameChangeMessage: '' });
        send(new ReleaseReservedNameComposer({ reservedNameId: reservedName.id }));
    });
};

/** The reserved names listener: the list as it arrives (the window's rows follow it), and a release under way is over. */
export const onReservedNames = (reservedNames: IReservedName[]) => {
    const { paidNameChangeState, setReservedNames, updatePaidNameChange } = userStore.getState();

    setReservedNames(reservedNames);

    if (paidNameChangeState.kind === 'releasing') updatePaidNameChange({ paidNameChangeState: IDLE });
};

/**
 * `unk_ed8c84`, for a change under way only: a success closes the window and asks for the user object
 * again and for the user's own profile (`InfoRetrieve`, `GetExtendedProfile(own id, false)`); anything
 * else says why in the window - a name in use or reserved is taken, anything else went wrong.
 */
export const onPaidNameChangeResult = (send: Send, result: number) => {
    const { paidNameChangeState, updatePaidNameChange } = userStore.getState();

    if (paidNameChangeState.kind !== 'purchasing') return;

    updatePaidNameChange({ paidNameChangeState: IDLE });

    if (result === PAID_NAME_CHANGE_RESULT.Success) {
        closePaidNameChange();
        updatePaidNameChange({ paidNameChangeMessage: '' });
        send(new InfoRetrieveComposer({}));
        send(new GetExtendedProfileComposer({ userId: userStore.getState().userId, openProfile: false }));

        return;
    }

    const taken = (result === PAID_NAME_CHANGE_RESULT.NameInUse) || (result === PAID_NAME_CHANGE_RESULT.NameReserved);

    updatePaidNameChange({
        paidNameChangeMessage: taken
            ? localize('login.create_avatar.choose_name.name_already_in_use', 'Sorry, the name you picked is already in use.')
            : localize('profile.namechange.beforepurchase04', 'Something went wrong when changing your name. Please try again later. You didn\'t lose any credits or diamonds.'),
    });
};
