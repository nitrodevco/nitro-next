/**
 * Build 140's sample picker (`UnknownAbstractSectionPreset_9ff764`): the pack, the number of its sample
 * or a variable that holds it, and nine buttons that play the pack's samples. "Use this sample" types
 * the one heard last into the field, and is off until one was heard; another pack starts over.
 *
 * The sound stops when another one is asked for, the pack changes or the dialog goes.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import { useEffect, useState } from 'react';

import { previewWiredSample, setWiredMergedSourceType } from '#base/commands';
import { useSystemStore } from '#base/context/system';
import { getWiredSampleId, WIRED_SAMPLE_SETS, WIRED_SAMPLES_PER_SET } from '#base/sound';
import { findTraxPackFurni, type WiredValueOrVariableState } from '#base/wired';

import { WiredButton } from '../../../kit/WiredButton';
import { WiredPaddedContainer } from '../../../kit/WiredPaddedContainer';
import { WiredSection } from '../../../kit/WiredSection';
import { WiredSimpleList } from '../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../kit/WiredStyleContext';
import { WiredText } from '../../../kit/WiredText';
import { WiredValueOrVariableSection } from '../../../kit/WiredValueOrVariableSection';
import { WiredTraxPackIcon } from './WiredTraxPackIcon';
import { WiredTraxPackPicker } from './WiredTraxPackPicker';
import { WiredTraxSampleButton } from './WiredTraxSampleButton';

const GRID_SIDE = 3;
const GRID_SPACING = 3;
const GRID = Array.from({ length: GRID_SIDE }, (_, index) => index);
/** No sample was heard yet. */
const NONE = 0;

export interface WiredTraxSampleSectionProps {
    pack: number;
    onPickPack: (pack: number) => void;
    sample: WiredValueOrVariableState;
    onChangeSample: (sample: WiredValueOrVariableState) => void;
    /** "Use this sample", with its number in the pack. */
    onUseSample: (position: number) => void;
    /** The merged input source of the sample's variable, and the targets it offers. */
    mergedId: number;
    sourceTypeOptions: readonly number[];
    variables: readonly IWiredVariable[] | null | undefined;
    roomId: number;
}

export const WiredTraxSampleSection = ({ pack, onPickPack, sample, onChangeSample, onUseSample, mergedId, sourceTypeOptions, variables, roomId }: WiredTraxSampleSectionProps) => {
    const { sectionSpacing } = useWiredStyle();
    const furniId = useSystemStore(x => findTraxPackFurni(x.floorItems, pack)?.id);
    const [ pickerOpen, setPickerOpen ] = useState(false);
    const [ heard, setHeard ] = useState(NONE);
    const packIndex = WIRED_SAMPLE_SETS.indexOf(pack);

    useEffect(() => () => previewWiredSample(NONE), []);

    const pickPack = (next: number) => {
        previewWiredSample(NONE);
        setHeard(NONE);
        setPickerOpen(false);
        onPickPack(next);
    };

    const hear = (position: number) => {
        previewWiredSample(getWiredSampleId(pack, position));
        setHeard(position);
    };

    return (
        <>
            <WiredSection
                title=""
                headerVisible={false}
            >
                <WiredPaddedContainer
                    left={0}
                    top={sectionSpacing}
                    right={0}
                    bottom={sectionSpacing}
                >
                    <WiredSimpleList>
                        <WiredSimpleList
                            vertical={false}
                            centerVertically
                        >
                            <WiredTraxPackIcon furniId={furniId} />
                            <WiredButton
                                label="${wiredfurni.params.trax_sound.pick_pack}"
                                onPress={() => setPickerOpen(true)}
                            />
                        </WiredSimpleList>
                        <WiredText
                            text="${wiredfurni.params.trax_sound.sample}"
                            bold
                        />
                        <WiredValueOrVariableSection
                            title={null}
                            mergedId={mergedId}
                            sourceTypeOptions={sourceTypeOptions}
                            min={1}
                            max={WIRED_SAMPLES_PER_SET}
                            state={sample}
                            onChange={onChangeSample}
                            onSourceTypeSelect={sourceType => setWiredMergedSourceType(mergedId, sourceType)}
                            variables={variables}
                            roomId={roomId}
                        />
                        <WiredSimpleList
                            vertical={false}
                            centerVertically
                        >
                            <WiredSimpleList
                                vertical={false}
                                staticWidth="content"
                            >
                                <WiredSimpleList
                                    spacing={GRID_SPACING}
                                    layout={{ flexGrow: 0, flexShrink: 0, flexBasis: 'auto' }}
                                >
                                    {GRID.map(row => (
                                        <WiredSimpleList
                                            key={row}
                                            vertical={false}
                                            staticWidth="content"
                                            spacing={GRID_SPACING}
                                        >
                                            {GRID.map((column) => {
                                                const position = (row * GRID_SIDE) + column + 1;

                                                return (
                                                    <WiredTraxSampleButton
                                                        key={position}
                                                        packIndex={packIndex}
                                                        position={position}
                                                        selected={heard === position}
                                                        onPress={() => hear(position)}
                                                    />
                                                );
                                            })}
                                        </WiredSimpleList>
                                    ))}
                                </WiredSimpleList>
                            </WiredSimpleList>
                            <WiredButton
                                label="${wiredfurni.params.trax_sound.use_sample}"
                                onPress={() => onUseSample(heard)}
                                disabled={heard === NONE}
                            />
                        </WiredSimpleList>
                    </WiredSimpleList>
                </WiredPaddedContainer>
            </WiredSection>
            {pickerOpen && (
                <WiredTraxPackPicker
                    onPick={pickPack}
                    onClose={() => setPickerOpen(false)}
                />
            )}
        </>
    );
};
