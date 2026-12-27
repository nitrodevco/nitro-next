import { SLIDER_CONVERTER_ECHO, TEAM_HAS_SCORE_MAX, TeamHasScoreConditionForm, WiredElementView } from '#base/wired';

import { WiredSliderSection } from '../../kit/WiredSliderSection';
import { ComparisonSection } from '../shared/ComparisonSection';
import { TeamSection } from '../shared/TeamSection';

export const TeamHasScoreView: WiredElementView<TeamHasScoreConditionForm> = ({ form, setForm }) => (
    <>
        <TeamSection
            firstLabel="${wiredfurni.params.team.triggerer}"
            selected={form.team}
            onSelect={team => setForm({ team })}
        />
        <ComparisonSection
            selected={form.comparison}
            onSelect={comparison => setForm({ comparison })}
        />
        <WiredSliderSection
            titleKey="wiredfurni.params.setscore2"
            unitKey="points"
            converter={SLIDER_CONVERTER_ECHO}
            min={0}
            max={TEAM_HAS_SCORE_MAX}
            step={1}
            value={form.score}
            onChange={score => setForm({ score })}
        />
    </>
);
