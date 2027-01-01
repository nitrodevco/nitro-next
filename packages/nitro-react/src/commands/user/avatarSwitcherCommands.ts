/**
 * The avatar switcher (`AvatarSwitcherView`): lists the account's avatars, logs in as another one
 * and makes a new one, in the window or over the whole client.
 *
 * - One request is out at a time, and is given up after 15 seconds. `send` does not say whether it
 *   succeeded, so that also covers one that never left.
 * - While an avatar is made or switched to, neither the window nor the creation can be closed.
 * - Switching loads the page again with the ticket the server answers with.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { AvatarListMessageType, CheckUserNameComposer, CreateAvatarComposer, CreateAvatarFailure, CreateAvatarResultMessageType, GetAvatarListComposer, GetHotLooksComposer, SwitchAvatarComposer, SwitchAvatarResultMessageType, UpdateFigureDataComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configBoolean, configInteger, configString, systemStore, translate as t } from '#base/context/system';
import { AVATAR_SWITCHER_FRAME_ID, AvatarOutfit, AvatarSwitcherOperation, PAID_NAME_CHANGE_CHECK_RESULT, userStore } from '#base/context/user';
import { findAvatarNameProblem } from '#base/utils';

import { rebootClientWithTicket } from '../system/connectionCommands';

const REQUEST_TIMEOUT_MS = 15000;
const HOT_LOOKS_AMOUNT = 20;
/** A look for anyone is not a starter look. */
const LOOK_GENDERS: readonly string[] = [ AvatarGenderType.Male, AvatarGenderType.Female ];

/** The looks picked for avatars just made, by avatar id, until they are logged in as. */
const KEPT_OUTFITS_KEY = 'nitro.avatarSwitcher.outfits';

const AVATAR_ID = /^[1-9]\d*$/;

let lastRequestId = 0;
let request: { operation: AvatarSwitcherOperation; id: number; timer: ReturnType<typeof setTimeout> } | undefined;

/** What the list says once it arrives. */
let listStatus = '';
/** The hotel's looks, asked for once. */
let hotLooks: AvatarOutfit[] | undefined;
/** What the full-screen editor made, for the avatar being created. */
let editedOutfit: AvatarOutfit | undefined;
/** Avatars asked for and not answered, by request id. */
const pendingAvatars = new Map<number, { name: string; outfit: AvatarOutfit | undefined }>();
/** The switch under way is to an avatar just made. */
let switchingToNew = false;

const switcher = () => userStore.getState().avatarSwitcher;
const { updateAvatarSwitcher, resetAvatarSwitcher, setAvatarSwitcherAvailable } = userStore.getState();
const isOpen = () => !!systemStore.getState().visibleWindows.avatar_switcher;

/** `t`, but a text with parameters that the hotel lacks is `fallback` rather than its key. */
const withParameters = (key: string, fallback: string, parameters: Record<string, string>) => ((systemStore.getState().localizations[key] === undefined) ? fallback : t(key, fallback, parameters));

const errorText = () => t('generic.error', 'Something went wrong.');
const invalidNameText = () => t('login.create_avatar.choose_name.invalid_name', 'That name cannot be used.');
const tooShortText = () => t('login.create_avatar.choose_name.name_too_short', 'That name is too short.');
const tooLongText = () => t('login.create_avatar.choose_name.name_too_long', 'That name is too long.');

const setStatus = (status: string, statusIsError = false) => updateAvatarSwitcher({ status, statusIsError });

const nameErrorText = (name: string): string => {
    const minLength = configInteger('register.name.min_length', 3);
    const maxLength = configInteger('register.name.max_length', 15);
    const allowedCharacters = configString('register.allowed.characters') || '_-=?!@:.,';
    const problem = findAvatarNameProblem(name, { minLength, maxLength, allowedCharacters, asciiOnly: configBoolean('register.check_illegal_character', true) });

    if (!problem) return '';
    if (problem === 'characters') return withParameters('login.create_avatar.choose_name.description', `Use letters, numbers or these characters: ${allowedCharacters}`, { allowedCharacters });

    const count = withParameters('login.create_avatar.choose_name.character_count', `${minLength}–${maxLength} characters.`, { minLength: String(minLength), maxLength: String(maxLength) });

    return `${(problem === 'tooShort') ? tooShortText() : tooLongText()} ${count}`;
};

const clearRequest = () => {
    if (request) clearTimeout(request.timer);

    request = undefined;
    updateAvatarSwitcher({ operation: null });
};

/** False when `operation` (with that id, if given) is not what is out. */
const finishRequest = (operation: AvatarSwitcherOperation, id?: number): boolean => {
    if ((request?.operation !== operation) || ((id !== undefined) && (id !== request.id))) return false;

    clearRequest();

    return true;
};

/** Nothing is asked with the window closed or another request out. */
const startRequest = (operation: AvatarSwitcherOperation, submit: (requestId: number) => void, onFail: () => void) => {
    if (!isOpen() || request) return;

    const id = ++lastRequestId;

    request = { operation, id, timer: setTimeout(onFail, REQUEST_TIMEOUT_MS) };
    updateAvatarSwitcher({ operation });
    setStatus((operation === 'checkName') ? t('help.tutorial.name.wait_while_checking', 'Checking name…') : t('generic.loading', 'Loading…'));
    submit(id);
};

const requestList = (send: Send, status = '') => {
    listStatus = status;
    startRequest('list', () => send(new GetAvatarListComposer({})), () => failRequest(send, 'list'));
};

/** An avatar that may have been made all the same shows in a new list. */
const failRequest = (send: Send, operation: AvatarSwitcherOperation) => {
    clearRequest();

    if ((operation === 'create') || ((operation === 'switch') && switchingToNew)) {
        switchingToNew = false;
        showAvatars();
        requestList(send, errorText());

        return;
    }

    setStatus(errorText());
};

const showAvatars = () => {
    editedOutfit = undefined;
    updateAvatarSwitcher({ creation: null });
};

const requestLooks = (send: Send) => startRequest('looks', () => send(new GetHotLooksComposer({ amount: HOT_LOOKS_AMOUNT })), () => failRequest(send, 'looks'));

/** The full-screen editor has looks of its own: there, one only stands in until it is saved. */
const showLooks = (looks: AvatarOutfit[]) => {
    updateAvatarSwitcher((switcher().creation === 'fullScreen') ? { look: looks[0] ?? null } : { looks });
    setStatus(looks.length ? '' : errorText());
};

const isMakingOrSwitching = () => (request?.operation === 'create') || (request?.operation === 'switch');

/** A window already up comes to the front. */
export const openAvatarSwitcher = (send: Send) => {
    const { visibleWindows, showWindow, bringWindowToFront } = systemStore.getState();

    if (visibleWindows.avatar_switcher) {
        bringWindowToFront(AVATAR_SWITCHER_FRAME_ID);

        return;
    }

    showWindow('avatar_switcher');
    requestList(send);
};

const closeSwitcher = () => {
    clearRequest();
    editedOutfit = undefined;
    switchingToNew = false;
    resetAvatarSwitcher();
    systemStore.getState().hideWindow('avatar_switcher');
};

export const closeAvatarSwitcher = () => {
    if (!isMakingOrSwitching()) closeSwitcher();
};

const requestSwitch = (send: Send, avatarId: string) => startRequest('switch', requestId => send(new SwitchAvatarComposer({ requestId, avatarId })), () => failRequest(send, 'switch'));

/** The avatar already logged in as only closes the window. */
export const pickSwitcherAvatar = (send: Send, avatar: { id: string; name: string }) => {
    if (request || switcher().creation) return;

    if (avatar.name === userStore.getState().name) closeSwitcher();
    else requestSwitch(send, avatar.id);
};

export const startAvatarCreation = (send: Send) => {
    if (request || switcher().creation) return;

    updateAvatarSwitcher({
        creation: configBoolean('classic.avatar.creation.fullscreen.enabled') ? 'fullScreen' : 'window',
        name: '',
        nameError: '',
        nameEditable: true,
        looks: [],
        look: null,
        publicProfile: false,
    });

    if (hotLooks) showLooks(hotLooks);
    else requestLooks(send);
};

export const cancelAvatarCreation = () => {
    if (isMakingOrSwitching()) return;

    clearRequest();
    showAvatars();
    setStatus('');
};

export const pickAvatarLook = (look: AvatarOutfit) => {
    if (!request) updateAvatarSwitcher({ look });
};

/** A new name ends the check of the last one. */
export const editAvatarName = (name: string) => {
    if (finishRequest('checkName') || (switcher().creation === 'fullScreen')) setStatus('');

    updateAvatarSwitcher({ name, nameError: nameErrorText(name) });
};

export const setAvatarPublicProfile = (publicProfile: boolean) => updateAvatarSwitcher({ publicProfile });

/** `outfit` is the full-screen editor's; the window's is the look picked. */
export const submitAvatarCreation = (send: Send, outfit?: AvatarOutfit) => {
    if (request) return;

    editedOutfit = outfit;

    const { name, look } = switcher();

    if (!name || nameErrorText(name)) return;

    if (!look) {
        setStatus(t('login.create_avatar.choose_looks.title', 'Choose a starter look.'));

        return;
    }

    startRequest('checkName', () => send(new CheckUserNameComposer({ name })), () => failRequest(send, 'checkName'));
};

/**
 * Only for the name still in the field. A free one is made at once, always with one of the hotel's
 * looks: the one picked, or the first of the gender the full-screen editor chose. What the editor
 * made is put on once logged in (`sendKeptOutfit`).
 */
export const onAvatarNameChecked = (send: Send, resultCode: number, checkedName: string) => {
    const { name, look: pickedLook, publicProfile } = switcher();

    if ((request?.operation !== 'checkName') || (name !== checkedName)) return;

    clearRequest();

    if (resultCode !== PAID_NAME_CHANGE_CHECK_RESULT.Available) {
        setStatus('');

        switch (resultCode) {
            case PAID_NAME_CHANGE_CHECK_RESULT.TooLong:
                updateAvatarSwitcher({ nameError: tooLongText() });
                break;
            case PAID_NAME_CHANGE_CHECK_RESULT.TooShort:
            case PAID_NAME_CHANGE_CHECK_RESULT.InvalidFormat:
                updateAvatarSwitcher({ nameError: tooShortText() });
                break;
            default:
                updateAvatarSwitcher({ nameError: invalidNameText() });
        }

        return;
    }

    const outfit = editedOutfit;
    const look = (outfit && hotLooks?.find(hotLook => hotLook.gender === outfit.gender)) ?? pickedLook;

    if (!look) return;

    updateAvatarSwitcher({ nameEditable: false });
    startRequest('create', (requestId) => {
        pendingAvatars.set(requestId, { name, outfit });
        send(new CreateAvatarComposer({ name, gender: look.gender, figure: look.figure, publicProfile, requestId }));
    }, () => failRequest(send, 'create'));
};

export const onAvatarList = ({ avatars, creatableSlots, emptySlots }: AvatarListMessageType) => {
    if (!finishRequest('list')) return;

    if (!avatars.length) {
        setStatus(errorText());

        return;
    }

    updateAvatarSwitcher({ avatars, creatableSlots, emptySlots });
    setStatus(listStatus);
};

/** Looks asked for by the avatar editor are kept too. */
export const onAvatarSwitcherHotLooks = (answer: readonly { gender: string; figureString: string }[]) => {
    const looks = answer
        .map(look => ({ figure: look.figureString, gender: look.gender.toUpperCase() }))
        .filter(look => look.figure && LOOK_GENDERS.includes(look.gender));

    if (looks.length) hotLooks = looks;

    if (finishRequest('looks')) showLooks(looks);
};

const readKeptOutfits = (): Record<string, AvatarOutfit> => {
    try {
        return JSON.parse(window.sessionStorage.getItem(KEPT_OUTFITS_KEY) ?? '{}') as Record<string, AvatarOutfit>;
    } catch {
        return {};
    }
};

const writeKeptOutfits = (outfits: Record<string, AvatarOutfit>) => {
    try {
        window.sessionStorage.setItem(KEPT_OUTFITS_KEY, JSON.stringify(outfits));
    } catch {
        // Without storage the new avatar keeps the look it was made with.
    }
};

/** Puts on what the full-screen editor made for this avatar, once. */
const sendKeptOutfit = (send: Send, avatarId: string) => {
    const { [avatarId]: outfit, ...others } = readKeptOutfits();

    if (!outfit) return;

    writeKeptOutfits(others);
    send(new UpdateFigureDataComposer({ figure: outfit.figure, gender: outfit.gender as AvatarGenderType }));
};

/** A new avatar is logged in as at once. */
export const onAvatarCreated = (send: Send, { avatar, requestId }: CreateAvatarResultMessageType) => {
    const pending = (requestId === null) ? undefined : pendingAvatars.get(requestId);

    if ((requestId === null) || !pending) return;

    const created = AVATAR_ID.test(avatar.id);

    if (created && (pending.name !== avatar.name)) return;

    pendingAvatars.delete(requestId);

    if (created && pending.outfit) writeKeptOutfits({ ...readKeptOutfits(), [avatar.id]: pending.outfit });

    if (!finishRequest('create', requestId)) return;

    updateAvatarSwitcher({ nameEditable: true });

    if (created) {
        switchingToNew = true;
        requestSwitch(send, avatar.id);

        return;
    }

    switch (avatar.id) {
        case CreateAvatarFailure.IdentityNotVerified:
            setStatus(t('AVATAR_CREATE_EMAIL_UNVERIFIED', 'Verify your email address before creating another avatar.'), true);
            break;
        case CreateAvatarFailure.InvalidName:
            setStatus('');
            updateAvatarSwitcher({ nameError: invalidNameText() });
            break;
        case CreateAvatarFailure.TooManyAvatars:
        case CreateAvatarFailure.OutOfSlots:
            showAvatars();
            requestList(send, t('login.create_avatar.out_of_protos', 'You have no free avatar slots.'));
            break;
        case CreateAvatarFailure.InvalidFigure:
            hotLooks = undefined;
            updateAvatarSwitcher({ looks: [], look: null });
            requestLooks(send);
            break;
        default:
            setStatus(errorText());
    }
};

export const onAvatarSwitched = (send: Send, { requestId, status, value }: SwitchAvatarResultMessageType) => {
    if (!finishRequest('switch', requestId)) return;

    if ((status !== 'OK') || !value) {
        failRequest(send, 'switch');

        return;
    }

    closeSwitcher();
    rebootClientWithTicket(value);
};

/** `avatarId` is who the user is logged in as; an unavailable switcher closes. */
export const onAvatarSwitcherState = (send: Send, avatarId: string, available: boolean) => {
    sendKeptOutfit(send, avatarId);
    setAvatarSwitcherAvailable(available);

    if (!available && isOpen()) closeSwitcher();
};
