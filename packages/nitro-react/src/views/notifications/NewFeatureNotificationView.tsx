/**
 * A promotion docked at the end of the toolbar's extension column as `new_feature_<key>`
 * (`NewFeatureNotification`). The config keys below are under `notifications.new_feature.`.
 *
 * - `type.<key>` picks the layout: `normal` (the default) `new_feature_notification_xml`, otherwise
 *   `new_feature_notification_<type>_xml` (`promo`, `countdown`). `<key>.desc`, `image.<key>` and
 *   `color.<key>` give its text, picture and colour.
 * - The open button, or a promo's or countdown's whole region, opens the link and shows the cancel
 *   link, which a countdown shows from the start.
 * - It is built only once the server has answered the times asked for: `expiry.<key>`, and a
 *   countdown's `count_down_to.<key>`. Already expired, it is never shown.
 * - With `auto_open_condition.<key>` `not_claimed:<claimId>`, the link opens by itself after 5
 *   seconds on the hotel view while the claim is not taken. Once taken, or opened by hand, it never
 *   does.
 * - A claim notification (its link is `claim_product/open/<claimId>`) stays hidden until the server
 *   says the claim is not taken. It then opens at once, without the wait, if its auto-open condition
 *   names that claim. Opening asks to claim in a confirmation. A `ClaimProductResult` other than 4,
 *   or its expiry, takes it down.
 * - They dock in the order they are ready, so one that waits for its times comes after those that
 *   wait for nothing.
 *
 * Not Flash's (the hotel panel's extensions; with a key absent, Flash's behaviour is kept):
 * - `show_from.<key>` (server time, as an expiry's): built only once the server answers it is
 *   reached.
 * - `close.<key>`: `forever` remembers the cancel link's click for the user in this browser; `never`
 *   hides the cancel link.
 * - `audience.<key>`: `hc` only with Habbo Club, `non_hc` only without, `new` only while the server
 *   calls the user a noob.
 * - `<key>.open_button` and `<key>.cancel_link`: texts for a normal one's button and cancel link,
 *   over the layout's own.
 */
import { ClubLevelEnum, ColorConverter, NoobnessLevelEnum } from '@nitrodevco/nitro-api';
import { useEffect, useMemo, useState } from 'react';

import { disposeNewFeatureNotification, isNewFeatureClosedForever, maybeShowNewFeatureNotifications, newFeatureClaimIdOf, newFeatureImageAsset, openNewFeatureLink, rememberNewFeatureClosedForever, requestNewFeatureClaim, requestNewFeatureClaimState, requestNewFeatureSecondsUntil } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useSingularNotificationActions, useSingularNotificationStore } from '#base/context/singular-notifications';
import { HotelViewSecondsUntil, useConfigData, useIsLandingViewVisible, useSystemStore, useTranslation } from '#base/context/system';
import { useOwnClubLevel, useOwnUserId, useUserStore } from '#base/context/user';
import { useSecondsClock } from '#base/hooks';
import { Box, CountdownWidget, TemplateBindings, TemplateWindow } from '#base/theme';
import { configReader } from '#base/utils';

/** The first look for notifications comes this long after start. */
const SHOW_DELAY_MS = 2000;

const BG_COLOR_NORMAL = '#686661';

/** The column's spacing above an extension. */
const EXTENSION_SPACING = 2;

/** `#rrggbb`, with or without the `#`, as a number. */
const hexToUint = (hex: string) => (parseInt(hex.replace('#', ''), 16) || 0);

const AUTO_OPEN_CONDITION_NOT_CLAIMED = 'not_claimed';
const AUTO_OPEN_DELAY_MS = 5000;

/** The claim id of a `not_claimed:<claimId>` condition, else none. */
const autoOpenClaimId = (condition: string) => {
    const parts = condition.split(':');

    return ((parts.length === 2) && (parts[0] === AUTO_OPEN_CONDITION_NOT_CLAIMED) && parts[1].length) ? parts[1] : '';
};

const TYPE_NORMAL = 'normal';
const TYPE_COUNTDOWN = 'countdown';

/** `cancel_link` or `desc` without and with the pointer over. */
const LINK_COLOR_NORMAL = 16777215;
const LINK_COLOR_HIGHLIGHT = 12247545;

/** Not Flash's: `notifications.new_feature.close.<key>`. */
const CLOSE_FOREVER = 'forever';
const CLOSE_NEVER = 'never';

/** Not Flash's: `notifications.new_feature.audience.<key>`. */
const AUDIENCE_HC = 'hc';
const AUDIENCE_NON_HC = 'non_hc';
const AUDIENCE_NEW = 'new';

/** The longest `setTimeout` waits; a later show-from is looked at again when the client next starts. */
const MAX_TIMER_MS = 2147483647;

/** Whether the user is one the audience names; the noob one waits until the server has said (`noobnessLevel` -1). */
const inAudience = (audience: string, clubLevel: ClubLevelEnum, noobnessLevel: number) => {
    switch (audience) {
        case AUDIENCE_HC: return clubLevel >= ClubLevelEnum.Club;
        case AUDIENCE_NON_HC: return clubLevel < ClubLevelEnum.Club;
        case AUDIENCE_NEW: return (noobnessLevel >= 0) && (noobnessLevel !== Number(NoobnessLevelEnum.NotNoob));
        default: return true;
    }
};

/** A `SecondsUntilMessage` for the time string, if one came after it was asked. */
const answerSince = (answer: HotelViewSecondsUntil | undefined, askedAt: number) => (((answer !== undefined) && (answer.receivedAt >= askedAt)) ? answer : undefined);

export const NewFeatureNotificationsView = () => {
    const keys = useSingularNotificationStore(x => x.newFeatureNotifications);
    const attached = useSingularNotificationStore(x => x.newFeatureNotificationsAttached);
    // The docked ones in the order they docked, then the ones still waiting (drawing nothing yet).
    const ordered = [ ...attached.filter(key => keys.includes(key)), ...keys.filter(key => !attached.includes(key)) ];

    useEffect(() => {
        const timer = setTimeout(maybeShowNewFeatureNotifications, SHOW_DELAY_MS);

        return () => clearTimeout(timer);
    }, []);

    return (
        <>
            {ordered.map(key => (
                <NewFeatureNotification
                    key={key}
                    featureKey={key}
                />
            ))}
        </>
    );
};

const NewFeatureNotification = ({ featureKey }: { featureKey: string }) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const opened = useSingularNotificationStore(x => x.newFeatureNotificationsOpened.includes(featureKey));
    const docked = useSingularNotificationStore(x => x.newFeatureNotificationsAttached.includes(featureKey));
    const { attachNewFeatureNotification, clearNewFeatureClaim } = useSingularNotificationActions();
    const { configString } = configReader(useConfigData());
    const claimId = newFeatureClaimIdOf(configString(`notifications.new_feature.internal_link.${featureKey}`));
    const type = configString(`notifications.new_feature.type.${featureKey}`) || TYPE_NORMAL;
    const expiry = configString(`notifications.new_feature.expiry.${featureKey}`);
    const countdownTo = (type === TYPE_COUNTDOWN) ? configString(`notifications.new_feature.count_down_to.${featureKey}`) : '';
    const showFrom = configString(`notifications.new_feature.show_from.${featureKey}`);
    const close = configString(`notifications.new_feature.close.${featureKey}`);
    const audience = configString(`notifications.new_feature.audience.${featureKey}`);
    const userId = useOwnUserId();
    const clubLevel = useOwnClubLevel();
    const noobnessLevel = useUserStore(x => x.noobnessLevel);
    const closedBefore = useMemo(() => (close === CLOSE_FOREVER) && (userId > 0) && isNewFeatureClosedForever(userId, featureKey), [ close, userId, featureKey ]);
    // When the times were asked (`Infinity` until then): only an answer after it counts.
    const [ askedAt, setAskedAt ] = useState(Number.POSITIVE_INFINITY);
    const expiryAnswer = answerSince(useSystemStore(x => (expiry ? x.hotelViewSecondsUntil[expiry] : undefined)), askedAt);
    const countdownAnswer = answerSince(useSystemStore(x => (countdownTo ? x.hotelViewSecondsUntil[countdownTo] : undefined)), askedAt);
    const showFromAnswer = answerSince(useSystemStore(x => (showFrom ? x.hotelViewSecondsUntil[showFrom] : undefined)), askedAt);
    const [ showFromReached, setShowFromReached ] = useState(false);
    const now = useSecondsClock();
    const [ hovered, setHovered ] = useState(false);
    const autoOpenClaim = autoOpenClaimId(configString(`notifications.new_feature.auto_open_condition.${featureKey}`));
    // Until the auto-open is stopped.
    const [ autoOpening, setAutoOpening ] = useState(true);
    const autoOpenClaimed = useSingularNotificationStore(x => (autoOpenClaim ? x.newFeatureClaims[autoOpenClaim] : undefined));
    const onHotelView = useIsLandingViewVisible();

    useEffect(() => {
        if (!expiry && !countdownTo && !showFrom) return;

        setAskedAt(performance.now());

        if (expiry) requestNewFeatureSecondsUntil(send, expiry);
        if (countdownTo) requestNewFeatureSecondsUntil(send, countdownTo);
        if (showFrom && (showFrom !== expiry) && (showFrom !== countdownTo)) requestNewFeatureSecondsUntil(send, showFrom);
    }, [ expiry, countdownTo, showFrom, send ]);

    // Not Flash's: the show-from reached now, or once the seconds answered have run.
    useEffect(() => {
        if (!showFromAnswer) return;

        const wait = (showFromAnswer.seconds * 1000) - (performance.now() - showFromAnswer.receivedAt);

        if (wait <= 0) {
            setShowFromReached(true);

            return;
        }

        if (wait > MAX_TIMER_MS) return;

        const timer = setTimeout(() => setShowFromReached(true), wait);

        return () => clearTimeout(timer);
    }, [ showFromAnswer ]);

    const expired = !!expiryAnswer && (expiryAnswer.seconds <= 0);

    // An expiry already past takes it down before it is built.
    useEffect(() => {
        if (expired) disposeNewFeatureNotification(featureKey);
    }, [ expired, featureKey ]);

    // A claim notification goes once its expiry comes, looked at again after the longest wait
    // `setTimeout` takes.
    useEffect(() => {
        if ((claimId === undefined) || !expiryAnswer || (expiryAnswer.seconds <= 0)) return;

        const at = expiryAnswer.receivedAt + (expiryAnswer.seconds * 1000);
        let timer: ReturnType<typeof setTimeout> | undefined;

        const check = () => {
            const wait = at - performance.now();

            if (wait <= 0) {
                disposeNewFeatureNotification(featureKey);

                return;
            }

            timer = setTimeout(check, Math.min(wait, MAX_TIMER_MS));
        };

        check();

        return () => clearTimeout(timer);
    }, [ claimId, expiryAnswer, featureKey ]);

    // Built once every time asked about is answered.
    const built = !((expiry && !expiryAnswer) || expired || (countdownTo && !countdownAnswer))
        && (!showFrom || showFromReached) && inAudience(audience, clubLevel, noobnessLevel) && !closedBefore;

    // Docked at the end of the column; a claim notification only once the server says its claim is
    // not taken.
    useEffect(() => {
        if (!built) return;

        if (claimId === undefined) attachNewFeatureNotification(featureKey);
        else requestNewFeatureClaim(send, featureKey, claimId);
    }, [ built, claimId, featureKey, send, attachNewFeatureNotification ]);

    /** Stops the auto-open, shows the cancel link and opens the link (or asks for the claim). */
    const open = () => {
        setAutoOpening(false);
        openNewFeatureLink(send, featureKey);
    };

    // Asks whether the auto-open claim was taken once the notification is built; not for a claim
    // notification.
    useEffect(() => {
        if (!built || !autoOpenClaim || (claimId !== undefined)) return;

        clearNewFeatureClaim(autoOpenClaim);
        requestNewFeatureClaimState(send, autoOpenClaim);
    }, [ built, autoOpenClaim, claimId, send, clearNewFeatureClaim ]);

    // A claim taken, or claimed meanwhile, stops the auto-open.
    useEffect(() => {
        if (autoOpenClaimed === true) setAutoOpening(false);
    }, [ autoOpenClaimed ]);

    // The 5 seconds run while the claim is not taken and the hotel view shows, and start over when
    // it is left.
    const autoOpenArmed = built && autoOpening && !!autoOpenClaim && (claimId === undefined) && (autoOpenClaimed === false) && onHotelView;

    useEffect(() => {
        if (!autoOpenArmed) return;

        const timer = setTimeout(() => open(), AUTO_OPEN_DELAY_MS);

        return () => clearTimeout(timer);
    }, [ autoOpenArmed ]);

    // A claim notification is built hidden until it docks.
    if (!built || ((claimId !== undefined) && !docked)) return null;

    const color = hexToUint(configString(`notifications.new_feature.color.${featureKey}`) || BG_COLOR_NORMAL);
    // The open button's lightness is halfway from the colour's to the top.
    const hsl = ColorConverter.rgbToHSL(color);
    const buttonColor = ColorConverter.hslToRGB((255 - Math.trunc((255 - (hsl & 0xff)) / 2)) | (hsl & 0xffff00));
    const cancel = () => {
        if ((close === CLOSE_FOREVER) && (userId > 0)) rememberNewFeatureClosedForever(userId, featureKey);

        disposeNewFeatureNotification(featureKey);
    };
    const hover = { onPointerOver: () => setHovered(true), onPointerOut: () => setHovered(false) };
    const linkColor = hovered ? LINK_COLOR_HIGHLIGHT : LINK_COLOR_NORMAL;

    const bindings: TemplateBindings = {
        desc: { caption: t(`notifications.new_feature.${featureKey}.desc`, `notifications.new_feature.${featureKey}.desc`), setCaptionAfterBuild: true },
        static_bitmap: { asset: newFeatureImageAsset(configString(`notifications.new_feature.image.${featureKey}`)) },
        cancel_link_region: { visible: (close !== CLOSE_NEVER) && ((type === TYPE_NORMAL) || (type === TYPE_COUNTDOWN) || opened), onPointerTap: cancel },
    };

    if (type === TYPE_NORMAL) {
        const openCaption = t(`notifications.new_feature.${featureKey}.open_button`, '');
        const cancelCaption = t(`notifications.new_feature.${featureKey}.cancel_link`, '');

        bindings[''] = { color };
        bindings.open_button = { color: buttonColor, onPointerTap: open, ...(openCaption ? { caption: openCaption } : {}) };
        bindings.cancel_link = { color: linkColor, onPointerTap: cancel, ...(cancelCaption ? { caption: cancelCaption } : {}) };
        bindings.cancel_link_region = { ...bindings.cancel_link_region, ...hover };
    } else {
        bindings.border = { color };
        bindings.main_region = { onPointerTap: open, ...hover };
        bindings.desc = { ...bindings.desc, color: linkColor };
    }

    // The countdown runs from the seconds the server answered.
    if (countdownAnswer) {
        const seconds = Math.max(0, Math.max(0, countdownAnswer.seconds) - Math.trunc((now - countdownAnswer.receivedAt) / 1000));

        bindings.countdown_widget = {
            children: (
                <CountdownWidget
                    seconds={seconds}
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                />
            ),
        };
    }

    return (
        <Box layout={{ position: 'relative', marginTop: EXTENSION_SPACING, flexShrink: 0 }}>
            <TemplateWindow
                id={(type === TYPE_NORMAL) ? 'habbo-notifications-com/new_feature_notification_xml' : `habbo-notifications-com/new_feature_notification_${type}_xml`}
                bindings={bindings}
            />
        </Box>
    );
};
