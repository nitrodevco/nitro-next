import { ActorIsInTeamConditionForm, WiredElementView } from '#base/wired';

import { TeamSection } from '../shared/TeamSection';

export const ActorIsInTeamView: WiredElementView<ActorIsInTeamConditionForm> = ({ form, setForm }) => (
    <TeamSection
        firstLabel="${wiredfurni.params.team.any}"
        selected={form.team}
        onSelect={team => setForm({ team })}
    />
);
