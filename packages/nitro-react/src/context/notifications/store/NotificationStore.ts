/**
 * The bubble notifications that stack up under the purse (`HabboNotifications`): a queue of items
 * waiting for room on the screen, and the items that are up. `views/notifications/NotificationsView`
 * takes the next item when there is room, animates the bubbles and reports back when one starts to
 * fade or is gone.
 *
 * It also holds the open `NotificationPopup`s, drawn by
 * `views/notifications/NotificationPopupsView`.
 *
 * The packet-driven bubbles are in `handlers/notifications/registerNotificationHandlers`. The MOTD,
 * club gift and safety lock windows and the alert dialogs are in `context/singular-notifications`,
 * and the new-feature notifications are `NewFeatureNotificationSlice`. The sound manager adds its
 * `soundmachine` bubble here when a song plays.
 *
 * Not ported: the notification feed, which no Flash path creates.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { createStore } from 'zustand';

import type { CollectibleProductInfo } from '#base/context/collectibles';

import { NOTIFICATION_STYLES, NotificationAssetName, NotificationLayoutName, NotificationStyleConfig, NotificationStyleName } from './NotificationConfig';

/**
 * Extra data by `NotificationExtraDataKey`. `product`, `rarity` and `rarity_color` are read by the
 * `nft_opening` layout only.
 */
export interface NotificationOptions {
    /** What the `nft_opening` bubble's `product_icon` shows. */
    product?: CollectibleProductInfo;
    /** Shown after `collectibles.item.rarity` on the `nft_opening` bubble's strip. */
    rarity?: string;
    /** The strip's colour. */
    rarityColor?: number;
    /**
     * A notification with an id is not added again while one with the same id is queued or up, and
     * can be taken down with `removeNotificationById`.
     */
    id?: string;
    /** Milliseconds the bubble stays once faded in, instead of its view's own. */
    timeDisplay?: number;
    /**
     * The bubble never times out and a click does not dismiss it; only `removeNotificationById`
     * takes it down. Flash tests for the key's presence, so there `stay: false` stays too; here it
     * does not.
     */
    stay?: boolean;
    /**
     * `wired` style only: the bubble gets a button that reads `${notification.stop}`, then
     * `${notification.resume}`, and calls this with `true` when stopped and `false` when resumed.
     */
    toggleCallback?: (stopped: boolean) => void;
    /** `friendonline` style only: the friend whose face the bubble's circle shows. */
    figure?: string;
    gender?: AvatarGenderType;
    /** The pet the bubble's icon shows. */
    pet?: { typeId: number; paletteId: number; color: number };
    /**
     * Not in Flash: a client module's own layout (`notifications.registerLayout`), with the template
     * the bubble is drawn from instead of its style's and its height in the stack. It grows with its
     * text as the default layout does.
     */
    template?: { id: string; height: number };
}

export interface NotificationItem {
    /** Unique per item, for React and the view's bookkeeping. `options.id` is the caller's. */
    key: number;
    /** As the caller gave it: a `${key}` in it is localized when drawn. */
    text: string;
    style: NotificationStyleName;
    layout: NotificationLayoutName;
    /** A `NotificationAssetName` or a URL: the caller's image, else the style's icon. */
    image: string | undefined;
    /** The caller's link, else the style's. Opened with `openClientLink` on click. */
    internalLink: string | undefined;
    options: NotificationOptions;
    /** On its way out. A fading bubble no longer holds its place in the stack, nor its id. */
    fading: boolean;
}

/** One popup, its parts read once when it is built. */
export interface NotificationPopupItem {
    key: number;
    /** The frame's caption. */
    title: string;
    /** The literal `\r` the server sends is made a line break. Markup is honoured. */
    message: string;
    /** Whole; an `event:` one is shown as the `action` button, any other as the `link` text. */
    linkUrl: string | undefined;
    /** Else the url itself. */
    linkTitle: string | undefined;
    /** A notification library bitmap by name, or a url with its `${...}` resolved. */
    image: string;
    /** `alertStyle == "critical"`: the frame is tinted `CRITICAL_COLOR` instead of the layout's own. */
    critical: boolean;
}

type State = {
    /** Oldest first; each is its own modal dialog. */
    popups: NotificationPopupItem[];
    /** Added, not yet shown. */
    queue: NotificationItem[];
    /** Up on the screen, fading ones included. */
    visible: NotificationItem[];
    /**
     * How far down the purse column reaches, which is where the stack starts. 0 until
     * `NotificationsExtensionAnchor` has measured it.
     */
    extensionHeight: number;
    /** The server turns the bubbles off with `InfoFeedEnableMessage` and nothing else sets it. */
    disabled: boolean;
    /** The moderation disclaimer is shown once, then never again. */
    moderationDisclaimerShown: boolean;
    /** The disclaimer waits for the room entry effect, one wait at a time. */
    moderationDisclaimerPending: boolean;
};

type Actions = {
    /**
     * `image` is a notification library bitmap by name, or any image URL. Returns the item's key, or
     * 0 when nothing was added because the bubbles are disabled or its `options.id` is already
     * queued or up.
     */
    addNotification: (text: string, style: NotificationStyleName, image?: NotificationAssetName | (string & {}), internalLink?: string, options?: NotificationOptions) => number;
    /** Drops it from the queue, fades it out if it is up. */
    removeNotificationById: (id: string) => void;
    /** For the view: moves the head of the queue onto the screen and returns it. */
    showNextNotification: () => NotificationItem | undefined;
    /** Marks a bubble that is up as fading. */
    dismissNotification: (key: number) => void;
    /** For the view: the bubble has faded or slid out and is gone. */
    finishNotification: (key: number) => void;
    setExtensionHeight: (extensionHeight: number) => void;
    setNotificationsDisabled: (disabled: boolean) => void;
    patchModerationDisclaimer: (patch: Partial<Pick<State, 'moderationDisclaimerShown' | 'moderationDisclaimerPending'>>) => void;
    /** Returns its key. */
    addNotificationPopup: (popup: Omit<NotificationPopupItem, 'key'>) => number;
    removeNotificationPopup: (key: number) => void;
};

export type NotificationStore = State & Actions;

let nextNotificationKey = 1;

export const createNotificationStore = () => createStore<NotificationStore>()((set, get) => ({
    popups: [],
    queue: [],
    visible: [],
    extensionHeight: 0,
    disabled: false,
    moderationDisclaimerShown: false,
    moderationDisclaimerPending: false,
    addNotification: (text, style, image, internalLink, options = {}) => {
        const { queue, visible, disabled } = get();
        const id = options.id;

        if (disabled) return 0;

        if ((id !== undefined) && (queue.some(item => item.options.id === id) || visible.some(item => (item.options.id === id) && !item.fading))) return 0;

        const styleConfig: NotificationStyleConfig = NOTIFICATION_STYLES[style];
        const key = nextNotificationKey++;

        set({
            queue: [ ...queue, {
                key,
                text,
                style,
                layout: styleConfig.layout ?? 'default',
                image: image ?? styleConfig.icon,
                internalLink: internalLink || styleConfig.internalLink,
                options,
                fading: false,
            } ],
        });

        return key;
    },
    removeNotificationById: id => set(x => ({
        queue: x.queue.filter(item => item.options.id !== id),
        visible: x.visible.map(item => (((item.options.id === id) && !item.fading) ? { ...item, fading: true } : item)),
    })),
    showNextNotification: () => {
        const { queue, visible } = get();
        const item = queue[0];

        if (!item) return undefined;

        set({ queue: queue.slice(1), visible: [ ...visible, item ] });

        return item;
    },
    dismissNotification: key => set(x => (x.visible.some(item => (item.key === key) && !item.fading)
        ? { visible: x.visible.map(item => ((item.key === key) ? { ...item, fading: true } : item)) }
        : x)),
    finishNotification: key => set(x => ({ visible: x.visible.filter(item => item.key !== key) })),
    setExtensionHeight: extensionHeight => set(x => ((x.extensionHeight === extensionHeight) ? x : { extensionHeight })),
    setNotificationsDisabled: disabled => set({ disabled }),
    patchModerationDisclaimer: patch => set(patch),
    addNotificationPopup: (popup) => {
        const key = nextNotificationKey++;

        set(x => ({ popups: [ ...x.popups, { ...popup, key } ] }));

        return key;
    },
    removeNotificationPopup: key => set(x => ({ popups: x.popups.filter(popup => popup.key !== key) })),
}));

/**
 * One for the whole client: a bubble can be raised from anywhere and outlives whatever raised it.
 * Handlers and commands use `getState()`.
 */
export const notificationStore = createNotificationStore();
