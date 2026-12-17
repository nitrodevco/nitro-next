/**
 * `UnknownDefaultTriggerConf_c515e4.buildInputs` with its preset `UnknownWiredUIPreset_7f9c20` (build
 * 140) - the `wired.ui.input.title` section: a row per input, each a drop-down with sub menus and its
 * remove button (off while it is the only row), and "add" under them until there are ten. Removing a
 * row moves the ones under it up.
 */
import { buildWiredUiInputOptions, WIRED_UI_INPUT_MAX_ROWS, type WiredElementView, type WiredUiInputTriggerForm } from '#base/wired';

import { WiredAssetButton } from '../../kit/WiredAssetButton';
import { WiredButton } from '../../kit/WiredButton';
import { WiredHierarchicalDropdown } from '../../kit/WiredHierarchicalDropdown';
import { WiredSection } from '../../kit/WiredSection';
import { WiredSimpleList } from '../../kit/WiredSimpleList';

export const WiredUiInputView: WiredElementView<WiredUiInputTriggerForm> = ({ form, setForm, triggerable }) => {
    const options = buildWiredUiInputOptions(triggerable.wiredContext.wiredUiInputs ?? []);

    return (
        <WiredSection title="${wired.ui.input.title}">
            <WiredSimpleList>
                {form.inputs.map((input, index) => (
                    // A row is its place: removing one moves the values, not the rows.
                    <WiredSimpleList
                        key={index}
                        vertical={false}
                        centerVertically
                    >
                        <WiredHierarchicalDropdown
                            options={options}
                            value={input}
                            onSelect={value => setForm(({ inputs }) => ({ inputs: inputs.with(index, value) }))}
                        />
                        <WiredAssetButton
                            asset="input_remove"
                            tooltip="${wired.ui.input.remove}"
                            onPress={() => setForm(({ inputs }) => ({ inputs: inputs.toSpliced(index, 1) }))}
                            disabled={form.inputs.length <= 1}
                        />
                    </WiredSimpleList>
                ))}
                {(form.inputs.length < WIRED_UI_INPUT_MAX_ROWS) && (
                    <WiredButton
                        label="${wired.ui.input.add}"
                        onPress={() => setForm(({ inputs }) => ({ inputs: [ ...inputs, '' ] }))}
                    />
                )}
            </WiredSimpleList>
        </WiredSection>
    );
};
