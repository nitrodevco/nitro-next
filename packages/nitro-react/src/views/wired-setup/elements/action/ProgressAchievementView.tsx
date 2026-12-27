/**
 * The options are the room's achievements from the `WiredEnvironment` packet, with the index as id
 * and the name itself as caption.
 */
import { setWiredMergedSourceType } from '#base/commands';
import { getWiredRoomVariables, PROGRESS_ACHIEVEMENT_SCORE_MAX, ProgressAchievementActionForm, variableReferenceSourceOptions, WiredElementView } from '#base/wired';

import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredValueOrVariableSection } from '../../kit/WiredValueOrVariableSection';

const MODE_OPTIONS = [ { id: 1, label: '${wiredfurni.params.progress_achievement.mode.1}' }, { id: 0, label: '${wiredfurni.params.progress_achievement.mode.0}' } ];

/** The merged section the score's selector switches. */
const SCORE_MERGED_ID = 0;

export const ProgressAchievementView: WiredElementView<ProgressAchievementActionForm> = ({ form, setForm, triggerable, ctx }) => {
    const achievements = ctx.achievementsInRoom;

    return (
        <>
            <WiredSection title="${wiredfurni.params.progress_achievement.name}">
                <WiredDropdown
                    options={achievements.map((name, id) => ({ id, label: name }))}
                    selected={achievements.indexOf(form.achievementName)}
                    onSelect={id => setForm({ achievementName: achievements[id] })}
                    caption="${wiredfurni.params.progress_achievement.name}"
                />
            </WiredSection>
            <WiredSection title="${wiredfurni.params.progress_achievement.mode}">
                <WiredRadioGroup
                    options={MODE_OPTIONS}
                    selected={form.mode}
                    onSelect={mode => setForm({ mode })}
                />
            </WiredSection>
            <WiredValueOrVariableSection
                title="${wiredfurni.params.progress_achievement.score}"
                mergedId={SCORE_MERGED_ID}
                sourceTypeOptions={variableReferenceSourceOptions(ctx, form.score.picker.target)}
                min={0}
                max={PROGRESS_ACHIEVEMENT_SCORE_MAX}
                state={form.score}
                onChange={score => setForm({ score })}
                onSourceTypeSelect={sourceType => setWiredMergedSourceType(SCORE_MERGED_ID, sourceType)}
                variables={getWiredRoomVariables(triggerable)}
                roomId={ctx.roomId}
            />
        </>
    );
};
