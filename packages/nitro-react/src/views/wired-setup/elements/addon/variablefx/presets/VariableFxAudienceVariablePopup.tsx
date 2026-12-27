/**
 * The window the audience dropdown opens for "users with a variable": a variable picker, an optional
 * value (any int, 0x / 0b accepted) and save / cancel.
 *
 * Unlike in Flash it floats centred above every window, is not draggable, and closes only by its
 * close button, cancel or save, not on an outside press. Save also feeds the picker's recent tab.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { Box, FloatingPopup, Frame } from '#base/theme';
import { createVariablePickerState, getPickerSelectedVariable, rememberPickedVariables, WIRED_INT_MAX, WIRED_INT_MIN, WIRED_SOURCE_USER, WiredVariablePickerState } from '#base/wired';

import { useWiredCaption } from '../../../../kit/useWiredCaption';
import { WiredButton } from '../../../../kit/WiredButton';
import { WiredButtonRow } from '../../../../kit/WiredButtonRow';
import { WiredCheckboxGroup } from '../../../../kit/WiredCheckboxGroup';
import { WiredNamedNumberInput } from '../../../../kit/WiredNamedNumberInput';
import { WiredPaddedContainer } from '../../../../kit/WiredPaddedContainer';
import { WiredSimpleList } from '../../../../kit/WiredSimpleList';
import { WiredSpacer } from '../../../../kit/WiredSpacer';
import { useWiredStyle } from '../../../../kit/WiredStyleContext';
import { WiredVariablePicker } from '../../../../kit/WiredVariablePicker';

const WIDTH = 300;
const CONTENT_PADDING = 8;

export interface VariableFxAudienceVariablePopupProps {
    variables: readonly IWiredVariable[] | undefined;
    variableId: string;
    selectValue: boolean;
    value: number;
    roomId: number;
    onSave: (variableId: string, withValue: boolean, value: number) => void;
    onClose: () => void;
}

interface AudiencePopupState {
    picker: WiredVariablePickerState;
    selectValue: boolean;
    value: number;
}

const hasValue = (variable: IWiredVariable | null): boolean => (variable !== null) && variable.hasValue;

export const VariableFxAudienceVariablePopup = ({ variables, variableId, selectValue, value, roomId, onSave, onClose }: VariableFxAudienceVariablePopupProps) => {
    const style = useWiredStyle();
    const caption = useWiredCaption();
    // A variable without a value cannot keep "select value" ticked.
    const [ popup, setPopup ] = useState<AudiencePopupState>(() => {
        const picker = createVariablePickerState(variables, variableId, WIRED_SOURCE_USER);

        return { picker, selectValue: selectValue && hasValue(getPickerSelectedVariable(variables, picker)), value };
    });
    const selected = getPickerSelectedVariable(variables, popup.picker);
    const selectedHasValue = hasValue(selected);
    const frame = style.templates.frame;

    const save = () => {
        if (!selected) return;

        rememberPickedVariables(roomId, [ selected.variableId ], variables ?? []);
        onSave(selected.variableId, popup.selectValue && selected.hasValue, popup.value);
        onClose();
    };

    return (
        <FloatingPopup
            x={0}
            y={0}
            onOutsideClick={() => undefined}
        >
            <Frame
                id="wired-variablefx-audience"
                variant={frame.variant}
                caption={caption('${wiredfurni.params.variablefx.audience_popup.title}')}
                tintColor={style.frameColor}
                dropShadow={frame.dropShadow}
                resizeDirection="none"
                rememberPosition={false}
                centered
                onClose={onClose}
                margins={[ frame.marginLeft, frame.marginTop, frame.marginRight, frame.marginBottom ]}
                fitContent="height"
                layout={{ position: 'absolute', width: WIDTH, minWidth: WIDTH, minHeight: 0 }}
            >
                <Box layout={{ position: 'absolute', left: 0, top: 0, flexDirection: 'column', alignItems: 'stretch', width: WIDTH - frame.marginLeft - frame.marginRight }}>
                    <WiredPaddedContainer
                        left={CONTENT_PADDING}
                        top={CONTENT_PADDING}
                        right={CONTENT_PADDING}
                        bottom={CONTENT_PADDING}
                    >
                        <WiredSimpleList spacing={style.genericVerticalSpacing}>
                            <WiredVariablePicker
                                variables={variables}
                                state={popup.picker}
                                onChange={(picker, variable) => setPopup(current => ({ ...current, picker, selectValue: current.selectValue && hasValue(variable) }))}
                                roomId={roomId}
                            />
                            <WiredCheckboxGroup
                                options={[ { label: '${wiredfurni.params.variablefx.audience_popup.select_value}', selected: popup.selectValue, disabled: !selectedHasValue } ]}
                                onToggle={(id, checked) => setPopup(current => ({ ...current, selectValue: checked }))}
                            />
                            <WiredNamedNumberInput
                                name="${wiredfurni.params.variablefx.audience_popup.value}"
                                value={popup.value}
                                onChange={next => setPopup(current => ({ ...current, value: next }))}
                                min={WIRED_INT_MIN}
                                max={WIRED_INT_MAX}
                                nonDecimalNotations
                                disabled={!selectedHasValue || !popup.selectValue}
                            />
                        </WiredSimpleList>
                    </WiredPaddedContainer>
                    <WiredSpacer height={style.sectionSpacing} />
                    <WiredButtonRow>
                        <WiredButton
                            label="${wiredfurni.params.variablefx.audience_popup.save}"
                            onPress={save}
                            disabled={!selected}
                        />
                        <WiredButton
                            label="${cancel}"
                            onPress={onClose}
                        />
                    </WiredButtonRow>
                </Box>
            </Frame>
        </FloatingPopup>
    );
};
