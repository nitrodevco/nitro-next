/**
 * Build 116's paid name change - the methods of its controller `UnknownClass_865deb`
 * (`HabboAvatarEditorManager.initComponent` makes it): opening and closing the window, the field's
 * edits, checking a name (`checkName`) and hearing the answer (`unk_0586b5`), the change with its
 * confirmation (`unk_2f6e88`) and its result (`unk_399b3d`), releasing a reserved name with its
 * confirmation (`unk_c1806d`) and the list that ends it.
 *
 * The confirmation up is this module's, as it is the controller's own field; the offer, the reserved
 * names and the window's state are `UserPaidNameChangeSlice`'s. The window is
 * `views/avatar-editor/PaidNameChangeView`; the avatar editor's `avatar_name_change` and the own
 * profile's `change_own_name` (`avatareditor/namechange`) open it. Build 116 also refuses to check
 * or send without a connection; the port's `send` says nothing of that, so a request is taken as sent.
 */
import { ClubLevelEnum } from '@nitrodevco/nitro-api';
import { CheckUserNameComposer, GetExtendedProfileComposer, InfoRetrieveComposer, IReservedName, PurchaseNameChangeComposer, ReleaseReservedNameComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configInteger, configString, systemStore, translate as t } from '#base/context/system';
import { PAID_NAME_CHANGE_FRAME_ID, PaidNameChangeState, userStore } from '#base/context/user';
import { isPaidNameChangeNameFree, PAID_NAME_CHANGE_MIN_LENGTH, PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_RESULT, paidNameChangeBlockReason, paidNameChangeFailureText, paidNameChangePrice } from '#base/utils';

const IDLE: PaidNameChangeState = { kind: 'idle' };

/** `unk_ef8f99`: the confirmation while it is up; there is one at a time. */
let confirmId: number | undefined;

/** `_window != null`. */
const isPaidNameChangeOpen = () => !!systemStore.getState().visibleWindows.paid_name_change;

/** `idle` or `checked`: nothing sent that waits for its answer. */
const isPaidNameChangeIdle = (state: PaidNameChangeState) => (state.kind === 'idle') || (state.kind === 'checked');

/** `unk_15af1e`, over what the store holds now. */
const blockReason = () => {
    const { paidNameChangeOffer, clubLevel, reservedNames } = userStore.getState();

    return paidNameChangeBlockReason(paidNameChangeOffer, clubLevel >= ClubLevelEnum.Club, reservedNames.length, t);
};

/** `price`, the activity points by `getActivityPointName`: the text of the key `activitypoint.name.<type>` names. */
const price = () => {
    const offer = userStore.getState().paidNameChangeOffer;
    const nameKey = offer ? configString(`activitypoint.name.${offer.activityPointType}`) : '';

    return paidNameChangePrice(offer, t(nameKey, nameKey), t);
};

/** `confirm`: a modal confirmation under the window's title, unless one is up already; `onOk` runs on its OK. */
const confirmPaidNameChangeStep = (message: string, onOk: () => void) => {
    if (confirmId !== undefined) return;

    confirmId = systemStore.getState().showConfirm(t('avatareditor.name.change.title', 'Change username'), message, onOk, {
        modal: true,
        onClose: () => {
            confirmId = undefined;
        },
    });
};

/**
 * `open`: the window up already comes to the front; otherwise it opens centred with the user's
 * name in `new_name` and the reserved names menu on its first entry. It opens with or without an
 * offer - without one it says changes are unavailable.
 */
export const openPaidNameChange = () => {
    const { visibleWindows, showWindow, bringWindowToFront } = systemStore.getState();

    if (visibleWindows.paid_name_change) {
        bringWindowToFront(PAID_NAME_CHANGE_FRAME_ID);

        return;
    }

    const { name, updatePaidNameChange } = userStore.getState();

    updatePaidNameChange({ paidNameChangeInput: name });
    showWindow('paid_name_change');
};

/**
 * `close`: the confirmation and the window go, and a check with them. The message stays for the
 * next opening, as build 116 keeps it; a change or a release under way is still answered.
 */
export const closePaidNameChange = () => {
    const { closeDialog, hideWindow } = systemStore.getState();

    if (confirmId !== undefined) closeDialog(confirmId);

    confirmId = undefined;
    hideWindow('paid_name_change');

    const { paidNameChangeState, updatePaidNameChange } = userStore.getState();

    if (paidNameChangeState.kind === 'checked') updatePaidNameChange({ paidNameChangeState: IDLE });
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

/**
 * `checkName`: with nothing waiting and nothing blocking a change, the trimmed name - at least
 * `register.name.min_length` long - is asked about, unless it is the user's own name exactly.
 */
export const checkPaidNameChangeName = (send: Send) => {
    const { paidNameChangeState, paidNameChangeInput, name: userName, updatePaidNameChange } = userStore.getState();

    if (!isPaidNameChangeIdle(paidNameChangeState) || (blockReason() !== '')) return;

    const name = paidNameChangeInput.trim();

    if (name.length < configInteger(PAID_NAME_CHANGE_MIN_LENGTH_KEY, PAID_NAME_CHANGE_MIN_LENGTH)) return;

    if (name === userName) {
        updatePaidNameChange({ paidNameChangeMessage: t('avatareditor.name.current', 'This is your current username.') });

        return;
    }

    updatePaidNameChange({ paidNameChangeState: { kind: 'checking', name }, paidNameChangeMessage: t('help.tutorial.name.wait_while_checking', 'Checking username…') });
    send(new CheckUserNameComposer({ name }));
};

/**
 * `unk_0586b5`: the answer to the window's check, for the name asked about (case aside). A free
 * name (`isPaidNameChangeNameFree`) goes into the field in the answer's spelling and is checked -
 * while the window is up; one closed meanwhile is left unchecked.
 */
export const onPaidNameChangeNameChecked = (resultCode: number, name: string) => {
    const { paidNameChangeState, reservedNames, name: userName, updatePaidNameChange } = userStore.getState();

    if ((paidNameChangeState.kind !== 'checking') || (paidNameChangeState.name.toLowerCase() !== name.toLowerCase())) return;

    const free = isPaidNameChangeNameFree(resultCode, name, reservedNames, userName);
    const open = isPaidNameChangeOpen();

    updatePaidNameChange({
        ...((free && open) && { paidNameChangeInput: name }),
        paidNameChangeState: (free && open) ? { kind: 'checked', name } : IDLE,
        paidNameChangeMessage: free ? t('avatareditor.name.available', 'This username is available.') : t('avatareditor.name.invalid', 'This username is unavailable. Try another.'),
    });
};

/**
 * `unk_2f6e88`: the checked name, while the field still holds it (case aside) and nothing blocks a
 * change, is confirmed with its price; the OK - for the same check still - sends the change.
 */
export const confirmPaidNameChange = (send: Send) => {
    const { paidNameChangeState, paidNameChangeInput } = userStore.getState();

    if ((paidNameChangeState.kind !== 'checked') || (blockReason() !== '')) return;

    const { name } = paidNameChangeState;

    if (paidNameChangeInput.trim().toLowerCase() !== name.toLowerCase()) return;

    const message = t('avatareditor.name.purchase_confirm', 'Change your username to %name% for %price%?').replace('%name%', name).replace('%price%', price());

    confirmPaidNameChangeStep(message, () => {
        const { paidNameChangeState: current, updatePaidNameChange } = userStore.getState();

        if ((current.kind !== 'checked') || (current.name !== name)) return;

        updatePaidNameChange({ paidNameChangeState: { kind: 'purchasing' }, paidNameChangeMessage: t('avatareditor.name.purchase_pending', 'Changing username…') });
        send(new PurchaseNameChangeComposer({ name }));
    });
};

/**
 * `unk_c1806d`: the reserved name the menu shows, with nothing waiting, is confirmed; the OK - for
 * a name the list still holds - sends the release, which the next list ends (`onReservedNames`).
 */
export const releaseReservedName = (send: Send, reservedName: IReservedName | undefined) => {
    if (!isPaidNameChangeIdle(userStore.getState().paidNameChangeState) || !reservedName) return;

    const message = t('avatareditor.name.release_confirm', 'Release %name%? Another Habbo will be able to use it.').replace('%name%', reservedName.name);

    confirmPaidNameChangeStep(message, () => {
        const { reservedNames, updatePaidNameChange } = userStore.getState();

        if (!reservedNames.includes(reservedName)) return;

        updatePaidNameChange({ paidNameChangeState: { kind: 'releasing' }, paidNameChangeMessage: '' });
        send(new ReleaseReservedNameComposer({ reservedNameId: reservedName.id }));
    });
};

/** The reserved names listener: the list as it arrives - the window's menu starts over on its first entry (`unk_a5dbb2`) - and a release under way is over. */
export const onReservedNames = (reservedNames: IReservedName[]) => {
    const { paidNameChangeState, setReservedNames, updatePaidNameChange } = userStore.getState();

    setReservedNames(reservedNames);

    if (paidNameChangeState.kind === 'releasing') updatePaidNameChange({ paidNameChangeState: IDLE });
};

/**
 * `unk_399b3d`, for a change under way only: a success closes the window and asks for the user
 * object again and for the user's own profile (`InfoRetrieve`, `GetExtendedProfile(own id, false)`);
 * anything else says why in the window (`paidNameChangeFailureText`).
 */
export const onPaidNameChangeResult = (send: Send, result: number) => {
    const { paidNameChangeState, updatePaidNameChange } = userStore.getState();

    if (paidNameChangeState.kind !== 'purchasing') return;

    updatePaidNameChange({ paidNameChangeState: IDLE });

    if (result !== PAID_NAME_CHANGE_RESULT.Success) {
        updatePaidNameChange({ paidNameChangeMessage: paidNameChangeFailureText(result, t) });

        return;
    }

    closePaidNameChange();
    updatePaidNameChange({ paidNameChangeMessage: '' });
    send(new InfoRetrieveComposer({}));
    send(new GetExtendedProfileComposer({ userId: userStore.getState().userId, openProfile: false }));
};
