/**
 * The achievement resolution furni's picker: AS3 `quest/AchievementsResolutionController` over the
 * `habbo-quest-engine-com/AchievementsResolutions` template. The achievements the furni offers, each an
 * `AchievementSimple` (`populateAchievementGrid`), the picked one's badge, texts and level below them
 * (`selectAchievement`), and the time left to finish it. One that cannot be picked has its badge greyed
 * and its reason in the save button's place (`disable`).
 */
import type { IAchievementResolutionData } from '@nitrodevco/nitro-packets';

import { saveAchievementResolution } from '#base/commands';
import { useAchievementResolutionsActions, useAchievementResolutionsStore } from '#base/context/achievements';
import { useWebSocketContext } from '#base/context/communication';
import { useBadgeImageUrl, useBadgePointLimits, useTranslation } from '#base/context/system';
import { useSecondsClock } from '#base/hooks';
import { CountdownWidget, TemplateItem, TemplateWindow, useTemplateFrame, useTemplateLibrary } from '#base/theme';
import { getBadgeDesc, getBadgeName } from '#base/utils';
import { QUEST_LIBRARY } from '#base/views/quests/questEntries';

/** `AchievementResolutionData.enabled`: the state of an achievement that can be picked. */
const STATE_ENABLED = 0;

export const AchievementResolutionsView = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const badgeUrl = useBadgeImageUrl();
    const badgePointLimits = useBadgePointLimits();
    const template = useTemplateLibrary(QUEST_LIBRARY)?.[`${QUEST_LIBRARY}/AchievementSimple`];
    const picker = useAchievementResolutionsStore(x => x.picker);
    const position = useAchievementResolutionsStore(x => x.pickerPosition);
    const selectedId = useAchievementResolutionsStore(x => x.selectedAchievementId);
    const { selectAchievement, setPickerPosition, setPickerVisible } = useAchievementResolutionsActions();
    const now = useSecondsClock();
    const close = () => setPickerVisible(false);
    const frame = useTemplateFrame({ id: 'achievement_resolutions', centered: !position, defaultPosition: position, rememberPosition: false, onPositionChange: setPickerPosition, onClose: close });

    if (!picker || !template) return null;

    const badge = ({ badgeId, state }: IAchievementResolutionData) => ({ visible: true, asset: badgeUrl(badgeId), greyscale: state !== STATE_ENABLED });
    const items = picker.achievements.map((achievement): TemplateItem => ({
        key: String(achievement.achievementId),
        from: template,
        bindings: {
            achievement_pic_bitmap: badge(achievement),
            bg_selected_bitmap: { visible: achievement.achievementId === selectedId },
            bg_region: { onPointerTap: () => selectAchievement(achievement.achievementId) },
        },
    }));
    const selected = picker.achievements.find(achievement => achievement.achievementId === selectedId);
    const enabled = selected?.state === STATE_ENABLED;

    return (
        <TemplateWindow
            id={`${QUEST_LIBRARY}/AchievementsResolutions`}
            frame={frame}
            bindings={{
                achievements: { items },
                achievement_badge: selected ? badge(selected) : { visible: false },
                'achievement.name': { caption: selected && getBadgeName(t, selected.badgeId) },
                'achievement.description': { caption: selected && getBadgeDesc(t, selected.badgeId, badgePointLimits) },
                'achievement.level': { caption: selected && String(selected.level) },
                save_button: { visible: enabled, onPointerTap: () => saveAchievementResolution(send) },
                'disabled.reason': { visible: !enabled, caption: selected && `\${resolution.disabled.${selected.state}}` },
                countdown_widget: {
                    children: (
                        <CountdownWidget
                            seconds={picker.endTime - ((now - picker.receivedAt) / 1000)}
                            layout={{ position: 'absolute', left: 0, top: 0 }}
                        />
                    ),
                },
            }}
        />
    );
};
