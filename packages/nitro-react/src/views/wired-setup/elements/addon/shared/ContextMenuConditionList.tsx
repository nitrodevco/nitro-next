/**
 * One of a context menu button's two condition lists (build 140's `UnknownWiredUIPreset_cf70a8`): how
 * many of its three it uses in the header, what an empty list means or "all of these", a row per
 * condition - its text, which opens its window, and the remove button - and "add", which opens the
 * window of the new one.
 */
import { useState } from 'react';

import { CONTEXT_MENU_LIST_CONDITIONS, type ContextMenuAddonForm, type ContextMenuCondition, contextMenuConditionIndex, contextMenuConditionSummary, resetContextMenuCondition, type WiredElementViewProps } from '#base/wired';

import { WiredAssetButton } from '../../../kit/WiredAssetButton';
import { WiredButton } from '../../../kit/WiredButton';
import { WiredSection } from '../../../kit/WiredSection';
import { WiredSimpleList } from '../../../kit/WiredSimpleList';
import { useWiredStyle } from '../../../kit/WiredStyleContext';
import { WiredText } from '../../../kit/WiredText';
import { ContextMenuConditionWindow } from './ContextMenuConditionWindow';

const ROW_SPACING = 5;

export interface ContextMenuConditionListProps extends WiredElementViewProps<ContextMenuAddonForm> {
    /** Which of the two lists. */
    list: number;
    /** A `${key}`, as the hint is; the conditions' windows have it too. */
    title: string;
    emptyHint: string;
}

export const ContextMenuConditionList = ({ form, setForm, triggerable, ctx, list, title, emptyHint }: ContextMenuConditionListProps) => {
    const { softTextColor } = useWiredStyle();
    // The conditions whose window is open.
    const [ openIndexes, setOpenIndexes ] = useState<readonly number[]>([]);
    const indexes = Array.from({ length: CONTEXT_MENU_LIST_CONDITIONS }, (_, position) => contextMenuConditionIndex(list, position));
    const used = indexes.filter(index => form.conditions[index].enabled);
    const free = indexes.find(index => !form.conditions[index].enabled);

    const open = (index: number) => setOpenIndexes(current => [ ...current.filter(x => x !== index), index ]);
    const close = (index: number) => setOpenIndexes(current => current.filter(x => x !== index));
    const change = (index: number, patch: Partial<ContextMenuCondition>) => setForm(current => ({ ...current, conditions: current.conditions.with(index, { ...current.conditions[index], ...patch }) }));
    const reset = (index: number, enabled: boolean) => setForm(current => ({ ...current, conditions: current.conditions.with(index, resetContextMenuCondition(current.type, ctx.roomVariables, enabled)) }));

    const add = (index: number) => {
        reset(index, true);
        open(index);
    };

    const remove = (index: number) => {
        close(index);
        reset(index, false);
    };

    return (
        <>
            <WiredSection
                title={title}
                headerOptions={(
                    <WiredText
                        text={ctx.localize('wiredfurni.context_menu.conditions.count', { count: String(used.length), max: String(CONTEXT_MENU_LIST_CONDITIONS) })}
                        mode="stretch"
                    />
                )}
            >
                <WiredSimpleList spacing={ROW_SPACING}>
                    <WiredText
                        text={(used.length === 0) ? emptyHint : '${wiredfurni.context_menu.conditions.all}'}
                        color={softTextColor}
                    />
                    {used.map(index => (
                        <WiredSimpleList
                            key={index}
                            vertical={false}
                            centerVertically
                        >
                            <WiredButton
                                label={contextMenuConditionSummary(form.conditions[index], ctx)}
                                onPress={() => open(index)}
                            />
                            <WiredAssetButton
                                asset="input_remove"
                                tooltip="${wiredfurni.context_menu.conditions.remove}"
                                onPress={() => remove(index)}
                            />
                        </WiredSimpleList>
                    ))}
                    {(free !== undefined) && (
                        <WiredButton
                            label="${wiredfurni.context_menu.conditions.add}"
                            onPress={() => add(free)}
                        />
                    )}
                </WiredSimpleList>
            </WiredSection>
            {openIndexes.map(index => (
                <ContextMenuConditionWindow
                    key={index}
                    index={index}
                    title={title}
                    form={form}
                    onChange={patch => change(index, patch)}
                    onClose={() => close(index)}
                    triggerable={triggerable}
                    ctx={ctx}
                />
            ))}
        </>
    );
};
