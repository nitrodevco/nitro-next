/**
 * What the reception's widgets do when clicked, where that is more than opening a window, and the
 * reception's answer to `CATALOG_INVISIBLE_PAGE_VISITED`.
 */
import { CommunityGoalVoteComposer, ForwardToARandomPromotedRoomComposer, ForwardToASubmittableRoomComposer, ForwardToRandomCompetitionRoomComposer, IsUserPartOfCompetitionMessageType, PromoArticleData, RequestABadgeComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { hotelViewProperty, PROMO_ARTICLE_LINK_CLIENT, PROMO_ARTICLE_LINK_WEB, systemStore } from '#base/context/system';
import { openHabboMainPage } from '#base/utils';

import { goToPrivateRoom } from '../navigator/navigatorCommands';
import { openClientLink } from './clientLinkCommands';

/** A web link opens its page in the hotel's `habboMain` window; a client link goes to the link router. */
export const followPromoArticleLink = (send: Send, article: PromoArticleData) => {
    switch (article.linkType) {
        case PROMO_ARTICLE_LINK_WEB:
            openHabboMainPage(article.linkContent);

            return;
        case PROMO_ARTICLE_LINK_CLIENT:
            openClientLink(send, article.linkContent);
    }
};

/** `landing.view.roomcategory`: the promoted rooms' category when a `promotedroombutton` names none. */
const ROOM_CATEGORY_KEY = 'landing.view.roomcategory';

/**
 * A random promoted room of the category, or with none, of `landing.view.roomcategory`. With neither
 * nothing is sent.
 */
export const goToPromotedRoom = (send: Send, category: string | undefined) => {
    const { config } = systemStore.getState();
    const resolved = category ?? ((ROOM_CATEGORY_KEY in config) ? hotelViewProperty(config, ROOM_CATEGORY_KEY) : undefined);

    if (resolved !== undefined) send(new ForwardToARandomPromotedRoomComposer({ category: resolved }));
};

export const requestHotelViewBadge = (send: Send, requestCode: string) => send(new RequestABadgeComposer({ requestCode }));

/**
 * A random room entered in the goal's competition.
 *
 * Not ported: the room competition window.
 */
export const goToCompetitionRoom = (send: Send, goalCode: string) => send(new ForwardToRandomCompetitionRoomComposer({ goalCode }));

/**
 * The user's own entered room when the last `IsUserPartOfCompetitionMessage` says there is one, else
 * a room the server lets them submit.
 */
export const submitCompetitionRoom = (send: Send, entry: IsUserPartOfCompetitionMessageType | undefined) => {
    if (entry?.isPartOf) goToPrivateRoom(send, entry.targetId);
    else send(new ForwardToASubmittableRoomComposer({}));
};

/**
 * A catalogue page that exists but is hidden was visited: a visible reception is activated again, so
 * the expiring page widget can ask which page expires first now.
 */
export const catalogInvisiblePageVisited = () => systemStore.getState().reactivateHotelView();

/** The option voted for, 1 or 2. */
export const voteCommunityGoal = (send: Send, vote: number) => send(new CommunityGoalVoteComposer({ vote }));
