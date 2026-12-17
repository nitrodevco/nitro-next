/**
 * `UnknownDefaultActionType_84d688.buildInputs` (build 140, "give effect": the usage info and the
 * effect) and `UnknownDefaultActionType_13d796.buildInputs` (the sandbox one: the usage info and the
 * effect's number).
 */
import { SANDBOX_EFFECT_MAX_ID, type SandboxEffectActionForm, type UserEffectForm, type WiredElementView } from '#base/wired';

import { WiredNumberInput } from '../../kit/WiredNumberInput';
import { WiredSection } from '../../kit/WiredSection';
import { WiredUsageInfoSection } from '../../kit/WiredUsageInfoSection';
import { UserEffectSection } from '../shared/UserEffectSection';

export const GiveUserEffectView: WiredElementView<UserEffectForm> = ({ form, setForm, triggerable }) => (
    <>
        <WiredUsageInfoSection text="${wiredfurni.params.user_effect.usage_info}" />
        <UserEffectSection
            triggerable={triggerable}
            selected={form.selected}
            onSelect={selected => setForm({ selected })}
        />
    </>
);

export const GiveSandboxEffectView: WiredElementView<SandboxEffectActionForm> = ({ form, setForm }) => (
    <>
        <WiredUsageInfoSection text="${wiredfurni.params.user_effect.sandbox_usage_info}" />
        <WiredSection title="${wiredfurni.params.give_effect.id}">
            <WiredNumberInput
                value={form.effectId}
                onChange={effectId => setForm({ effectId })}
                min={0}
                max={SANDBOX_EFFECT_MAX_ID}
            />
        </WiredSection>
    </>
);
