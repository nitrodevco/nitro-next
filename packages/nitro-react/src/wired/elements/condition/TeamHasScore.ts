/**
 * A team's score compares to a number (`wf_cnd_team_has_score`).
 *
 * Int params: `[ team, score, comparison ]`. The team is 0 for the triggering user's team
 * (`team.triggerer`) or 1 to 4, the score 0 to 1000 and the comparison 0 less than, 1 equal, 2
 * greater than (`comparison.0` to `.2`).
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { ConditionCodes } from './conditionCodes';

export const TEAM_HAS_SCORE_MAX = 1000;

export interface TeamHasScoreConditionForm {
    team: number;
    score: number;
    comparison: number;
}

export const teamHasScoreCondition: WiredElementDefinition<TeamHasScoreConditionForm> = {
    holder: 'condition',
    code: ConditionCodes.TEAM_HAS_SCORE,
    createForm: triggerable => ({
        team: getWiredInt(triggerable, 0),
        score: clampSliderValue(getWiredInt(triggerable, 1), 0, TEAM_HAS_SCORE_MAX),
        comparison: getWiredInt(triggerable, 2),
    }),
    readIntParams: form => [ form.team, form.score, form.comparison ],
};
