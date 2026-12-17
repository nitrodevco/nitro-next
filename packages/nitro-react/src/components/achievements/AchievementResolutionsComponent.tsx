/** Mounts AS3 `AchievementsResolutionController`'s picker, progress and completed windows. */
import { useEffect } from 'react';

import { useAchievementResolutionsActions, useAchievementResolutionsStore } from '#base/context/achievements';
import { useWebSocketContext } from '#base/context/communication';
import { AchievementResolutionCompletedView } from '#base/views/achievements/AchievementResolutionCompletedView';
import { AchievementResolutionProgressView } from '#base/views/achievements/AchievementResolutionProgressView';
import { AchievementResolutionsView } from '#base/views/achievements/AchievementResolutionsView';

export const AchievementResolutionsComponent = () => {
    const pickerVisible = useAchievementResolutionsStore(x => x.pickerVisible);
    const progress = useAchievementResolutionsStore(x => x.progress);
    const progressVisible = useAchievementResolutionsStore(x => x.progressVisible);
    const completed = useAchievementResolutionsStore(x => x.completed);
    const { reset } = useAchievementResolutionsActions();
    const { isAuthenticated, isDisconnected } = useWebSocketContext();

    useEffect(() => {
        if (isAuthenticated && !isDisconnected) return;

        reset();
    }, [ isAuthenticated, isDisconnected, reset ]);

    return (
        <>
            { pickerVisible && <AchievementResolutionsView /> }
            { progress && progressVisible && (
                <AchievementResolutionProgressView
                    key={progress.achievementId}
                    progress={progress}
                />
            ) }
            { completed && (
                <AchievementResolutionCompletedView
                    key={completed.receivedAt}
                    badgeCode={completed.badgeCode}
                />
            ) }
        </>
    );
};
