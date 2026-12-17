/**
 * `UnknownDefaultActionType_1da837.buildInputs` (build 140, "play trax sample") - the sample picker,
 * then whose pack it is out of (the one picked here, or the furni source's) and who hears it.
 */
import { getMergedSourceOptions, getWiredRoomVariables, playTraxSoundAction, type PlayTraxSoundActionForm, TRAX_SOUND_CONFIGURED_PACK, TRAX_SOUND_CUSTOM_AUDIENCE, TRAX_SOUND_CUSTOM_PACK, TRAX_SOUND_EVERYONE, type WiredElementView, withTraxSample } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { useWiredStyle } from '../../kit/WiredStyleContext';
import { WiredText } from '../../kit/WiredText';
import { WiredTraxSampleSection } from './shared/WiredTraxSampleSection';

/** The merged source of the sample's variable. */
const SAMPLE_SOURCE = 0;

export const PlayTraxSoundView: WiredElementView<PlayTraxSoundActionForm> = ({ form, setForm, triggerable, ctx }) => {
    const { softTextColor } = useWiredStyle();

    return (
        <>
            <WiredTraxSampleSection
                pack={form.pack}
                onPickPack={pack => setForm({ pack })}
                sample={form.sample}
                onChangeSample={sample => setForm({ sample })}
                onUseSample={position => setForm(current => withTraxSample(current, position))}
                mergedId={SAMPLE_SOURCE}
                sourceTypeOptions={getMergedSourceOptions(playTraxSoundAction, form, SAMPLE_SOURCE, ctx)}
                variables={getWiredRoomVariables(triggerable)}
                roomId={ctx.roomId}
            />
            <WiredSection title="${wiredfurni.params.trax_sound.pack_source}">
                <WiredRadioGroup
                    options={[
                        {
                            id: TRAX_SOUND_CONFIGURED_PACK,
                            label: '${wiredfurni.params.trax_sound.configured}',
                            extraUnder: (
                                <WiredText
                                    text="${wiredfurni.params.trax_sound.pack_required}"
                                    color={softTextColor}
                                />
                            ),
                        },
                        { id: TRAX_SOUND_CUSTOM_PACK, label: '${wiredfurni.params.trax_sound.custom_pack}' },
                    ]}
                    selected={form.packSource}
                    onSelect={packSource => setForm({ packSource })}
                />
            </WiredSection>
            <WiredSection title="${wiredfurni.params.trax_sound.audience}">
                <WiredRadioGroup
                    options={[
                        { id: TRAX_SOUND_EVERYONE, label: '${wiredfurni.params.trax_sound.everyone}' },
                        { id: TRAX_SOUND_CUSTOM_AUDIENCE, label: '${wiredfurni.params.trax_sound.custom_audience}' },
                    ]}
                    selected={form.audience}
                    onSelect={audience => setForm({ audience })}
                />
            </WiredSection>
        </>
    );
};
