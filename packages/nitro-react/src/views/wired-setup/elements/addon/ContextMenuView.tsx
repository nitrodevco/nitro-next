/**
 * `UnknownDefaultAddonType_4b76bd.buildInputs` (build 140, "context menu button") - the button's id and
 * text, who it is for, and the two lists of variable conditions under which it shows and can be pressed.
 *
 * The conditions' input sources are drawn by the conditions' own windows, so the view takes all of them
 * off the advanced settings, open or not.
 */
import { useContext, useEffect } from 'react';

import { CONTEXT_MENU_ENABLED_LIST, CONTEXT_MENU_ID_MAX_LENGTH, CONTEXT_MENU_ID_RESTRICT, CONTEXT_MENU_SOURCES, CONTEXT_MENU_TEXT_MAX_LENGTH, CONTEXT_MENU_VISIBILITY_LIST, type ContextMenuAddonForm, normalizeContextMenuId, type WiredElementView } from '#base/wired';

import { WiredInputSourceClaimReactContext } from '../../kit/wiredKitContexts';
import { WiredSection } from '../../kit/WiredSection';
import { WiredTextInput } from '../../kit/WiredTextInput';
import { ContextMenuConditionList } from './shared/ContextMenuConditionList';
import { ContextMenuRestrictionsSection } from './shared/ContextMenuRestrictionsSection';

export const ContextMenuView: WiredElementView<ContextMenuAddonForm> = (props) => {
    const { form, setForm } = props;
    const claim = useContext(WiredInputSourceClaimReactContext)?.claim;

    useEffect(() => {
        if (!claim) return;

        const releases = Array.from({ length: CONTEXT_MENU_SOURCES }, (_, id) => claim(id));

        return () => releases.forEach(release => release());
    }, [ claim ]);

    return (
        <>
            <WiredSection title="${wiredfurni.context_menu.id}">
                <WiredTextInput
                    value={form.id}
                    onChange={id => setForm({ id: normalizeContextMenuId(id) })}
                    maxCharacters={CONTEXT_MENU_ID_MAX_LENGTH}
                    restrict={CONTEXT_MENU_ID_RESTRICT}
                />
            </WiredSection>
            <WiredSection title="${wiredfurni.context_menu.text}">
                <WiredTextInput
                    value={form.text}
                    onChange={text => setForm({ text })}
                    maxCharacters={CONTEXT_MENU_TEXT_MAX_LENGTH}
                    tooltip="${wiredfurni.context_menu.text.tooltip}"
                />
            </WiredSection>
            <ContextMenuRestrictionsSection
                form={form}
                setForm={setForm}
            />
            <ContextMenuConditionList
                {...props}
                list={CONTEXT_MENU_VISIBILITY_LIST}
                title="${wiredfurni.context_menu.visibility}"
                emptyHint="${wiredfurni.context_menu.conditions.always_visible}"
            />
            <ContextMenuConditionList
                {...props}
                list={CONTEXT_MENU_ENABLED_LIST}
                title="${wiredfurni.context_menu.enabled}"
                emptyHint="${wiredfurni.context_menu.conditions.always_enabled}"
            />
        </>
    );
};
