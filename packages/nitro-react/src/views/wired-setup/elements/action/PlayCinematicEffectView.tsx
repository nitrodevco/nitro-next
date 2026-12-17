/**
 * `UnknownDefaultActionType_3ab8e5.buildInputs`, which is its settings preset
 * (`UnknownWiredUIPreset_8186c5`, build 140) - the effect, with a warning for the ones that only show
 * while wired controls the camera, and its settings: how long, how strong (not for "clear") and the
 * camera shake (only for the shock).
 */
import { canCinematicEffectStay, CINEMATIC_EFFECT_DURATION, CINEMATIC_EFFECT_STAYS, CINEMATIC_EFFECT_STRENGTH, CINEMATIC_EFFECT_TIMED, CINEMATIC_EFFECTS, hasCinematicEffectShake, hasCinematicEffectStrength, needsCinematicCamera, type PlayCinematicEffectActionForm, type WiredElementView, withCinematicEffect } from '#base/wired';

import { WiredCheckboxOption } from '../../kit/WiredCheckboxOption';
import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredNamedNumberInput } from '../../kit/WiredNamedNumberInput';
import { WiredNumberInput } from '../../kit/WiredNumberInput';
import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';
import { useWiredStyle } from '../../kit/WiredStyleContext';
import { WiredText } from '../../kit/WiredText';

const EFFECT_OPTIONS = CINEMATIC_EFFECTS.map(id => ({ id, label: `\${wiredfurni.params.cinematic.fx.${id}}` }));

export const PlayCinematicEffectView: WiredElementView<PlayCinematicEffectActionForm> = ({ form, setForm }) => {
    const { warningTextColor } = useWiredStyle();

    return (
        <>
            <WiredSection title="${wiredfurni.params.cinematic.fx.type}">
                <WiredSimpleList>
                    <WiredDropdown
                        options={EFFECT_OPTIONS}
                        selected={form.effect}
                        onSelect={effect => setForm(current => withCinematicEffect(current, effect))}
                        caption="${wiredfurni.params.cinematic.fx.type}"
                    />
                    {needsCinematicCamera(form.effect) && (
                        <WiredText
                            text="${wiredfurni.params.cinematic.fx.camera_control_warning}"
                            color={warningTextColor}
                        />
                    )}
                </WiredSimpleList>
            </WiredSection>
            <WiredSection title="${wiredfurni.params.cinematic.fx.settings}">
                <WiredSimpleList>
                    <WiredRadioGroup
                        options={[
                            {
                                id: CINEMATIC_EFFECT_TIMED,
                                label: '${wiredfurni.params.cinematic.duration}',
                                extra: (
                                    <WiredNumberInput
                                        value={form.duration}
                                        onChange={duration => setForm({ duration })}
                                        {...CINEMATIC_EFFECT_DURATION}
                                    />
                                ),
                            },
                            { id: CINEMATIC_EFFECT_STAYS, label: '${wiredfurni.params.cinematic.fx.duration.stay_active}', disabled: !canCinematicEffectStay(form.effect) },
                        ]}
                        selected={form.durationMode}
                        onSelect={durationMode => setForm({ durationMode })}
                    />
                    {hasCinematicEffectStrength(form.effect) && (
                        <WiredNamedNumberInput
                            name="${wiredfurni.params.cinematic.fx.strength}"
                            value={form.strength}
                            onChange={strength => setForm({ strength })}
                            {...CINEMATIC_EFFECT_STRENGTH}
                        />
                    )}
                    {hasCinematicEffectShake(form.effect) && (
                        <WiredCheckboxOption
                            label="${wiredfurni.params.cinematic.fx.shake}"
                            selected={form.shake}
                            onToggle={shake => setForm({ shake })}
                            last={false}
                        />
                    )}
                </WiredSimpleList>
            </WiredSection>
        </>
    );
};
