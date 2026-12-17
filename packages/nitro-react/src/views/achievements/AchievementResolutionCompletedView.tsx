/**
 * The resolution completed dialog: AS3 `quest/AchievementResolutionCompletedView` over the
 * `habbo-quest-engine-com/AchievementResolutionCompleted` template - the badge of the level reached,
 * centred each time it is shown (`initializeWindow`).
 */
import { useAchievementResolutionsActions } from '#base/context/achievements';
import { useBadgeImageUrl } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { QUEST_LIBRARY } from '#base/views/quests/questEntries';

export const AchievementResolutionCompletedView = ({ badgeCode }: { badgeCode: string }) => {
    const badgeUrl = useBadgeImageUrl();
    const { closeCompleted } = useAchievementResolutionsActions();
    const frame = useTemplateFrame({ id: 'achievement_resolution_completed', centered: true, rememberPosition: false, onClose: closeCompleted });

    return (
        <TemplateWindow
            id={`${QUEST_LIBRARY}/AchievementResolutionCompleted`}
            frame={frame}
            bindings={{
                achievement_badge: { visible: true, asset: badgeUrl(badgeCode) },
                cancel_button: { onPointerTap: closeCompleted },
            }}
        />
    );
};
