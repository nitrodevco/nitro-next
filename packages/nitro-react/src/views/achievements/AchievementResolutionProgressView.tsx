/**
 * How far a running achievement resolution is: AS3 `quest/AchievementResolutionProgressView` over the
 * `habbo-quest-engine-com/AchievementResolutionProgress` template - the badge to reach with its texts,
 * the bar (`setProgress`), the time left, and the button that starts the furni over.
 */
import type { AchievementResolutionProgressMessageType } from '@nitrodevco/nitro-packets';

import { resetAchievementResolution } from '#base/commands';
import { useAchievementResolutionsActions, useAchievementResolutionsStore } from '#base/context/achievements';
import { useWebSocketContext } from '#base/context/communication';
import { useBadgeImageUrl, useBadgePointLimits, useTranslation } from '#base/context/system';
import { useSecondsClock } from '#base/hooks';
import { CountdownWidget, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';
import { getBadgeDesc, getBadgeName } from '#base/utils';
import { QUEST_LIBRARY } from '#base/views/quests/questEntries';

export const AchievementResolutionProgressView = ({ progress }: { progress: AchievementResolutionProgressMessageType & { receivedAt: number } }) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const badgeUrl = useBadgeImageUrl();
    const badgePointLimits = useBadgePointLimits();
    const position = useAchievementResolutionsStore(x => x.progressPosition);
    const { closeProgress, setProgressPosition } = useAchievementResolutionsActions();
    const now = useSecondsClock();
    const frame = useTemplateFrame({ id: 'achievement_resolution_progress', centered: !position, defaultPosition: position, rememberPosition: false, onPositionChange: setProgressPosition, onClose: closeProgress });

    const { requiredLevelBadgeCode, userProgress, totalProgress, endTime, receivedAt } = progress;
    const ratio = Math.min(1, (totalProgress > 0) ? (userProgress / totalProgress) : 0);
    // `achieved_mid.width`: the layout's times the progress.
    const arrange = ({ find }: TemplateWindows) => {
        const bar = find('achieved_mid');

        bar?.setWidth(Math.trunc(bar.width * ratio));
    };

    return (
        <TemplateWindow
            id={`${QUEST_LIBRARY}/AchievementResolutionProgress`}
            frame={frame}
            arrange={arrange}
            parameters={{ 'resolution.progress.progress': { progress: String(userProgress), total: String(totalProgress) } }}
            bindings={{
                achievement_badge: { visible: true, asset: badgeUrl(requiredLevelBadgeCode) },
                'achievement.name': { caption: getBadgeName(t, requiredLevelBadgeCode) },
                'achievement.desc': { caption: getBadgeDesc(t, requiredLevelBadgeCode, badgePointLimits) },
                achieved_left: { visible: ratio > 0 },
                achieved_mid: { visible: ratio > 0 },
                achieved_right: { visible: ratio === 1 },
                reset_button: { onPointerTap: () => resetAchievementResolution(send) },
                time_left_widget: {
                    children: (
                        <CountdownWidget
                            seconds={endTime - ((now - receivedAt) / 1000)}
                            layout={{ position: 'absolute', left: 0, top: 0 }}
                        />
                    ),
                },
            }}
        />
    );
};
