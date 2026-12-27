/**
 * The searchable tree dropdown a wired box chooses a variable with (`VariablePickerPreset`). Closed
 * it is a 22px field showing the selected variable's name; a click opens
 * `WiredVariablePickerExpandedView` in a popup above the dialog.
 *
 * The popup drops from the closed field's own position: `search_wrapper_expanded` is at y 0 inside
 * its row container, and a window's `y` is local, so Flash subtracts nothing. The tab row therefore
 * covers the closed field, and the search field and tree hang below it. Reading the row's y instead
 * would ride the popup 20px up, with the closed field inside it.
 *
 * Controlled: the selection is a `WiredVariablePickerState` in the element's form, and `onChange`
 * hands back the next state together with the variable. Text typed but never confirmed is resolved
 * when the popup closes: a press outside takes the variable whose name was typed and otherwise
 * restores the selection's name; Escape does the same but also clears the selection for an emptied
 * field.
 *
 * `variables` is the room's list. See `WiredVariablePickerModel` for why variables `filter` rejects
 * are listed greyed out rather than hidden. The "recent" tab reads `WiredVariablePickerHistory` for
 * `roomId`.
 */
import { IWiredVariable } from '@nitrodevco/nitro-packets';
import { Container } from 'pixi.js';
import { useRef, useState, useSyncExternalStore } from 'react';

import { useTranslation } from '#base/context/system';
import { Border, Box, BoxLayout, FloatingPopup, getGlobalRect, Icon, Region, ThemeText, useLayoutSize } from '#base/theme';
import { determineInitialVariablePickerTab, filterPickerVariables, findPickerVariableByDisplayName, findVariableById, getVariablePickerHistory, selectPickerVariable, subscribeVariablePickerHistory, VARIABLE_PICKER_TAB_SEARCH, WiredVariableFilter, WiredVariablePickerState } from '#base/wired';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredFillLayout } from './useWiredFillLayout';
import { useWiredStyle } from './WiredStyleContext';
import { WiredVariablePickerExpandedView } from './WiredVariablePickerExpandedView';

/** The field region's height. */
const FIELD_HEIGHT = 20;
const FIELD_MARGIN_LEFT = 7;
const FIELD_MARGIN_TOP = 3;

export interface WiredVariablePickerProps {
    variables: readonly IWiredVariable[] | null | undefined;
    state: WiredVariablePickerState;
    onChange: (state: WiredVariablePickerState, variable: IWiredVariable | null) => void;
    filter?: WiredVariableFilter;
    roomId: number;
    disabled?: boolean;
    layout?: BoxLayout;
}

export const WiredVariablePicker = ({ variables, state, onChange, filter, roomId, disabled: ownDisabled, layout }: WiredVariablePickerProps) => {
    const t = useTranslation();
    const style = useWiredStyle();
    const disabled = useWiredDisabled(ownDisabled);
    const fillLayout = useWiredFillLayout();
    const anchorRef = useRef<Container>(null);
    const [ fieldNode, setFieldNode ] = useState<Container | null>(null);
    const fieldWidth = Math.floor(useLayoutSize(fieldNode).width);
    const [ expanded, setExpanded ] = useState<{ x: number; y: number; width: number } | null>(null);
    const [ query, setQuery ] = useState('');
    const [ tabId, setTabId ] = useState<number | null>(null);
    const history = useSyncExternalStore(subscribeVariablePickerHistory, () => getVariablePickerHistory(roomId, state.target));

    // Illumina draws the picker with its input border, every other style with border 12.
    const borderVariant = (style.name === 'illumina') ? '105' : '12';
    const pickerVariables = filterPickerVariables(variables, state.target, state.initialVariableId);
    const selected = findVariableById(pickerVariables, state.variableId);

    const select = (variable: IWiredVariable | null, keepOpen: boolean) => {
        if (!keepOpen) setExpanded(null);

        setQuery(variable?.variableName ?? '');
        onChange(selectPickerVariable(state, variable), variable);
    };

    const expand = () => {
        const anchor = anchorRef.current;

        if (!anchor || disabled) return;

        const rect = getGlobalRect(anchor);

        setQuery(selected?.variableName ?? '');
        setTabId(current => current ?? determineInitialVariablePickerTab(selected));
        setExpanded({ x: rect.x, y: rect.y, width: rect.width });
    };

    /** Closing with text that was typed but not confirmed; `clearsEmpty` is for Escape. */
    const close = (clearsEmpty: boolean) => {
        const typed = findPickerVariableByDisplayName(pickerVariables, query, filter);

        setExpanded(null);

        if (typed && (typed.variableId !== state.variableId)) return select(typed, false);

        if (clearsEmpty && (query === '') && selected) select(null, false);
    };

    return (
        <Box
            ref={anchorRef}
            alpha={wiredDisabledAlpha(disabled)}
            layout={{ ...fillLayout, height: 22, ...layout }}
        >
            {/* Left in place under the open picker, which covers it: the popup is not drawn until it is laid out. */}
            <Border
                variant={borderVariant}
                layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: 22 }}
            >
                <Region
                    ref={setFieldNode}
                    cursor={disabled ? 'default' : 'pointer'}
                    onPointerTap={expand}
                    layout={{ position: 'absolute', left: 0, top: 1, width: '100%', height: FIELD_HEIGHT }}
                >
                    {/*
                     * The placeholder: the field's size at its margins, word wrapped and cut at the
                     * field.
                     */}
                    {(fieldWidth > 0) && (
                        <ThemeText
                            text={selected?.variableName ?? t('wiredfurni.variable_picker.search', 'wiredfurni.variable_picker.search')}
                            textOptions={{ fill: selected ? '#000000' : '#808080', wordWrap: true, wordWrapWidth: Math.max(1, fieldWidth - FIELD_MARGIN_LEFT - 4) }}
                            flashFormat={{ antiAliasType: 'advanced' }}
                            verticalAlign="top"
                            clip
                            layout={{ position: 'absolute', left: FIELD_MARGIN_LEFT, top: FIELD_MARGIN_TOP, width: fieldWidth - FIELD_MARGIN_LEFT, height: FIELD_HEIGHT - FIELD_MARGIN_TOP }}
                        />
                    )}
                </Region>
                <Icon
                    variant={7}
                    tintColor="#777777"
                    layout={{ position: 'absolute', right: 8, top: 9 }}
                />
            </Border>
            {expanded && (
                <FloatingPopup
                    x={expanded.x}
                    y={expanded.y}
                    onOutsideClick={() => close(false)}
                >
                    <WiredVariablePickerExpandedView
                        x={expanded.x}
                        y={expanded.y}
                        width={expanded.width}
                        borderVariant={borderVariant}
                        pickerVariables={pickerVariables}
                        history={history}
                        filter={filter}
                        query={query}
                        tabId={tabId ?? determineInitialVariablePickerTab(selected)}
                        onQueryChange={(value) => {
                            setQuery(value);
                            setTabId(VARIABLE_PICKER_TAB_SEARCH);
                        }}
                        onTabChange={setTabId}
                        onSelect={select}
                        onEscape={() => close(true)}
                    />
                </FloatingPopup>
            )}
        </Box>
    );
};
