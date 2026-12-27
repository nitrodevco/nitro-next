/**
 * What the reception's quest widgets send when clicked: the daily quest's, the concurrent users
 * goal's reward and the hall of fame's room link.
 */
import { ActivateQuestComposer, CancelQuestComposer, ForwardToACompetitionRoomComposer, GetConcurrentUsersGoalProgressComposer, GetConcurrentUsersRewardComposer, GetDailyQuestComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';

/** The `index`th daily quest of a difficulty. */
export const requestDailyQuest = (send: Send, easy: boolean, index: number) => send(new GetDailyQuestComposer({ easy, index }));

/** Accepts the offered quest outside a room. */
export const activateDailyQuest = (send: Send, questId: number) => send(new ActivateQuestComposer({ questId }));

/** Gives up the accepted quest. */
export const cancelDailyQuest = (send: Send) => send(new CancelQuestComposer({}));

/** The reward, then the progress again. */
export const redeemConcurrentUsersReward = (send: Send) => {
    send(new GetConcurrentUsersRewardComposer({}));
    send(new GetConcurrentUsersGoalProgressComposer({}));
};

/** The leader's competition room. */
export const goToHallOfFameRoom = (send: Send, goalCode: string, userId: number) => send(new ForwardToACompetitionRoomComposer({ goalCode, userId }));
