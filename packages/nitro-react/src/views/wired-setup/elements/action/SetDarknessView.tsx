/**
 * `UnknownDefaultActionType_85751c.buildInputs` (build 140, "darkness") - on or off, the light (how
 * dark, how far), its shape and edge, and how it comes. Turning it off greys the light's three
 * sections (`unk_6e754c`).
 */
import { setWiredMergedSourceType } from '#base/commands';
import { DARKNESS_AMOUNT_RANGE, DARKNESS_AMOUNT_SOURCE, DARKNESS_RADIUS_RANGE, DARKNESS_RADIUS_SOURCE, getMergedSourceOptions, getWiredRoomVariables, isDarknessTurnedOff, setDarknessAction, type SetDarknessActionForm, type WiredElementView } from '#base/wired';

import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';
import { WiredValueOrVariableSection } from '../../kit/WiredValueOrVariableSection';

type DarknessChoice = 'action' | 'shape' | 'edge' | 'transition';

/** How many entries each dropdown has. */
const CHOICES: Record<DarknessChoice, number> = { action: 2, shape: 4, edge: 3, transition: 2 };

interface ChoiceSectionProps {
    choice: DarknessChoice;
    selected: number;
    onSelect: (selected: number) => void;
    disabled?: boolean;
}

/** A section whose dropdown says the same as its title until something is chosen. */
const ChoiceSection = ({ choice, selected, onSelect, disabled }: ChoiceSectionProps) => {
    const key = `wiredfurni.params.darkness.${choice}`;

    return (
        <WiredSection
            title={`\${${key}}`}
            disabled={disabled}
        >
            <WiredDropdown
                options={Array.from({ length: CHOICES[choice] }, (_, id) => ({ id, label: `\${${key}.${id}}` }))}
                selected={selected}
                onSelect={onSelect}
                caption={`\${${key}}`}
            />
        </WiredSection>
    );
};

export const SetDarknessView: WiredElementView<SetDarknessActionForm> = ({ form, setForm, triggerable, ctx }) => {
    const variables = getWiredRoomVariables(triggerable);
    const turnedOff = isDarknessTurnedOff(form);

    return (
        <>
            <ChoiceSection
                choice="action"
                selected={form.action}
                onSelect={action => setForm({ action })}
            />
            <WiredSection
                title="${wiredfurni.params.darkness.light}"
                disabled={turnedOff}
            >
                <WiredSimpleList>
                    <WiredValueOrVariableSection
                        title="${wiredfurni.params.darkness.amount}"
                        mergedId={DARKNESS_AMOUNT_SOURCE}
                        sourceTypeOptions={getMergedSourceOptions(setDarknessAction, form, DARKNESS_AMOUNT_SOURCE, ctx)}
                        min={DARKNESS_AMOUNT_RANGE.min}
                        max={DARKNESS_AMOUNT_RANGE.max}
                        state={form.amount}
                        onChange={amount => setForm({ amount })}
                        onSourceTypeSelect={sourceType => setWiredMergedSourceType(DARKNESS_AMOUNT_SOURCE, sourceType)}
                        variables={variables}
                        roomId={ctx.roomId}
                        splitterVisible={false}
                    />
                    <WiredValueOrVariableSection
                        title="${wiredfurni.params.darkness.radius}"
                        mergedId={DARKNESS_RADIUS_SOURCE}
                        sourceTypeOptions={getMergedSourceOptions(setDarknessAction, form, DARKNESS_RADIUS_SOURCE, ctx)}
                        min={DARKNESS_RADIUS_RANGE.min}
                        max={DARKNESS_RADIUS_RANGE.max}
                        state={form.radius}
                        onChange={radius => setForm({ radius })}
                        onSourceTypeSelect={sourceType => setWiredMergedSourceType(DARKNESS_RADIUS_SOURCE, sourceType)}
                        variables={variables}
                        roomId={ctx.roomId}
                        splitterVisible={false}
                    />
                </WiredSimpleList>
            </WiredSection>
            <ChoiceSection
                choice="shape"
                selected={form.shape}
                onSelect={shape => setForm({ shape })}
                disabled={turnedOff}
            />
            <ChoiceSection
                choice="edge"
                selected={form.edge}
                onSelect={edge => setForm({ edge })}
                disabled={turnedOff}
            />
            <ChoiceSection
                choice="transition"
                selected={form.transition}
                onSelect={transition => setForm({ transition })}
            />
        </>
    );
};
