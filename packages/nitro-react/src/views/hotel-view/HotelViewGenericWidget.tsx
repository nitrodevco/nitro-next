/**
 * A reception promo built from two hotel variables (`GenericWidget`): `conf`, the column's elements as
 * `type,args...` separated by `;`, and `layout`, where the column, the bitmap and the widget go.
 *
 * A floating element sits on the widget at its own x/y instead of in the column. An unknown type is
 * skipped. What the elements need from the server is asked for by `registerHotelViewHandlers`.
 *
 * Not ported: the room competition window, which the competition buttons enable again in Flash.
 */
import { useState } from 'react';

import { goToCompetitionRoom, goToHomeRoom, goToPrivateRoom, goToPromotedRoom, openCatalogExternalLink, openClientLink, openClubCenter, openCreditsHabblet, requestHotelViewBadge, submitCompetitionRoom } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import {
    hotelViewBadgeRequestCode,
    hotelViewColorableBindings,
    hotelViewColorableFormat,
    HotelViewCommonSettings,
    hotelViewGenericConf,
    HotelViewGenericElement,
    hotelViewPaneWidths,
    hotelViewProperty,
    HotelViewSecondsUntil,
    hotelViewTimerTimeStr,
    isFloatingHotelViewQuestElement,
    isWideHotelViewSlot,
    LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS,
    parseHotelViewGenericConf,
    parseHotelViewGenericLayout,
    useConfigData,
    useSystemStore,
    useWindowActions,
} from '#base/context/system';
import { useSecondsClock } from '#base/hooks';
import { Box, CountdownWidget, RunningNumberWidget, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplateLibrary } from '#base/theme';

import { hotelViewInt } from './hotelViewInt';
import { configureHotelViewLayout, HOTEL_VIEW_LIBRARY, hotelViewLayoutBitmap, hotelViewTemplate, hotelViewTemplateId, positionAfterAndStretch } from './hotelViewTemplate';
import { HOTEL_VIEW_QUEST_ELEMENT_LAYOUTS, useHotelViewQuestElements } from './useHotelViewQuestElements';

const ELEMENT_LAYOUTS: Readonly<Record<string, string>> = {
    caption: 'element_caption',
    subcaption: 'element_subcaption',
    bodytext: 'element_bodytext',
    title: 'element_title',
    spacing: 'element_spacing',
    image: 'element_image',
    rewardbadge: 'element_rewardbadge',
    catalogbutton: 'element_button',
    internallinkbutton: 'element_button',
    promotedroombutton: 'element_button',
    gotoroombutton: 'element_button',
    gotohomeroombutton: 'element_button',
    gotocompetitionroombutton: 'element_button',
    submitcompetitionroom: 'element_button',
    credithabbletbutton: 'element_button',
    buyvipbutton: 'element_button',
    requestbadgebutton: 'element_button',
    requestbadgebuttonsecond: 'element_button',
    requestbadgebuttonthird: 'element_button',
    requestbadgebuttonfourth: 'element_button',
    requestbadgebuttonfifth: 'element_button',
    link: 'element_link',
    customtimer: 'element_timer',
    communitygoaltimer: 'element_timer',
    communitygoalscore: 'element_community_goal_score',
    ...HOTEL_VIEW_QUEST_ELEMENT_LAYOUTS,
};

/** Placed on the widget at its own position rather than in the column. */
const isFloating = ({ type, args }: HotelViewGenericElement, wide: boolean): boolean => {
    if (LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS.has(type)) return (args.length > 4) ? (args[4] === 'true') : true;

    switch (type) {
        case 'customtimer':
        case 'communitygoaltimer':
            return args[0] === 'true';
        case 'title':
            return wide || ((args.length > 1) && (args[1] === 'true'));
        case 'communitygoalscore':
            return args[3] === 'true';
        default:
            return isFloatingHotelViewQuestElement({ type, args });
    }
};

/** The first progress after the reception opens shows at once; later ones are counted up to. */
const CommunityGoalScore = ({ digits, updateFrequency }: { digits: number; updateFrequency: number }) => {
    const goal = useSystemStore(x => x.hotelViewCommunityGoal);
    const [ seen, setSeen ] = useState(() => ({ goal, initial: goal?.communityTotalScore, answered: false }));

    if (goal && (seen.goal !== goal)) setSeen({ goal, initial: seen.answered ? seen.initial : goal.communityTotalScore, answered: true });

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0 }}>
            <RunningNumberWidget
                number={goal?.communityTotalScore ?? 0}
                initialNumber={seen.initial}
                digits={digits}
                updateFrequency={updateFrequency}
            />
        </Box>
    );
};

export interface HotelViewGenericWidgetProps {
    slot: number;
    /** The code the slot's schedule chose, or null for a slot's own generic widget. */
    code: string | null;
    settings: HotelViewCommonSettings;
}

export const HotelViewGenericWidget = ({ slot, code, settings }: HotelViewGenericWidgetProps) => {
    const config = useConfigData();
    const { send } = useWebSocketContext();
    const { showWindow, hideWindow } = useWindowActions();
    const templates = useTemplateLibrary(HOTEL_VIEW_LIBRARY);
    const secondsUntil = useSystemStore(x => x.hotelViewSecondsUntil);
    const communityGoal = useSystemStore(x => x.hotelViewCommunityGoal);
    const communityGoalReceivedAt = useSystemStore(x => x.hotelViewCommunityGoalReceivedAt);
    const badgeRequestsFulfilled = useSystemStore(x => x.hotelViewBadgeRequestsFulfilled);
    const competitionEntry = useSystemStore(x => x.hotelViewCompetitionEntry);
    const now = useSecondsClock();
    const panes = hotelViewPaneWidths(config);
    const wide = isWideHotelViewSlot(slot);
    const paneWidth = wide ? panes.left : panes.right;
    const imageLibrary = hotelViewProperty(config, 'image.library.url');
    const elements = parseHotelViewGenericConf(hotelViewGenericConf(config, slot, code, 'conf'));
    const layout = parseHotelViewGenericLayout(hotelViewGenericConf(config, slot, code, 'layout'));
    const colorable = (bindings: TemplateBindings, names: readonly string[]) => hotelViewColorableBindings(settings, names, bindings);
    const questElements = useHotelViewQuestElements(elements, settings);

    /** The countdown and the caption for its state; neither before the first answer. */
    const timerBindings = (args: string[], received: HotelViewSecondsUntil | undefined): TemplateBindings => {
        const seconds = received ? Math.max(0, received.seconds - ((now - received.receivedAt) / 1000)) : 0;
        const caption = received ? ((received.seconds > 0) ? args[3] : args[4]) : '';

        return colorable({
            timer_caption_txt: { visible: !!caption, caption: caption ? `\${${caption}}` : '' },
            countdown_widget: {
                visible: !!received && (received.seconds > 0),
                children: (
                    <CountdownWidget
                        seconds={seconds}
                        colorableFormat={hotelViewColorableFormat(settings)}
                        layout={{ position: 'absolute', left: 0, top: 0 }}
                    />
                ),
            },
        }, [ 'timer_caption_txt' ]);
    };

    /** No time left once the goal has expired. */
    const communityGoalTimer: HotelViewSecondsUntil | undefined = communityGoal
        ? { seconds: communityGoal.hasGoalExpired ? 0 : communityGoal.timeRemainingInSeconds, receivedAt: communityGoalReceivedAt }
        : undefined;

    const placeFloating = (element: HotelViewGenericElement, xArg: number) => ({ root }: TemplateWindows) => {
        if (!isFloating(element, wide)) return;

        root()?.setX(hotelViewInt(element.args[xArg]));
        root()?.setY(hotelViewInt(element.args[xArg + 1]));
    };

    const buttonClick = ({ type, args }: HotelViewGenericElement): (() => void) | undefined => {
        if (LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS.has(type)) return () => requestHotelViewBadge(send, args[1] ?? '');

        switch (type) {
            case 'promotedroombutton':
                return () => goToPromotedRoom(send, args[1]);
            case 'gotoroombutton':
                return () => goToPrivateRoom(send, hotelViewInt(args[1]));
            case 'gotohomeroombutton':
                return () => goToHomeRoom(send);
            case 'gotocompetitionroombutton':
                return () => goToCompetitionRoom(send, args[1] ?? '');
            case 'submitcompetitionroom':
                return () => submitCompetitionRoom(send, competitionEntry);
            case 'credithabbletbutton':
                return () => openCreditsHabblet();
            case 'buyvipbutton':
                return () => openClubCenter(send);
            default:
                return undefined;
        }
    };

    /** The element's window, or `undefined` for an unknown type. */
    const elementItem = (element: HotelViewGenericElement, index: number): TemplateItem | undefined => {
        const from = hotelViewTemplate(templates, ELEMENT_LAYOUTS[element.type] ?? '');
        const { type, args } = element;
        const key = `${index}_${type}`;

        if (!from) return undefined;

        if (LANDING_VIEW_ELEMENT_REQUESTBADGEBUTTONS.has(type)) {
            return {
                key,
                from,
                bindings: {
                    // Hidden once the server says this request is fulfilled.
                    '': { caption: `\${${args[0]}}`, visible: !badgeRequestsFulfilled[hotelViewBadgeRequestCode(element)], onPointerTap: buttonClick(element) },
                },
                arrange: ({ root }) => {
                    root()?.setX(hotelViewInt(args[2]));
                    root()?.setY(hotelViewInt(args[3]));
                },
            };
        }

        switch (type) {
            case 'caption':
            case 'subcaption':
            case 'bodytext':
                return {
                    key,
                    from,
                    bindings: colorable({ '': { caption: `\${${questElements.textKey(element, index) ?? args[0]}}` } }, [ '' ]),
                    arrange: ({ root }) => {
                        if (args.length > 1) root()?.setWidth(hotelViewInt(args[1]));
                    },
                };
            case 'title':
                return {
                    key,
                    from,
                    bindings: colorable({ title_txt: { caption: `\${${args[0]}}` } }, [ 'title_txt' ]),
                    arrange: (windows) => {
                        positionAfterAndStretch(windows, 'title_txt', 'hdr_line');

                        // A floating title is as wide as its pane.
                        if (isFloating(element, wide)) windows.root()?.setWidth(paneWidth);
                    },
                };
            case 'spacing':
                return { key, from, arrange: ({ root }) => root()?.setHeight(hotelViewInt(args[0])) };
            case 'image':
                return {
                    key,
                    from,
                    bindings: { '': { asset: `${imageLibrary}${args[0] ?? ''}` } },
                    arrange: ({ root }) => root()?.setX(hotelViewInt(args[1])),
                };
            case 'rewardbadge':
                return {
                    key,
                    from,
                    bindings: colorable({
                        badge_desc: { caption: '' },
                        badge_image: { asset: `${imageLibrary}album1584/${args[0] ?? ''}.png` },
                    }, [ 'badge_desc' ]),
                };
            case 'catalogbutton':
            case 'internallinkbutton':
                return {
                    key,
                    from,
                    bindings: {
                        '': {
                            caption: `\${${args[0]}}`,
                            onPointerTap: () => {
                                if (type === 'internallinkbutton') {
                                    openClientLink(send, args[1] ?? '');

                                    return;
                                }

                                // The normal catalogue replaces the Builders Club one.
                                hideWindow('builders_catalog');

                                if (args[1]) showWindow('catalog', { pageName: args[1] });
                                else showWindow('catalog');
                            },
                        },
                    },
                };
            case 'submitcompetitionroom':
                return {
                    key,
                    from,
                    // The second caption once the user is part of the competition.
                    bindings: { '': { caption: `\${${competitionEntry?.isPartOf ? args[1] : args[0]}}`, onPointerTap: buttonClick(element) } },
                };
            case 'promotedroombutton':
            case 'gotoroombutton':
            case 'gotohomeroombutton':
            case 'gotocompetitionroombutton':
            case 'credithabbletbutton':
            case 'buyvipbutton':
                return { key, from, bindings: { '': { caption: `\${${args[0]}}`, onPointerTap: buttonClick(element) } } };
            case 'link':
                return {
                    key,
                    from,
                    // Flash hit-tests this region by its drawn pixels, so only the text takes the press, not the
                    // 252 wide row. The text's own box stands for that here.
                    bindings: colorable({
                        link_txt: { caption: `\${${args[0]}}`, onPointerTap: () => openCatalogExternalLink(args[1] ?? '') },
                    }, [ 'link_txt' ]),
                };
            case 'customtimer':
                return { key, from, bindings: timerBindings(args, secondsUntil[hotelViewTimerTimeStr(element)]), arrange: placeFloating(element, 1) };
            case 'communitygoaltimer':
                return { key, from, bindings: timerBindings(args, communityGoalTimer), arrange: placeFloating(element, 1) };
            case 'communitygoalscore':
                return {
                    key,
                    from,
                    bindings: {
                        running_number_widget: {
                            children: (
                                <CommunityGoalScore
                                    digits={hotelViewInt(args[0])}
                                    updateFrequency={hotelViewInt(args[1])}
                                />
                            ),
                        },
                    },
                    arrange: placeFloating(element, 4),
                };
            default:
                // The quest elements, or `undefined`.
                return questElements.item(element, key, from);
        }
    };

    const items = elements.flatMap((element, index) => {
        const item = elementItem(element, index);

        return item ? [ { item, floating: isFloating(element, wide) } ] : [];
    });
    const bitmapUri = hotelViewLayoutBitmap(layout);

    const arrange = (windows: TemplateWindows) => configureHotelViewLayout(windows, layout, wide, paneWidth);

    return (
        <TemplateWindow
            id={hotelViewTemplateId('generic_widget')}
            bindings={{
                '': { added: items.filter(entry => entry.floating).map(entry => entry.item) },
                bitmap: { asset: bitmapUri },
                // Each element goes after the last and only lengthens the column.
                content_container: { items: items.filter(entry => !entry.floating).map(entry => ({ ...entry.item, append: true })) },
            }}
            arrange={arrange}
            parameters={questElements.parameters}
        />
    );
};
