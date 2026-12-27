/**
 * How a variable placeholder is written into a text: its number or its connected text
 * (`VariablePlaceholderModeSection`). The second has an explanation at half blend that stays
 * readable while the option is not selected.
 *
 * Controlled: the boxes set `textModeDisabled` while the chosen variable has no text connector, and
 * clear `textMode` in the same form update, as Flash does.
 */
import { WiredNoDisable } from './WiredNoDisable';
import { WiredRadioGroup } from './WiredRadioGroup';
import { WiredSection } from './WiredSection';
import { WiredText } from './WiredText';

export interface WiredVariablePlaceholderModeSectionProps {
    /** A literal or `${key}`. */
    title: string;
    textMode: boolean;
    onChange: (textMode: boolean) => void;
    textModeDisabled?: boolean;
}

export const WiredVariablePlaceholderModeSection = ({ title, textMode, onChange, textModeDisabled = false }: WiredVariablePlaceholderModeSectionProps) => (
    <WiredSection title={title}>
        <WiredRadioGroup
            selected={textMode ? 1 : 0}
            onSelect={id => onChange(id === 1)}
            options={[
                { id: 0, label: '${wiredfurni.params.texts.variable_display_type.1}' },
                {
                    id: 1,
                    label: '${wiredfurni.params.texts.variable_display_type.2}',
                    disabled: textModeDisabled,
                    extraUnder: (
                        <WiredNoDisable>
                            <WiredText
                                text="${wiredfurni.params.texts.variable_display_type.2.info}"
                                halfBlend={true}
                            />
                        </WiredNoDisable>
                    ),
                },
            ]}
        />
    </WiredSection>
);
