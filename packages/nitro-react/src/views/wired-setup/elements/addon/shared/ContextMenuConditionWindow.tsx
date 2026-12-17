/**
 * The window of one variable condition of a context menu button (build 140's
 * `UnknownWiredUIPreset_2b0b17`): the variable with its input source, whether it has to exist, be
 * absent or compare, and for the last the comparison and the value or variable to compare with. Every
 * change counts at once; "OK" only closes it.
 *
 * The view claims the conditions' input sources for as long as the dialog is there, so the value's
 * section must not claim its own - it would give it back when this window closes.
 */
import { useContext } from 'react';

import { setWiredMergedSourceType } from '#base/commands';
import { CONTEXT_MENU_COMPARISONS, CONTEXT_MENU_MODE_MATCHES, type ContextMenuAddonForm, type ContextMenuCondition, contextMenuTargets, contextMenuVariableFilter, getWiredRoomVariables, WIRED_INT_MAX, WIRED_INT_MIN, type WiredElementViewProps } from '#base/wired';

import { WiredButton } from '../../../kit/WiredButton';
import { WiredDropdown } from '../../../kit/WiredDropdown';
import { WiredInputSourceClaimReactContext } from '../../../kit/wiredKitContexts';
import { WiredPaddedContainer } from '../../../kit/WiredPaddedContainer';
import { WiredPopupFrame } from '../../../kit/WiredPopupFrame';
import { WiredSection } from '../../../kit/WiredSection';
import { WiredSimpleList } from '../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../kit/WiredStyleContext';
import { WiredValueOrVariableSection } from '../../../kit/WiredValueOrVariableSection';
import { WiredVariablePicker } from '../../../kit/WiredVariablePicker';

const WINDOW_WIDTH = 250;

const MODE_OPTIONS = [ 'exists', 'absent', 'matches' ].map((mode, id) => ({ id, label: `\${wiredfurni.predicate.${mode}}` }));

/** The claims the value's section sees: its source is claimed already. */
const claimNothing = () => () => {};

export interface ContextMenuConditionWindowProps extends Pick<WiredElementViewProps<ContextMenuAddonForm>, 'form' | 'triggerable' | 'ctx'> {
    /** The condition's place in the form; its merged sources are twice that and the one after. */
    index: number;
    title: string;
    onChange: (patch: Partial<ContextMenuCondition>) => void;
    onClose: () => void;
}

export const ContextMenuConditionWindow = ({ index, title, form, onChange, onClose, triggerable, ctx }: ContextMenuConditionWindowProps) => {
    const { sectionSpacing } = useWiredStyle();
    const claims = useContext(WiredInputSourceClaimReactContext);
    const variables = getWiredRoomVariables(triggerable);
    const { mode, comparison, picker, reference } = form.conditions[index];
    const targets = contextMenuTargets(form.type);
    const variableSource = index * 2;
    const referenceSource = variableSource + 1;
    const matches = mode === CONTEXT_MENU_MODE_MATCHES;

    return (
        <WiredInputSourceClaimReactContext.Provider value={claims && { ...claims, claim: claimNothing }}>
            <WiredPopupFrame
                id={`wired-context-menu-condition-${index}`}
                title={title}
                width={WINDOW_WIDTH}
                onClose={onClose}
            >
                <WiredPaddedContainer
                    left={0}
                    top={sectionSpacing}
                    right={0}
                    bottom={0}
                >
                    <WiredSection
                        title="${wiredfurni.predicate.variable}"
                        sourceTypeSelector={{ options: targets, selected: picker.target, onSelect: target => setWiredMergedSourceType(variableSource, target) }}
                    >
                        <WiredSimpleList>
                            <WiredVariablePicker
                                variables={variables}
                                state={picker}
                                onChange={next => onChange({ picker: next })}
                                filter={contextMenuVariableFilter}
                                roomId={ctx.roomId}
                            />
                            {/* `refreshClaimedSourceVisibility`: a global variable has no holder to choose. */}
                            {(picker.target >= 0) && claims?.render(variableSource).control}
                            <WiredDropdown
                                options={MODE_OPTIONS}
                                selected={mode}
                                onSelect={next => onChange({ mode: next })}
                            />
                            {matches && (
                                <WiredDropdown
                                    options={CONTEXT_MENU_COMPARISONS}
                                    selected={comparison}
                                    onSelect={next => onChange({ comparison: next })}
                                />
                            )}
                        </WiredSimpleList>
                    </WiredSection>
                </WiredPaddedContainer>
                {matches && (
                    <WiredValueOrVariableSection
                        title="${wiredfurni.predicate.value}"
                        mergedId={referenceSource}
                        sourceTypeOptions={targets}
                        min={WIRED_INT_MIN}
                        max={WIRED_INT_MAX}
                        state={reference}
                        onChange={next => onChange({ reference: next })}
                        onSourceTypeSelect={target => setWiredMergedSourceType(referenceSource, target)}
                        variables={variables}
                        roomId={ctx.roomId}
                        variableFilter={contextMenuVariableFilter}
                    />
                )}
                <WiredButton
                    label="${generic.ok}"
                    onPress={onClose}
                />
            </WiredPopupFrame>
        </WiredInputSourceClaimReactContext.Provider>
    );
};
