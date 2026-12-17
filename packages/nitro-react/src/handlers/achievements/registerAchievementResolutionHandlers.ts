/** The achievement resolution furni's packets: AS3 `quest/IncomingMessages` on to `AchievementsResolutionController`. */
import { AchievementEventMessage, AchievementResolutionCompletedMessage, AchievementResolutionProgressMessage, AchievementResolutionsMessage, HabboAchievementNotificationMessage } from '@nitrodevco/nitro-packets';

import { refreshAchievementResolution } from '#base/commands';
import { achievementResolutionsStore } from '#base/context/achievements';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerAchievementResolutionHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { reset, showPicker, showProgress, showCompleted } = achievementResolutionsStore.getState();

    reset();
    const unsubscribe = subscribeAll(subscribe, [
        on(AchievementResolutionsMessage, data => showPicker({ ...data, receivedAt: performance.now() })),
        on(AchievementResolutionProgressMessage, data => showProgress({ ...data, receivedAt: performance.now() })),
        on(AchievementResolutionCompletedMessage, data => showCompleted({ ...data, receivedAt: performance.now() })),
        on(HabboAchievementNotificationMessage, ({ data }) => refreshAchievementResolution(send, data.type)),
        on(AchievementEventMessage, data => refreshAchievementResolution(send, data.achievement.achievementId)),
    ]);

    return () => {
        unsubscribe();
        reset();
    };
};
