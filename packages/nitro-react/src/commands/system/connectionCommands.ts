/**
 * What happens when the connection closes or the server reports an error: the hotel's localized
 * logout alert over the existing scene, without an AIR account-login view.
 *
 * The gameplay tree stays, and open confirmations are closed so none can be acted on after logout.
 * Alerts stay, as in Flash: the last one may say why the connection ended (a ban, a closing hotel).
 * Flash's logout alert is a plain window under any modal one; here it darkens the scene, unless a
 * modal alert is still open to be read first. Web logout redirects belong to the hosting site.
 */
import { reportRendererError } from '#base/context/client-errors';
import { systemStore } from '#base/context/system';
import type { GpuLoss } from '#base/theme';

/** By value. The AS3 names are obfuscated; these are the ones Habbo's JavaScript client keeps. */
const DISCONNECT_REASON_NAMES: Record<number, string> = {
    [-3]: 'DISCONNECTED',
    [-2]: 'MAINTENANCE_BREAK',
    [-1]: 'UNKNOWN_REASON',
    0: 'LOGOUT',
    1: 'JUST_BANNED',
    2: 'CONCURRENT_LOGIN',
    3: 'CONNECTION_LOST_TO_PEER',
    4: 'AVATAR_IDENTITY_CHANGE',
    5: 'REMOVE_FURNITURE_TOOL',
    10: 'STILL_BANNED',
    11: 'DUAL_LOGIN_BY_USERID',
    12: 'HOTEL_CLOSED',
    13: 'DUAL_LOGIN_BY_IP',
    16: 'PEER_CONNECTION_MISSING',
    17: 'NO_LOGIN_PERMISSION',
    18: 'DUPLICATE_CONNECTION',
    19: 'HOTEL_CLOSING',
    20: 'INCORRECT_PASSWORD',
    22: 'INVALID_LOGIN_TICKET',
    23: 'VERSION_CHECK_URL',
    24: 'VERSION_CHECK_PROPERTY',
    25: 'VERSION_CHECK_MACHINE_ID',
    26: 'NO_MESSENGER_SESSION',
    27: 'USER_NOT_FOUND',
    28: 'CRYPTO_NOT_INITIALIZED',
    29: 'DEV_CRYPTO_NOT_ALLOWED',
    100: 'DUPLICATE_UUID_DETECTED',
    101: 'OLD_SESSION_IN_PROXY',
    102: 'PUBLIC_KEY_NOT_NUMERIC',
    103: 'PUBLIC_KEY_TOO_SHORT',
    104: 'SOCKET_READ_GENERIC',
    105: 'SOCKET_READ_FIRST_BYTE',
    106: 'SOCKET_READ_LENGTH',
    107: 'SOCKET_READ_BODY',
    108: 'SOCKET_READ_POLICY',
    109: 'SOCKET_IO_EXCEPTION',
    110: 'SOCKET_WRONG_CRYPTO',
    111: 'PROXY_RUNTIME_EXCEPTION',
    112: 'IDLE_CONNECTION',
    113: 'PONG_TIMEOUT',
    114: 'IDLE_CONNECTION_NOT_AUTH',
    115: 'IDLE_CONNECTION_NO_USER_ID',
    116: 'WRITE_CLOSED_CHANNEL',
    117: 'SOCKET_WRITE_EXCEPTION_1',
    118: 'SOCKET_WRITE_EXCEPTION_2',
    119: 'SOCKET_WRITE_EXCEPTION_3',
    120: 'TOO_MANY_BYTES_PENDING_WRITE',
    121: 'IDLE_CONNECTION_POLICY_REQUEST',
    122: 'INCOMPATIBLE_CLIENT_VERSION',
    123: 'CREDENTIALS_REMOVED',
    124: 'INSUFFICIENT_SECURITY_LEVEL',
    125: 'TOO_MANY_UNDEFINED_CLIENT_MESSAGES',
    126: 'INVALID_PARAMETER_RANGE',
};

/** A close that no disconnect reason preceded. */
export const DISCONNECT_REASON_SOCKET_CLOSED = -3;

/**
 * The hello named another revision than the server speaks. Turbo also closes every connection with
 * it when it starts speaking new packet ids.
 */
export const DISCONNECT_REASON_INCOMPATIBLE_CLIENT_VERSION = 122;

/** `''` for none. */
export const getDisconnectReasonName = (reason: number): string => DISCONNECT_REASON_NAMES[reason] ?? '';

const disconnectTextKey = (reason: number): string => {
    switch (reason) {
        case -2: return 'disconnected.maintenance';
        case 0: return 'disconnected.logged_out';
        case 1: return 'disconnected.just_banned';
        case 10: return 'disconnected.still_banned';
        case 2:
        case 11:
        case 13:
        case 18: return 'disconnected.concurrent_login';
        case 12:
        case 19: return 'disconnected.hotel_closed';
        case 20: return 'disconnected.incorrect_password';
        case 112: return 'disconnected.idle';
        case 122: return 'disconnected.incompatible_client_version';
        default: return 'disconnected.generic';
    }
};

/**
 * A `reasonName` shorter than six characters is replaced by the reason's localized text before it
 * fills `%reasonName%`.
 */
export const showConnectionClosed = (reason: number, reasonName = '') => {
    // The hotel changed its packet ids: the page holds the client built for the last ones.
    if ((reason === DISCONNECT_REASON_INCOMPATIBLE_CLIENT_VERSION) && rebootForNewClient()) return;

    const { dialogs, closeDialog, getLocalizationValue, showAlert } = systemStore.getState();

    for (const dialog of dialogs) if (dialog.kind === 'confirm') closeDialog(dialog.id);

    const title = getLocalizationValue(disconnectTextKey(reason));
    const name = (reasonName.length < 6) ? title : reasonName;
    const message = getLocalizationValue('connection.login.logged_out', '', { reason: String(reason), reasonName: name });

    const hasModalAlert = dialogs.some(dialog => (dialog.kind === 'simpleAlert') || ((dialog.kind === 'alert') && dialog.modal));

    showAlert(title, message, { modal: !hasModalAlert });
};

/** The error codes answered by closing the connection. */
export const isConnectionClosingServerError = (errorCode: number) => (errorCode >= 1001) && (errorCode <= 1019);

/**
 * For a code that leaves the connection open: 4013 is the room maintenance text, any other code a
 * generic "Server error" with the code.
 */
export const showServerError = (errorCode: number) => {
    const { getLocalizationValue, showAlert } = systemStore.getState();

    if (errorCode === 4013) {
        showAlert(getLocalizationValue('connection.room.maintenance.title'), getLocalizationValue('connection.room.maintenance.desc'));

        return;
    }

    showAlert(getLocalizationValue('connection.server.error.title'), getLocalizationValue('connection.server.error.desc', '', { errorCode: String(errorCode) }));
};

/** Starts the client again by loading its page again. */
export const rebootClient = () => window.location.reload();

/** Loads the page again with another login ticket, so the client starts as whoever it is for. */
export const rebootClientWithTicket = (ticket: string) => {
    const url = new URL(window.location.href);

    url.searchParams.set('sso', ticket);
    window.location.replace(url);
};

/** When the client last started again for a newer build (`sessionStorage`, this tab only). */
const NEW_CLIENT_REBOOT_KEY = 'nitro.new_client_reboot';

/** No second start within this long of the last: a host still serving the old build would only loop. */
const NEW_CLIENT_REBOOT_INTERVAL_MS = 60000;

/**
 * Not Flash's: the server speaks other packet ids than this build (`PACKET_REVISION`), which a hotel
 * does on purpose when it rotates them (Turbo's `docs/packet-ids.md`). The client built with the new
 * ids is already published, so the page is loaded again to get it. Once a minute at most: if the
 * page that comes back is still the old build it is turned away again, and the alert is shown
 * instead. Returns whether the page is being loaded again.
 */
export const rebootForNewClient = () => {
    try {
        const last = Number(window.sessionStorage.getItem(NEW_CLIENT_REBOOT_KEY) ?? 0);

        if ((Date.now() - last) < NEW_CLIENT_REBOOT_INTERVAL_MS) return false;

        window.sessionStorage.setItem(NEW_CLIENT_REBOOT_KEY, String(Date.now()));
    } catch {
        // No session storage, so no guard against a loop: the alert is shown instead.
        return false;
    }

    rebootClient();

    return true;
};

/** When the client last started again for a lost GPU device (`sessionStorage`, this tab only). */
const GPU_LOSS_REBOOT_KEY = 'nitro.gpu_loss_reboot';

/** No second start within this long of the last: a device lost again at once would only loop. */
const GPU_LOSS_REBOOT_INTERVAL_MS = 60000;

/**
 * A lost GPU device or context takes every render texture with it (the room, the avatars, the
 * generated text), and the client never draws them again even once Pixi has a new one; Flash drew on
 * the CPU. So the client starts again, and the page's new renderer takes what the browser offers now
 * (WebGPU, else WebGL). Once a minute at most: a GPU lost again at once would only loop, so the
 * client then stays as it is.
 */
export const rebootAfterGpuLoss = (loss: GpuLoss = {}) => {
    try {
        const last = Number(window.sessionStorage.getItem(GPU_LOSS_REBOOT_KEY) ?? 0);

        if ((Date.now() - last) < GPU_LOSS_REBOOT_INTERVAL_MS) {
            reportRendererError('GPU device or context lost again within a minute: the client stays as it is', false, loss);

            return;
        }

        window.sessionStorage.setItem(GPU_LOSS_REBOOT_KEY, String(Date.now()));
    } catch {
        // No session storage: start again without the guard.
    }

    // The report goes with the next session: this one ends now.
    reportRendererError('GPU device or context lost: the client started again', true, loss);
    rebootClient();
};
