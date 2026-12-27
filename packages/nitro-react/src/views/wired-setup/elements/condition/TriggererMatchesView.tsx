import { TRIGGERER_MATCHES_ANY, TRIGGERER_MATCHES_CERTAIN, TRIGGERER_MATCHES_NAME_MAX_LENGTH, TriggererMatchesConditionForm, WiredElementView } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredTextInput } from '../../kit/WiredTextInput';
import { UserTypeSection } from '../shared/UserTypeSection';

export const TriggererMatchesView: WiredElementView<TriggererMatchesConditionForm> = ({ form, setForm }) => (
    <>
        <UserTypeSection
            selected={form.userType}
            onSelect={userType => setForm({ userType })}
        />
        <WiredSection title="${wiredfurni.params.picktriggerer}">
            <WiredRadioGroup
                options={[
                    { id: TRIGGERER_MATCHES_ANY, label: '${wiredfurni.params.anyavatar}' },
                    {
                        id: TRIGGERER_MATCHES_CERTAIN,
                        label: '${wiredfurni.params.certainavatar}',
                        extraUnder: (
                            <WiredTextInput
                                value={form.name}
                                onChange={name => setForm({ name })}
                                maxCharacters={TRIGGERER_MATCHES_NAME_MAX_LENGTH}
                                tooltip="${wiredfurni.tooltip.avatarname}"
                            />
                        ),
                    },
                ]}
                selected={form.pick}
                onSelect={pick => setForm({ pick })}
            />
        </WiredSection>
    </>
);
