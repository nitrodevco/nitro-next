/**
 * The quest completed dialog: AS3 `quest/QuestCompleted` over the
 * `habbo-quest-engine-com/QuestCompletedDialog` template, filled as `prepare` fills it. The last quest
 * of a campaign gets the campaign's title, caption, picture, "more quests" and the twinkles over the
 * picture (`update`: `_animation.restart()`); any other the next quest button, the reward icon and,
 * with a reward, the catalogue link. The description is as tall as its text, the window growing with it.
 */
import type { IQuestMessageData } from '@nitrodevco/nitro-packets';
import { useMemo } from 'react';

import { moreQuests, nextQuest } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { findTemplateChild, measureTemplateText, TemplateWindow, useTemplateFrame, useTemplateLibrary } from '#base/theme';
import { configReader } from '#base/utils';

import { campaignPicture, QUEST_LIBRARY } from './questEntries';
import { QuestTwinkleView } from './QuestTwinkleView';

/** `QuestCompleted.TEXT_HEIGHT_SPACING` and `MIN_DESC_HEIGHT`. */
const TEXT_HEIGHT_SPACING = 5;
const MIN_DESC_HEIGHT = 31;

/** `QuestMessageData.lastQuestInCampaign`. */
const isLastQuestInCampaign = (quest: IQuestMessageData) => quest.completedQuestsInCampaign >= quest.questCountInCampaign;

export const QuestCompletedView = ({ quest }: { quest: IQuestMessageData }) => {
    const t = useTranslation();
    const config = useConfigData();
    const templates = useTemplateLibrary(QUEST_LIBRARY);
    const { send } = useWebSocketContext();
    const { showWindow } = useWindowActions();
    // `close` tag: `onNextQuest`.
    const frame = useTemplateFrame({ id: 'quest_completed', centered: true, onClose: () => nextQuest(send) });

    const last = isLastQuestInCampaign(quest);
    const campaignNameKey = `quests.${quest.campaignCode}.name`;
    const category = t(campaignNameKey, campaignNameKey);
    // `getActivityPointName`: the currency's text key, then its text.
    const currencyKey = configReader(config).configString(`activitypoint.name.${quest.activityPointType}`);
    const currencyname = t(currencyKey, currencyKey);
    const titleKey = last ? 'quests.completed.campaign.title' : 'quests.completed.quest.title';
    const descKey = `quests.${quest.campaignCode}.${quest.localizationCode}.completed`;
    const description = t(descKey, descKey);

    // `prepare`: `desc_txt.height = max(31, textHeight + 5)`, the window as much taller.
    const template = templates?.[`${QUEST_LIBRARY}/QuestCompletedDialog`];
    const descElement = template && findTemplateChild(template.elements, 'desc_txt');
    const descHeight = useMemo(() => {
        if (!descElement) return 0;

        // The window's `int` height truncates the exact `textHeight`.
        return Math.trunc(Math.max(MIN_DESC_HEIGHT, (measureTemplateText(descElement, description, descElement.width)?.textHeight ?? 0) + TEXT_HEIGHT_SPACING));
    }, [ descElement, description ]);

    if (!template || !descElement) return null;

    return (
        <TemplateWindow
            id={`${QUEST_LIBRARY}/QuestCompletedDialog`}
            frame={frame}
            height={template.height + descHeight - descElement.height}
            arrange={({ find }) => find('desc_txt')?.setHeight(descHeight)}
            bindings={{
                '': { caption: t(titleKey, titleKey, { category }) },
                catalog_link_txt: { caption: t('quests.completed.cataloglink', '', { currencyname }) },
                reward_txt: {
                    caption: t('quests.completed.reward', 'quests.completed.reward', { amount: String(quest.rewardCurrencyAmount), currencyname }),
                    visible: (quest.activityPointType >= 0) && (quest.rewardCurrencyAmount > 0),
                },
                congrats_txt: { caption: t(last ? 'quests.completed.campaign.caption' : 'quests.completed.quest.caption') },
                more_quests_button: { visible: last, onPointerTap: () => moreQuests(send) },
                next_quest_button: { visible: !last, onPointerTap: () => nextQuest(send) },
                // `onCatalogLink` -> `HabboQuestEngine.openCatalog`: the quest's page, else the catalogue.
                catalog_link_region: {
                    visible: !last && (quest.rewardCurrencyAmount > 0),
                    onPointerTap: () => showWindow('catalog', quest.catalogPageName ? { pageName: quest.catalogPageName } : undefined),
                },
                reward_icon: { visible: !last },
                campaign_reward_icon: { visible: last },
                // `setupCampaignImage(window, quest, last)`.
                campaign_pic_bitmap: { visible: last, asset: last ? campaignPicture(quest) : undefined },
                twinkle_bitmap: { children: last && <QuestTwinkleView /> },
                desc_txt: { caption: description },
            }}
        />
    );
};
