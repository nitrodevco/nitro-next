/** Also the chest has item types condition. */
import { setWiredMergedSourceType } from '#base/commands';
import { CHEST_HAS_AMOUNT_MAX, chestHasAmountCondition, ChestHasAmountConditionForm, conditionMergedSourceOptions, getWiredRoomVariables, WIRED_COMPARISON_OPERATORS, WiredElementView } from '#base/wired';

import { WiredRadioGroup } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';
import { WiredValueOrVariableSection } from '../../kit/WiredValueOrVariableSection';

export const ChestHasAmountView: WiredElementView<ChestHasAmountConditionForm> = ({ form, setForm, triggerable, ctx }) => (
    <>
        <WiredSection title="${wiredfurni.params.comparison_selection}">
            <WiredRadioGroup
                options={[ ...WIRED_COMPARISON_OPERATORS ]}
                selected={form.operator}
                onSelect={operator => setForm({ operator })}
                columns={WIRED_COMPARISON_OPERATORS.length}
            />
        </WiredSection>
        <WiredValueOrVariableSection
            title="${wiredfurni.params.chest_compare_amount}"
            mergedId={0}
            sourceTypeOptions={conditionMergedSourceOptions(chestHasAmountCondition, form, 0, ctx)}
            min={0}
            max={CHEST_HAS_AMOUNT_MAX}
            state={form.amount}
            onChange={amount => setForm({ amount })}
            onSourceTypeSelect={sourceType => setWiredMergedSourceType(0, sourceType)}
            variables={getWiredRoomVariables(triggerable)}
            roomId={ctx.roomId}
        />
    </>
);
