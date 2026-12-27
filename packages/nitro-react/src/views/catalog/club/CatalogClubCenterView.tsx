/**
 * The HC centre (`ClubCenterView`), the centred `club_center_xml` window.
 * - Without `hccenter.activity.enabled` the payday block, its post-it and the breakdown link are
 *   removed.
 * - `btn_earn` shows while the offer centre has a video offer. Without the provider scripts on the
 *   page no offer arrives and it stays hidden, as in Flash.
 * - The avatar is drawn at twice its size from the preview's corner, reaching past the widget's
 *   90x130, as in Flash.
 * - Until the data is in only the status title is filled, and the gift block keeps its place, as the
 *   window is centred at that size.
 * - The post-it's amount and breakdown link show only when the month's and the streak's rewards add
 *   up to more than 0.
 * - The `hcpayday` and `habboclub` info links are only logged, as the port has no habbo pages window
 *   (`HabboHelp`).
 * - `special_amount_icon`'s `asset_uri` is `hc_center_icon_credits`, the embedded file of the
 *   published `hc_center_hc_center_icon_credits`, which is the bitmap drawn.
 *
 * Not ported: the video button's colour alpha (0 enabled, 51 disabled).
 */
import { FederatedPointerEvent } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { isClubKickbackEnabled, openClubCatalogPage, openClubHelpPage, removeClubCenter, showClubCenter, showOfferVideo } from '#base/commands';
import { useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { getOfferCenterShowingVideo, useOfferCenterStore } from '#base/context/offer-center';
import { useBadgeImageUrl, useConfigData, useTranslation, useWindowParams } from '#base/context/system';
import { useOwnClubSubscription, useOwnUserFigure, useOwnUserGender } from '#base/context/user';
import { GetDesktopSize, getGlobalRect, TemplateWindow, useAvatarImageTexture } from '#base/theme';
import { CLUB_STATUS_ACTIVE, GetFriendlyTime, replaceFirst, resolveClubStatus } from '#base/utils';

import { catalogTemplateId } from '../page/catalogTemplates';
import { CatalogClubCenterBreakdownView, ClubCenterBreakdownPlacement } from './CatalogClubCenterBreakdownView';

/** The bubble's margin and its window's size. */
const BREAKDOWN_MARGIN = 8;
const BREAKDOWN_WIDTH = 374;
const BREAKDOWN_HEIGHT = 146;
/**
 * The post-it's size, and where in it `special_breakdown_link` keeps its right edge and its top (the
 * link sizes to its text from the right): the post-it is found from the clicked link.
 */
const POSTIT_WIDTH = 222;
const POSTIT_HEIGHT = 150;
const BREAKDOWN_LINK_RIGHT = 207;
const BREAKDOWN_LINK_TOP = 120;

export const CatalogClubCenterView = () => {
    const kickback = useCatalogStore(x => x.clubKickbackData);
    const giftsAvailable = useCatalogStore(x => x.clubCenterGiftsAvailable);
    const badgeId = useCatalogStore(x => x.clubBadgeId);
    // `HabboClubCenter.indicateVideoAvailable`: what the offer centre last said, and whether its video is up.
    const videoAvailable = useOfferCenterStore(x => x.videoAvailable);
    const showingVideo = useOfferCenterStore(getOfferCenterShowingVideo);
    const subscription = useOwnClubSubscription();
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const config = useConfigData();
    const badgeUrl = useBadgeImageUrl();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const [ breakdown, setBreakdown ] = useState<ClubCenterBreakdownPlacement | undefined>(undefined);
    // The figure cut to its own bounds.
    const avatar = useAvatarImageTexture(figure, gender, { direction: 4, cropped: true });

    const { openedAt } = useWindowParams('club_center');
    const created = useRef(false);

    // An open club centre is not built again, but its data is asked for again when old (bought
    // something, or opened from the purse again).
    useEffect(() => {
        showClubCenter(send, store, performance.now(), !created.current);

        created.current = true;
    }, [ send, store, openedAt ]);

    const kickbackEnabled = isClubKickbackEnabled(config);
    const status = resolveClubStatus(subscription);
    const formatMinutes = (minutes: number) => GetFriendlyTime(t, minutes * 60, '.short');
    const formatDays = (days: number) => GetFriendlyTime(t, days * 86400, '.short');
    const isActive = (status === CLUB_STATUS_ACTIVE);

    let statusInfo = '';
    let paydayTime = '';
    let paydaySum = 0;

    if (kickback) {
        statusInfo = t(`hccenter.status.${status}.info`, `hccenter.status.${status}.info`);
        statusInfo = replaceFirst(statusInfo, '%timeleft%', formatMinutes(subscription.minutesUntilExpiration));
        statusInfo = replaceFirst(statusInfo, '%joindate%', kickback.firstSubscriptionDate);
        statusInfo = replaceFirst(statusInfo, '%streakduration%', formatDays(kickback.currentHcStreak));
        paydayTime = (kickback.timeUntilPayday < 60) ? t('hccenter.special.time.soon', 'hccenter.special.time.soon') : formatMinutes(kickback.timeUntilPayday);
        paydaySum = kickback.creditRewardForMonthlySpent + kickback.creditRewardForStreakBonus;
    }

    const showAmount = !!kickback && kickbackEnabled && (paydaySum > 0);
    const giftsWaiting = isActive && (giftsAvailable > 0);
    const giftInfo = giftsWaiting ? replaceFirst(t('hccenter.unclaimedgifts', 'hccenter.unclaimedgifts'), '%unclaimedgifts%', giftsAvailable) : t('hccenter.gift.info', 'hccenter.gift.info');

    /** Hides the breakdown when it is up, else places it beside the post-it. */
    const toggleBreakdown = (event: FederatedPointerEvent) => {
        if (breakdown) {
            setBreakdown(undefined);

            return;
        }

        if (!kickback) return;

        const link = getGlobalRect(event.currentTarget);
        const postit = { x: link.x + link.width - BREAKDOWN_LINK_RIGHT, y: link.y - BREAKDOWN_LINK_TOP, width: POSTIT_WIDTH, height: POSTIT_HEIGHT };
        const pointRight = (GetDesktopSize().width < (postit.x + postit.width + BREAKDOWN_WIDTH + BREAKDOWN_MARGIN)) && (postit.x > (BREAKDOWN_WIDTH + BREAKDOWN_MARGIN));

        setBreakdown({
            x: pointRight ? (postit.x - (BREAKDOWN_WIDTH + BREAKDOWN_MARGIN)) : (postit.x + postit.width + BREAKDOWN_MARGIN),
            y: postit.y + (postit.height * 0.5) - (BREAKDOWN_HEIGHT * 0.5),
            pointer: pointRight ? 'right' : 'left',
        });
    };

    return (
        <>
            <TemplateWindow
                id={catalogTemplateId('club_center_xml')}
                frame={{ id: 'hc_center', centered: true, rememberPosition: false, onClose: () => removeClubCenter(store) }}
                bindings={{
                    // What `hccenter.activity.enabled` removes, or hides until the data is in.
                    special_content: { visible: kickbackEnabled },
                    special_content_postit: { visible: kickbackEnabled },
                    special_breakdown_link: { visible: showAmount, onPointerTap: toggleBreakdown },
                    special_amount_icon: { visible: showAmount, asset: 'habbo-window-manager-com-hc_center_hc_center_icon_credits' },
                    special_amount_title: { visible: showAmount },
                    special_amount_content: { visible: showAmount, caption: showAmount ? replaceFirst(t('hccenter.special.sum', 'hccenter.special.sum'), '%credits%', paydaySum) : '' },
                    special_time_content: { visible: !!kickback && kickbackEnabled, caption: paydayTime },
                    btn_earn: { visible: videoAvailable, disabled: showingVideo, onPointerTap: showOfferVideo },
                    avatar: {
                        children: avatar.texture && (
                            <pixiSprite
                                texture={avatar.texture}
                                scale={2}
                                eventMode="none"
                            />
                        ),
                    },

                    status_title: { caption: `\${hccenter.status.${status}}` },
                    status_info: { caption: statusInfo },
                    hc_badge: { asset: (kickback && badgeId) ? badgeUrl(badgeId) : '' },
                    btn_gift: { caption: giftsWaiting ? '${hccenter.btn.gifts.redeem}' : '${hccenter.btn.gifts.view}', onPointerTap: () => openClubCatalogPage('club_gifts') },
                    gift_info: { caption: giftInfo },
                    btn_buy: { caption: isActive ? '${hccenter.btn.extend}' : '${hccenter.btn.buy}', onPointerTap: () => openClubCatalogPage('hc_membership') },

                    special_infolink: { onPointerTap: () => openClubHelpPage(send, 'hcpayday') },
                    general_infolink: { onPointerTap: () => openClubHelpPage(send, 'habboclub') },
                }}
            />
            {breakdown && kickback && (
                <CatalogClubCenterBreakdownView
                    kickback={kickback}
                    placement={breakdown}
                    onPaydayHelp={() => openClubHelpPage(send, 'hcpayday')}
                    onClose={() => setBreakdown(undefined)}
                />
            )}
        </>
    );
};
