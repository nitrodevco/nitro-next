/**
 * The wired setup dialog (`UserDefinedRoomEventsCtrl.createWindow`).
 *
 * - An action's delay is 0 to 120 pulses, or precise: 0 to 1200 steps of 0.05 s, saved as a negative
 *   number.
 * - Each part between header and footer is a `WiredFrameListItem`, which draws its spacer and
 *   splitter by whether it is first. A view hides a section with `visible`, not by removing it,
 *   since Flash keeps its index and spacer.
 * - With `allowScrolling`, the part between header and footer scrolls; the whole list is at most
 *   `screenResolutionY / 1.8` high.
 * - The light volter styles put the elements on an inner border: the first has no splitter or spacer
 *   after it, every later one does. There is no footer splitter, scrolling or quick menu.
 * - It opens centred the first time, then where it was left. It is mounted per edit, so a paste or
 *   reset starts afresh.
 */
import { Container } from 'pixi.js';
import { ReactNode, useCallback, useState } from 'react';

import { applyWiredSnapshot, clearWiredStuffPicks, closeWiredSetup, copyWiredToClipboard, eraseWiredFromExistence, isWiredStuffSelectionMode, openClientLink, openWiredApiDocs, pasteWiredFromClipboard, resetWiredToDefault, saveWired, saveWiredWithoutClosing, setWiredMergedSourceType, stepWiredInputSource, viewWiredLogs, viewWiredVariableInMenu } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useSystemStore, useTranslation } from '#base/context/system';
import { useWiredHasWritePermission, useWiredMenuEnabled, useWiredSetupActions, useWiredStore, wiredClipboardKey, WiredSetupSession } from '#base/context/wired';
import { useWiredActiveStyle, useWiredElementContext } from '#base/hooks';
import { Border, Box, Frame, GetDesktopSize, ScrollArea, useLayoutSize } from '#base/theme';
import { ActionTypeCodes, getInputSourceState, hasWiredAdvancedSettings, hidesPickFurniInstructions, isDualFurniPickingMode, WIRED_SOURCE_MERGED } from '#base/wired';

import { WiredActionDelaySection } from './kit/WiredActionDelaySection';
import { WiredCheckboxGroup } from './kit/WiredCheckboxGroup';
import { WiredFooter } from './kit/WiredFooter';
import { WiredFrameList } from './kit/WiredFrameList';
import { WiredClaimedInputSource, WiredInputSourceClaimReactContext, WiredInputSourceClaims } from './kit/wiredKitContexts';
import { WiredSection } from './kit/WiredSection';
import { WiredSpacer } from './kit/WiredSpacer';
import { WiredStyleProvider } from './kit/WiredStyleContext';
import { WiredText } from './kit/WiredText';
import { WiredSetupAdvancedSettings } from './WiredSetupAdvancedSettings';
import { WiredSetupBanner } from './WiredSetupBanner';
import { WiredSetupHeader, WiredSetupHeaderSourceTypeSelector } from './WiredSetupHeader';
import { WiredSetupInputSourceControl, WiredSetupInputSourcePicks } from './WiredSetupInputSourceSection';
import { WiredSetupQuickMenu, WiredSetupQuickMenuItem } from './WiredSetupQuickMenu';

const INNER_BORDER_PADDING = { left: 9, top: 8, right: 9, bottom: 8 };

/** A scrolling dialog is at most the screen's height divided by this. */
const SCROLL_SCREEN_SHARE = 1.8;

/**
 * Where the bottom left corner of the skin's menu button (`header_button_menu`) is, from the frame's
 * top left: the menu opens there.
 */
const MENU_ANCHORS: Record<string, { x: number; y: number }> = {
    102: { x: 8, y: 29 },
    0: { x: 7, y: 21 },
    2: { x: 7, y: 21 },
};

/** The furni's localized name, or `NAME: <type id>` when the furnidata does not know it. */
const useWiredElementName = (stuffTypeId: number): string => {
    const localizedName = useSystemStore(x => x.floorItems[stuffTypeId]?.localizedName);

    return localizedName ?? `NAME: ${stuffTypeId}`;
};

export interface WiredSetupViewProps {
    setup: WiredSetupSession;
}

export const WiredSetupView = ({ setup }: WiredSetupViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const ctx = useWiredElementContext();
    const menuEnabled = useWiredMenuEnabled();
    const hasWritePermission = useWiredHasWritePermission();
    const { triggerable, entry: { definition, View }, form, stuffIds1, stuffIds2, activeFurniPicks, advancedExpanded, copyIntoMode } = setup;
    const style = useWiredActiveStyle(triggerable.stuffTypeId);
    const name = useWiredElementName(triggerable.stuffTypeId);
    const hasClipboardEntry = useWiredStore(x => !!x.clipboard[wiredClipboardKey(definition.holder, definition.code)]);
    const savedPosition = useWiredStore(x => x.setupPosition);
    const { patchSetup, patchSetupTriggerable, setSetupForm, setSetupPosition } = useWiredSetupActions();
    // The position is read once, when the edit starts.
    const [ initialPosition ] = useState(savedPosition);
    const [ menuOpen, setMenuOpen ] = useState(false);
    const [ contentNode, setContentNode ] = useState<Container | null>(null);
    const [ headerNode, setHeaderNode ] = useState<Container | null>(null);
    const [ middleNode, setMiddleNode ] = useState<Container | null>(null);
    const [ footerNode, setFooterNode ] = useState<Container | null>(null);
    const contentSize = useLayoutSize(contentNode);
    const headerSize = useLayoutSize(headerNode);
    const middleSize = useLayoutSize(middleNode);
    const footerSize = useLayoutSize(footerNode);
    const [ screenHeight ] = useState(() => GetDesktopSize().height);

    const frame = style.templates.frame;
    const menuAnchor = MENU_ANCHORS[frame.variant] ?? MENU_ANCHORS[0];
    const widthModifier = (typeof definition.widthModifier === 'function') ? definition.widthModifier(form) : (definition.widthModifier ?? 1);
    const width = Math.round(frame.width * widthModifier);
    const contentWidth = width - frame.marginLeft - frame.marginRight;
    const edit = { triggerable, definition, form, stuffIds1, stuffIds2 };

    // The merged sources a preset draws in its own popup.
    const [ claimedMergedIds, setClaimedMergedIds ] = useState<ReadonlySet<number>>(() => new Set());
    const claim = useCallback((id: number) => {
        setClaimedMergedIds(current => (current.has(id) ? current : new Set([ ...current, id ])));

        return () => setClaimedMergedIds((current) => {
            if (!current.has(id)) return current;

            const next = new Set(current);

            next.delete(id);

            return next;
        });
    }, []);
    const claims: WiredInputSourceClaims = {
        claim,
        render: (id): WiredClaimedInputSource => {
            const state = getInputSourceState(edit, WIRED_SOURCE_MERGED, id, key => ctx.localize(key));

            return {
                headerOptions: isDualFurniPickingMode(triggerable.inputSourcesConf) && (
                    <WiredSetupInputSourcePicks
                        stuffPickingSpecialMode={state.stuffPickingSpecialMode}
                        activeFurniPicks={activeFurniPicks}
                        onSelectFurniPicks={picks => patchSetup({ activeFurniPicks: picks })}
                    />
                ),
                control: (
                    <WiredSetupInputSourceControl
                        style={style}
                        text={state.text}
                        buttonsDisabled={state.buttonsDisabled}
                        onStep={forward => stepWiredInputSource(WIRED_SOURCE_MERGED, id, forward)}
                    />
                ),
                disabled: state.disabled,
            };
        },
    };

    // The button's mode, the later classes winning. "View in menu" shows only for a named variable.
    let buttonText: string | undefined;
    let buttonVisible = true;
    let onButton = () => {};

    if (definition.hasStateSnapshot) {
        buttonText = t('wiredfurni.applysnapshot', 'wiredfurni.applysnapshot');
        onButton = () => applyWiredSnapshot(send);
    }

    if (menuEnabled && definition.initialVariableName) {
        buttonText = t('wiredfurni.view_in_menu', 'wiredfurni.view_in_menu');
        buttonVisible = definition.initialVariableName(form).length > 0;
        onButton = () => viewWiredVariableInMenu(send);
    }

    if (definition.headerButton === 'logs') {
        buttonText = t('wiredfurni.params.write_to_logs.view', 'wiredfurni.params.write_to_logs.view');
        buttonVisible = true;
        onButton = () => viewWiredLogs(send);
    }

    if (definition.headerButton === 'apiDocs') {
        buttonText = t('wiredfurni.params.web_api.link', 'wiredfurni.params.web_api.link');
        buttonVisible = true;
        onButton = openWiredApiDocs;
    }

    const headerSelector = definition.headerSourceTypeSelector;
    const headerSourceTypeSelector: WiredSetupHeaderSourceTypeSelector | undefined = headerSelector && {
        options: headerSelector.options(triggerable, ctx),
        selected: headerSelector.get(form),
        onSelect: sourceType => setSetupForm(current => headerSelector.set(current, sourceType)),
    };

    const header = (
        <Box
            ref={setHeaderNode}
            layout={{ flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
        >
            <WiredSetupHeader
                style={style}
                name={name}
                holder={definition.holder}
                buttonText={buttonText}
                buttonVisible={buttonVisible}
                onButton={onButton}
                sourceTypeSelector={headerSourceTypeSelector}
            />
        </Box>
    );

    const elements = (
        <>
            {View && (
                <WiredInputSourceClaimReactContext.Provider value={claims}>
                    <View
                        form={form}
                        setForm={update => setSetupForm(update)}
                        triggerable={triggerable}
                        ctx={ctx}
                    />
                </WiredInputSourceClaimReactContext.Provider>
            )}
            {(triggerable.holder === 'selector') && (
                <WiredSection title="${wiredfurni.params.selector_options_selector}">
                    <WiredCheckboxGroup
                        options={[
                            { label: '${wiredfurni.params.selector_option.0}', selected: triggerable.isFilter },
                            { label: '${wiredfurni.params.selector_option.1}', selected: triggerable.isInvert },
                        ]}
                        onToggle={(id, selected) => patchSetupTriggerable((id === 0) ? { isFilter: selected } : { isInvert: selected })}
                    />
                </WiredSection>
            )}
            {isWiredStuffSelectionMode(setup) && !hidesPickFurniInstructions(edit) && (
                <WiredSection title={t('wiredfurni.pickfurnis.caption', 'wiredfurni.pickfurnis.caption', { count: String(stuffIds1.length), limit: String(triggerable.furniLimit) })}>
                    <WiredText
                        text="${wiredfurni.pickfurnis.desc}"
                        color={style.softTextColor}
                    />
                </WiredSection>
            )}
            {(triggerable.holder === 'action') && (definition.allowDelaying ?? true) && (
                <WiredActionDelaySection
                    key={triggerable.id}
                    value={triggerable.delayInPulses}
                    onChange={delayInPulses => patchSetupTriggerable({ delayInPulses })}
                />
            )}
            {hasWiredAdvancedSettings(triggerable) && (
                <WiredSetupAdvancedSettings
                    style={style}
                    edit={edit}
                    ctx={ctx}
                    expanded={advancedExpanded}
                    activeFurniPicks={activeFurniPicks}
                    onToggleExpanded={() => patchSetup({ advancedExpanded: !advancedExpanded })}
                    onSelectQuantifier={quantifierCode => patchSetupTriggerable({ quantifierCode })}
                    onStepInputSource={stepWiredInputSource}
                    onSelectMergedSourceType={setWiredMergedSourceType}
                    onSelectFurniPicks={picks => patchSetup({ activeFurniPicks: picks })}
                    claimedMergedIds={claimedMergedIds}
                />
            )}
        </>
    );

    const footer = (
        <Box
            ref={setFooterNode}
            layout={{ flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
        >
            <WiredFooter
                saveDisabled={!hasWritePermission}
                splitterVisible={!style.useInnerBorder}
                onSave={() => saveWired(send)}
                onCancel={closeWiredSetup}
            />
        </Box>
    );

    const noPicks = (stuffIds1.length + stuffIds2.length) === 0;

    const menuItems: (WiredSetupQuickMenuItem | null)[] = [
        { name: '${wiredfurni.params.menu.copy}', onClick: copyWiredToClipboard, tooltip: '${wiredfurni.params.menu.copy_paste.tooltip}', disabled: !hasWritePermission },
        { name: '${wiredfurni.params.menu.paste}', onClick: () => pasteWiredFromClipboard(send), tooltip: '${wiredfurni.params.menu.copy_paste.tooltip}', disabled: !hasWritePermission || !hasClipboardEntry },
        { name: '${wiredfurni.params.menu.paste_into}', onClick: () => patchSetup({ copyIntoMode: !copyIntoMode }), tooltip: '${wiredfurni.params.menu.paste_into.tooltip}', checked: copyIntoMode, disabled: !hasWritePermission },
        null,
        { name: '${wiredfurni.params.menu.clear_picks}', onClick: clearWiredStuffPicks, disabled: !hasWritePermission || noPicks },
        { name: '${wiredfurni.params.menu.reset}', onClick: () => resetWiredToDefault(send), disabled: !hasWritePermission },
        null,
        { name: '${wiredfurni.params.menu.open_menu}', onClick: () => openClientLink(send, 'wiredmenu/open') },
        null,
        { name: '${wiredfurni.params.menu.save}', onClick: () => saveWiredWithoutClosing(send), tooltip: '${wiredfurni.params.menu.save.tooltip}', disabled: !hasWritePermission },
        { name: '${wiredfurni.params.menu.close}', onClick: closeWiredSetup },
    ];

    if ((definition.holder === 'action') && (definition.code === ActionTypeCodes.RESET)) menuItems.push(null, { name: 'Erase from existence', onClick: () => eraseWiredFromExistence(send) });

    // The scroll list gets what the screen share leaves after the header and the footer, each with
    // its spacer.
    const maxMiddleHeight = Math.max(0, Math.floor(screenHeight / SCROLL_SCREEN_SHARE) - (Math.ceil(headerSize.height) + style.sectionSpacing) - (Math.ceil(footerSize.height) + style.sectionSpacing));
    // An inner border dialog never scrolls. The scroll list is there from the start, whatever the
    // content's height: wrapping the elements only once they overflow remounts them, and a section
    // that was just expanded folds again.
    const scrolls = !style.useInnerBorder && (definition.allowScrolling ?? false);

    let middleNodes: ReactNode = (
        <Box
            ref={setMiddleNode}
            layout={{ flexDirection: 'column', alignItems: 'stretch', flexShrink: 0 }}
        >
            {/* The header's spacer. When the dialog scrolls it is inside the scroll list. */}
            {!style.useInnerBorder && <WiredSpacer height={style.sectionSpacing} />}
            <WiredFrameList
                innerBorder={style.useInnerBorder}
                spacing={style.sectionSpacing}
            >
                {elements}
            </WiredFrameList>
        </Box>
    );

    // As high as the content, at most the screen share. It is sized by its content until it
    // overflows, so the content is laid out and measured before the cap applies.
    if (scrolls) middleNodes = <ScrollArea layout={{ flex: 0, flexShrink: 0, height: (middleSize.height > maxMiddleHeight) ? maxMiddleHeight : 'auto' }}>{middleNodes}</ScrollArea>;

    let body: ReactNode;

    if (style.useInnerBorder) {
        body = (
            <Box layout={{ flexDirection: 'column', alignItems: 'stretch', gap: style.genericHorizontalSpacing }}>
                {header}
                <Border
                    variant={style.templates.innerBorder?.variant}
                    tintColor={style.templates.innerBorder?.color ?? undefined}
                    layout={{ flexDirection: 'column', alignItems: 'stretch', paddingLeft: INNER_BORDER_PADDING.left, paddingTop: INNER_BORDER_PADDING.top, paddingRight: INNER_BORDER_PADDING.right, paddingBottom: INNER_BORDER_PADDING.bottom }}
                >
                    <Box layout={{ flexDirection: 'column', alignItems: 'stretch' }}>
                        <Border
                            backgroundColor={style.backgroundColor}
                            layout={{ flexDirection: 'column', alignItems: 'stretch' }}
                        >
                            {middleNodes}
                        </Border>
                    </Box>
                </Border>
                {footer}
            </Box>
        );
    } else {
        body = (
            <Box layout={{ flexDirection: 'column', alignItems: 'stretch' }}>
                {header}
                {middleNodes}
                {footer}
            </Box>
        );
    }

    const height = Math.ceil(contentSize.height) + frame.marginTop + frame.marginBottom;
    const hasMenu = !style.useInnerBorder;

    return (
        <WiredStyleProvider style={style}>
            <Frame
                id="wired-setup"
                variant={frame.variant}
                caption={t('wiredfurni.title', 'wiredfurni.title')}
                tintColor={style.frameColor}
                dropShadow={frame.dropShadow}
                resizeDirection="none"
                rememberPosition={false}
                centered={!initialPosition}
                defaultPosition={initialPosition}
                onPositionChange={setSetupPosition}
                onClose={closeWiredSetup}
                onMenu={hasMenu ? () => setMenuOpen(true) : undefined}
                backdrop={(frame.variant === '102') && (
                    <WiredSetupBanner
                        width={width - 2}
                        height={Math.ceil(headerSize.height) + frame.marginTop + style.sectionSpacing}
                    />
                )}
                // The template's `margin_*` vars move `_CONTENT` (`FrameController.marginsCallback`).
                margins={[ frame.marginLeft, frame.marginTop, frame.marginRight, frame.marginBottom ]}
                layout={{ position: 'absolute', width, height, minWidth: width, minHeight: height }}
            >
                <Box
                    ref={setContentNode}
                    // Absolute, because the frame's height is this box's. In flow it would be sized
                    // against the content area's height, which is the frame's less the margins: the
                    // window would open at its minimum, measure 0 and never grow (see `Frame`'s
                    // `marginsLayout`). Yoga sizes an absolute child by its own content instead.
                    layout={{ position: 'absolute', left: 0, top: 0, flexDirection: 'column', alignItems: 'stretch', width: contentWidth, flexShrink: 0 }}
                >
                    {body}
                </Box>
                {menuOpen && (
                    <Box layout={{ position: 'absolute', left: menuAnchor.x - frame.marginLeft, top: menuAnchor.y - frame.marginTop }}>
                        <WiredSetupQuickMenu
                            style={style}
                            items={menuItems}
                            onClose={() => setMenuOpen(false)}
                        />
                    </Box>
                )}
            </Frame>
        </WiredStyleProvider>
    );
};
