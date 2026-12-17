/**
 * Build 140's wired boxes: what their editors read and write (`onEditStart` / `readIntParamsFromForm` /
 * `readStringParamFromForm` / `readVariableIdsFromForm` of the build's `UnknownDefaultActionType_*`,
 * `UnknownDefaultAddonType_4b76bd`, `UnknownDefaultConditionType_*` and `UnknownDefaultTriggerConf_*`),
 * the input sources they switch off, and the build's changes to what was there.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLoader } from './load-source.mjs';

const packets = new URL('../packages/nitro-packets/src/', import.meta.url);
const loadFile = createLoader();
const packetFile = path => loadFile(new URL(path, packets), {});
const external = {
    '@nitrodevco/nitro-api': { ColorConverter: {} },
    '#base/utils/clamp': loadFile(new URL('../packages/nitro-theme/src/utils/clamp.ts', import.meta.url), {}),
    // `ChatBubbleContent` needs Pixi; three colours stand in for its nine.
    '#base/chat': { SPEECH_VISIBILITY_COLORS: [ 10, 20, 30 ] },
    '@nitrodevco/nitro-packets': {
        ...packetFile('incoming/Userdefinedroomevents/Data/WiredVariableTarget.ts'),
        ...packetFile('incoming/Userdefinedroomevents/Data/WiredVariableAvailability.ts'),
        ...packetFile('incoming/Userdefinedroomevents/Wiredmenu/Data/VariableExtraSourceTypes.ts'),
        ...packetFile('incoming/Userdefinedroomevents/Wiredmenu/Data/VariableType.ts'),
    },
};
const load = path => loadFile(new URL(`../packages/nitro-react/src/wired/${path}.ts`, import.meta.url), external);
const action = name => load(`elements/action/${name}`);
const trigger = name => load(`elements/trigger/${name}`);
const condition = name => load(`elements/condition/${name}`);

const FURNI = 0;
const USER = 1;
const MERGED = 2;
const GLOBAL = -10;
const CONTEXT = -20;

const variable = (variableId, variableName, extra = {}) => ({
    variableId,
    variableName,
    variableTarget: USER,
    variableType: 0,
    availabilityType: 1,
    isInvisible: false,
    hasValue: true,
    canWriteValue: true,
    canCreateAndDelete: true,
    canInterceptChanges: true,
    canReadCreationTime: true,
    canReadLastUpdateTime: true,
    requiresExecutionContext: false,
    ...extra,
});

const level = variable('11', 'level');
const bonus = variable('22', 'bonus');
const flag = variable('33', 'flag', { hasValue: false });
const variables = [ level, bonus, flag ];

const ctx = {
    localize: key => key,
    configBoolean: () => false,
    configString: () => '',
    guildMemberships: [ { groupId: 7, groupName: 'Seven' } ],
    roomVariables: variables,
    elementMemory: () => ({}),
};

const box = (intParams = [], { stringParam = '', variableIds = [], wiredContext = {}, ...rest } = {}) =>
    ({ intParams, variableIds, stringParam, stuffIds: [], stuffIds2: [], wiredContext: { roomVariablesList: { hash: 1, variables }, ...wiredContext }, ...rest });

// Through JSON: the sandbox's arrays are another realm's, which `deepEqual` tells apart.
const plain = value => JSON.parse(JSON.stringify(value));
const open = (definition, ...args) => definition.createForm(box(...args), ctx);
const ints = (definition, form) => plain(definition.readIntParams(form, ctx));
const ids = (definition, form) => plain(definition.readVariableIds(form, ctx));

/** Opened and saved untouched, the int params come back as they were. */
const keeps = (definition, intParams, extra) => assert.deepEqual(ints(definition, open(definition, intParams, extra)), intParams);

await test('every new code is the build\'s', () => {
    const { ActionTypeCodes } = action('actionCodes');
    const { ConditionCodes } = condition('conditionCodes');
    const { TriggerConfCodes } = trigger('triggerCodes');
    const { AddonCodes } = load('elements/addon/addonCodes');
    const added = (codes, from) => Object.values(plain(codes)).filter(code => code >= from).sort((a, b) => a - b);

    assert.deepEqual(added(ActionTypeCodes, 65), [ 65, 66, 67, 68, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86 ]);
    assert.deepEqual(added(ConditionCodes, 47), [ 47, 48, 49, 50, 51, 52 ]);
    assert.deepEqual(added(TriggerConfCodes, 31), [ 31, 32, 33, 34, 35 ]);
    assert.equal(AddonCodes.CONTEXT_MENU, 2004);
});

await test('the camera boxes keep their params', () => {
    const { stopCinematicCameraAction, shakeCinematicCameraAction, zoomCinematicCameraAction } = action('CinematicCameraActions');
    const { moveCinematicCameraAction } = action('MoveCinematicCamera');
    const { followCinematicCameraAction, closeCinematicSpeechAction } = action('FollowCinematicCamera');

    keeps(stopCinematicCameraAction, [ 800, 1 ]);
    keeps(shakeCinematicCameraAction, [ 1000, 8 ]);
    assert.deepEqual(ints(shakeCinematicCameraAction, open(shakeCinematicCameraAction, [ 0, 99 ])), [ 0, 20 ]);
    keeps(zoomCinematicCameraAction, [ 800, 200 ]);
    keeps(moveCinematicCameraAction, [ 800, 4, 1 ]);
    // A new box: the shortest duration, and "none" opens as linear.
    assert.deepEqual(ints(moveCinematicCameraAction, open(moveCinematicCameraAction)), [ 100, 1, 0 ]);
    keeps(followCinematicCameraAction, [ 1 ]);
    keeps(closeCinematicSpeechAction, [ 0 ]);
    assert.equal(closeCinematicSpeechAction.mergedSelectionTitle(0), 'wiredfurni.params.cinematic.speech.speakers');
    // The affected users are users whatever is asked for.
    assert.equal(followCinematicCameraAction.getMergedType(followCinematicCameraAction.setMergedType({ subjectIsUser: false }, 1, FURNI), 1), USER);
    assert.deepEqual(plain(followCinematicCameraAction.mergedSourceOptions({ subjectIsUser: false }, 1)), [ USER ]);
});

await test('camera control saves the chat bar only with the room speech', () => {
    const { controlCinematicCameraAction } = action('ControlCinematicCamera');

    // Each flag alone keeps its place.
    for (const index of [ 0, 2, 5, 6, 7, 8, 9 ]) keeps(controlCinematicCameraAction, [ 0, 0, 0, 200, 800, 0, 0, 0, 0, 0 ].with(index, 1));

    keeps(controlCinematicCameraAction, [ 0, 1, 0, 200, 800, 0, 0, 1, 0, 0 ]);
    assert.deepEqual(ints(controlCinematicCameraAction, open(controlCinematicCameraAction, [ 0, 1, 0, 200, 800, 0, 0, 0, 0, 0 ])), [ 0, 0, 0, 200, 800, 0, 0, 0, 0, 0 ]);
});

await test('a screen effect stays with duration 0 only when it can', () => {
    const { playCinematicEffectAction, withCinematicEffect } = action('PlayCinematicEffect');
    const blur = open(playCinematicEffectAction, [ 9, 0, 50, 0 ]);

    keeps(playCinematicEffectAction, [ 9, 0, 50, 0 ]);
    keeps(playCinematicEffectAction, [ 5, 4000, 50, 1 ]);
    // Damage cannot stay: it opens timed, at the shortest.
    assert.deepEqual(ints(playCinematicEffectAction, open(playCinematicEffectAction, [ 0, 0, 50, 0 ])), [ 0, 1000, 50, 0 ]);
    assert.deepEqual(ints(playCinematicEffectAction, withCinematicEffect(blur, 5)), [ 5, 1000, 50, 0 ]);
    assert.deepEqual(ints(playCinematicEffectAction, withCinematicEffect(blur, 1)), [ 1, 0, 50, 0 ]);
});

await test('the cinematic speech keeps its text, params and both variables', () => {
    const { showCinematicSpeechAction, cinematicSpeechVariableFilter } = action('ShowCinematicSpeech');
    const saved = [ 1, 1, 4000, 1, 1, 1000, 2, 1, 0, USER, 1, 0b10101 ];
    const form = open(showCinematicSpeechAction, saved, { stringParam: 'Hello\nyou', variableIds: [ '11', '22' ] });

    assert.deepEqual(ints(showCinematicSpeechAction, form), saved);
    assert.deepEqual(ids(showCinematicSpeechAction, form), [ '11', '22' ]);
    assert.equal(showCinematicSpeechAction.readStringParam(form, ctx), 'Hello\nyou');
    // An operator without an operand saves the value option and takes its source away.
    assert.equal(ints(showCinematicSpeechAction, { ...form, operator: 103 })[7], 0);
    assert.equal(showCinematicSpeechAction.isInputSourceDisabled({ ...form, operator: 103 }, 2, MERGED), true);
    assert.equal(showCinematicSpeechAction.isInputSourceDisabled(form, 2, MERGED), false);
    // The context source is on offer whatever the configuration says.
    assert.deepEqual(plain(showCinematicSpeechAction.mergedSourceOptions(form, 2)), [ FURNI, USER, GLOBAL, CONTEXT ]);
    assert.equal(showCinematicSpeechAction.mergedSourceOptions(form, 0), null);
    assert.equal(cinematicSpeechVariableFilter(variable('1', 'x', { variableTarget: FURNI })), false);
});

await test('darkness keeps two values or variables and its target', () => {
    const { setDarknessAction } = action('SetDarkness');
    const saved = [ 0, 0, 80, USER, 1, 5, USER, 3, 2, 1, 1 ];
    const form = open(setDarknessAction, saved, { variableIds: [ '11', '22' ] });

    assert.deepEqual(ints(setDarknessAction, form), saved);
    // A typed amount has no variable, whatever came with the box.
    assert.deepEqual(ids(setDarknessAction, form), [ 'n', '22' ]);
    assert.equal(ints(setDarknessAction, setDarknessAction.setMergedType(form, 2, FURNI))[10], 0);
    assert.equal(ints(setDarknessAction, setDarknessAction.setMergedType(form, 1, GLOBAL))[6], GLOBAL);
    for (const id of [ 0, 1, 2 ]) assert.equal(setDarknessAction.isInputSourceDisabled({ ...form, action: 1 }, id, MERGED), true);
});

await test('move towards and the pet name', () => {
    const { moveTowardsAction } = action('MoveTowards');
    const { setPetNameAction } = action('SetPetName');

    keeps(moveTowardsAction, [ 1, 3 ]);
    assert.deepEqual(ints(moveTowardsAction, moveTowardsAction.setMergedType(open(moveTowardsAction, [ 1, 3 ]), 0, FURNI)), [ 0, 3 ]);
    assert.equal(setPetNameAction.readStringParam(open(setPetNameAction, [], { stringParam: 'Rex' }), ctx), 'Rex');
});

await test('speech visibility saves the colour\'s place, the first for one it does not have', () => {
    const { speechVisibilityAction } = action('SpeechVisibility');

    keeps(speechVisibilityAction, [ 2 ]);
    assert.deepEqual(ints(speechVisibilityAction, open(speechVisibilityAction, [ 9 ])), [ 0 ]);
    assert.deepEqual(ints(speechVisibilityAction, open(speechVisibilityAction, [ -1 ])), [ 0 ]);
    assert.equal(speechVisibilityAction.allowDelaying, false);
});

await test('the trax sound keeps its sample, and "use this sample" goes back to the configured pack', () => {
    const { playTraxSoundAction, withTraxSample } = action('PlayTraxSound');
    const form = open(playTraxSoundAction, [ 80, 1, 0, USER, 1, 1 ], { variableIds: [ '11' ] });

    assert.deepEqual(ints(playTraxSoundAction, form), [ 80, 1, 0, USER, 1, 1 ]);
    assert.deepEqual(ids(playTraxSoundAction, form), [ '11' ]);

    const used = withTraxSample(form, 4);

    assert.deepEqual(ints(playTraxSoundAction, used), [ 80, 0, 4, USER, 0, 1 ]);
    assert.deepEqual(ids(playTraxSoundAction, used), [ 'n' ]);
    // The furni and user sources only count for a custom pack and a custom audience.
    assert.equal(playTraxSoundAction.isInputSourceDisabled(form, 0, FURNI), false);
    assert.equal(playTraxSoundAction.isInputSourceDisabled(used, 0, FURNI), true);
    assert.equal(playTraxSoundAction.isInputSourceDisabled({ ...form, audience: 0 }, 0, USER), true);
});

await test('the effect boxes save an effect, the effect furniture, or -1 for an effect not on offer', () => {
    const { giveUserEffectAction, giveSandboxEffectAction } = action('UserEffectActions');
    const { hasUserEffectCondition } = condition('HasUserEffect');
    const { userEffectOptions } = load('common/userEffects');
    const extra = { wiredContext: { effectIds: [ 0, 4, 13 ] } };

    for (const definition of [ giveUserEffectAction, hasUserEffectCondition ]) {
        keeps(definition, [ 13, 0 ], extra);
        keeps(definition, [ 0, 0 ], extra);
        keeps(definition, [ 0, 1 ], extra);
        assert.deepEqual(ints(definition, open(definition, [ 99, 0 ], extra)), [ -1, 0 ]);
        assert.equal(definition.isInputSourceDisabled(open(definition, [ 99, 0 ], extra), 0, FURNI), true);
        assert.equal(definition.isInputSourceDisabled(open(definition, [ 0, 1 ], extra), 0, FURNI), false);
        assert.equal(definition.isInputSourceDisabled(open(definition, [ 0, 0 ], extra), 0, USER), false);
        // An older server sends no effects.
        assert.deepEqual(ints(definition, open(definition)), [ -1, 0 ]);
    }

    assert.deepEqual(plain(userEffectOptions(box([], extra))).map(option => option.id), [ 0, -1, 4, 13 ]);
    keeps(giveSandboxEffectAction, [ 123456 ]);
});

await test('the group boxes fall back to no group', () => {
    const { inviteToGroupAction, removeFromGroupAction, groupMembershipActionOptions } = action('GroupMembershipActions');
    const { groupMembershipChangeTrigger } = trigger('GroupMembershipChange');
    const extra = { wiredContext: { groups: [ { id: 7, name: 'Seven' } ] } };

    keeps(inviteToGroupAction, [ 7 ], extra);
    keeps(removeFromGroupAction, [ 7, 1 ], extra);
    assert.deepEqual(ints(removeFromGroupAction, open(removeFromGroupAction, [ 8, 1 ], extra)), [ 0, 1 ]);
    assert.deepEqual(plain(groupMembershipActionOptions(box([ 7 ], extra))).map(option => option.id), [ 7 ]);
    assert.deepEqual(plain(groupMembershipActionOptions(box([ 8 ], extra))).map(option => option.id), [ 0, 7 ]);
    assert.deepEqual(plain(groupMembershipActionOptions(box())).map(option => option.label), [ '${wiredfurni.params.group.none}' ]);

    const form = open(groupMembershipChangeTrigger, [ 1 ], { stringParam: '7' });

    assert.deepEqual(ints(groupMembershipChangeTrigger, form), [ 1 ]);
    assert.equal(groupMembershipChangeTrigger.readStringParam(form, ctx), '7');
    assert.equal(groupMembershipChangeTrigger.readStringParam(open(groupMembershipChangeTrigger, [ 1 ]), ctx), '');
});

await test('the wired UI boxes have one checkbox, or none', () => {
    const { showWiredUiAction, hideWiredUiAction } = action('WiredUiActions');
    const { wiredUiIsOpenCondition } = condition('WiredUiIsOpen');
    const { wiredUiClosedTrigger } = trigger('WiredUiClosed');
    const title = 'wiredfurni.params.sources.furni.title.wired_ui';

    for (const definition of [ showWiredUiAction, hideWiredUiAction, wiredUiIsOpenCondition ]) {
        keeps(definition, [ 1 ]);
        keeps(definition, [ 0 ]);
        assert.equal(definition.furniSelectionTitle(0), title);
    }

    assert.equal(wiredUiClosedTrigger.furniSelectionTitle(0), title);
    assert.equal(wiredUiClosedTrigger.readIntParams, undefined);
});

await test('the wired UI input trigger keeps its rows, sorts the keyboard and refuses a gap or a double', () => {
    const { wiredUiInputTrigger, buildWiredUiInputOptions } = trigger('WiredUiInput');
    const open2 = stringParam => open(wiredUiInputTrigger, [], { stringParam });
    const paths = [ 'keyboard.key_enter', 'keyboard.key_left', 'dialog.button' ];

    assert.equal(wiredUiInputTrigger.readStringParam(open2('a.b\tc.d'), ctx), 'a.b\tc.d');
    assert.deepEqual(plain(open2('').inputs), [ '' ]);
    assert.equal(open2(Array.from({ length: 12 }, (_, index) => `k${index}`).join('\t')).inputs.length, 10);
    assert.equal(wiredUiInputTrigger.validate(open2(''), ctx), null);
    assert.equal(wiredUiInputTrigger.validate(open2('a\tb'), ctx), null);
    assert.equal(wiredUiInputTrigger.validate(open2('a\t'), ctx), 'wired.ui.input.invalid_selection');
    assert.equal(wiredUiInputTrigger.validate(open2('a\ta'), ctx), 'wired.ui.input.invalid_selection');
    assert.deepEqual(plain(buildWiredUiInputOptions(paths)), [
        { label: 'keyboard', children: [ { label: 'key_left', value: 'keyboard.key_left' }, { label: 'key_enter', value: 'keyboard.key_enter' } ] },
        { label: 'dialog', children: [ { label: 'button', value: 'dialog.button' } ] },
    ]);
});

await test('the context menu trigger saves the button of its type by name', () => {
    const { contextMenuClickedTrigger, contextMenuClickedOptions } = trigger('ContextMenuClicked');
    const contextMenuOptions = [ { id: 5, name: 'open', forUsers: false }, { id: 6, name: 'greet', forUsers: true }, { id: 8, name: 'open', forUsers: true } ];
    const form = open(contextMenuClickedTrigger, [ 1 ], { stringParam: 'greet', wiredContext: { contextMenuOptions } });
    const name = x => contextMenuClickedTrigger.readStringParam(x, ctx);
    const { set } = contextMenuClickedTrigger.headerSourceTypeSelector;

    assert.deepEqual([ ints(contextMenuClickedTrigger, form), name(form) ], [ [ 1 ], 'greet' ]);
    assert.deepEqual(plain(contextMenuClickedOptions(form)).map(option => option.id), [ -1, 6, 8 ]);
    assert.equal(name(set(form, 0)), '');
    // A button of the same name is kept across the types.
    assert.equal(name(set({ ...form, selected: 8 }, 0)), 'open');
    assert.equal(name(open(contextMenuClickedTrigger, [ 1 ], { stringParam: 'gone' })), '');
});

await test('walks on furni has the "each step" checkbox; its old class has a code of its own', () => {
    const { walksOnFurniTrigger } = trigger('WalksOnFurni');
    const { userSkipsCameraTrigger } = trigger('UserSkipsCamera');

    keeps(walksOnFurniTrigger, [ 1 ]);
    assert.deepEqual(ints(walksOnFurniTrigger, open(walksOnFurniTrigger)), [ 0 ]);
    assert.deepEqual([ walksOnFurniTrigger.code, userSkipsCameraTrigger.code ], [ 1, 34 ]);
});

await test('the context menu add-on keeps fifty ints and twelve variables, and fits the targets to its type', () => {
    const { contextMenuAddon, resetContextMenuCondition, contextMenuConditionSummary } = load('elements/addon/ContextMenu');
    const conditions = [
        [ 1, 2, USER, 4, 0, 3, GLOBAL ],
        [ 1, 0, GLOBAL, 1, 0, 0, GLOBAL ],
        [ 1, 2, USER, 0, 1, 0, USER ],
        ...Array.from({ length: 3 }, () => [ 0, 0, USER, 1, 0, 0, GLOBAL ]),
    ];
    const saved = [ 1, ...conditions.flat(), 0, 1, 1, 0, 1, 4, 2 ];
    const variableIds = [ '11', 'n', 'n', 'n', '22', '11', ...Array.from({ length: 6 }, () => 'n') ];
    const extra = { stringParam: 'my_id\tSome Text', variableIds };
    const form = open(contextMenuAddon, saved, extra);

    assert.equal(saved.length, 50);
    assert.deepEqual(ints(contextMenuAddon, form), saved);
    assert.deepEqual(ids(contextMenuAddon, form), variableIds);
    assert.equal(contextMenuAddon.readStringParam(form, ctx), 'my_id\tSome Text');
    assert.equal(contextMenuConditionSummary(form.conditions[0], ctx), 'level != 3');
    assert.equal(contextMenuConditionSummary(form.conditions[2], ctx), 'bonus < level');

    // The second condition (the enabled list's first) has no variable.
    assert.equal(contextMenuAddon.validate(form, ctx), 'wiredfurni.error.context_menu.invalid_predicate');

    const off = { ...form, conditions: form.conditions.with(1, resetContextMenuCondition(1, variables, false)) };

    assert.equal(contextMenuAddon.validate(off, ctx), null);
    assert.equal(contextMenuAddon.validate({ ...off, id: 'a-b' }, ctx), 'wiredfurni.error.context_menu.invalid_id');
    assert.equal(contextMenuAddon.validate({ ...off, text: '  ' }, ctx), 'wiredfurni.error.context_menu.invalid_text');
    assert.equal(contextMenuAddon.validate({ ...off, id: '', text: '' }, ctx), null);

    // In the users' menu no condition can be on furni; furni params move to the first target, global.
    const furniTargets = open(contextMenuAddon, [ 1, 1, 0, FURNI, 1, 0, 0, FURNI ], extra);

    assert.deepEqual(ints(contextMenuAddon, furniTargets).slice(1, 8), [ 1, 0, GLOBAL, 1, 0, 0, GLOBAL ]);
    assert.deepEqual(plain(contextMenuAddon.mergedSourceOptions({ type: 0 }, 0)), [ GLOBAL, FURNI, USER ]);

    // Sources: 0 and 1 are condition 0's variable and reference, 2 and 3 the enabled list's first.
    assert.equal(contextMenuAddon.isInputSourceDisabled(form, 1), false);
    assert.equal(contextMenuAddon.isInputSourceDisabled(form, 3), true);
    assert.equal(contextMenuAddon.isInputSourceDisabled(form, 6), true);
});

await test('the context menu add-on allows the clicked user only in the users\' menu', () => {
    const { contextMenuAddon } = load('elements/addon/ContextMenu');
    const triggerable = box([ 1 ], { inputSourcesConf: { allowedUserSources: Array.from({ length: 12 }, () => [ 3 ]) }, userSourceTypes: Array.from({ length: 12 }, () => 11) });
    const adjusted = type => plain(contextMenuAddon.adjustTriggerable({ type }, triggerable));

    assert.deepEqual(adjusted(1).inputSourcesConf.allowedUserSources[11], [ 0, 11 ]);
    assert.equal(adjusted(1).userSourceTypes[0], 11);
    assert.deepEqual(adjusted(0).inputSourcesConf.allowedUserSources[0], [ 0 ]);
    assert.ok(adjusted(0).userSourceTypes.every(source => source === 0));
});

await test('what the build changed: condition evaluation, the projectile\'s position and the variable tree', () => {
    const { conditionEvaluationAddon } = load('elements/addon/ConditionEvaluation');
    const { getPackedVariableText } = load('common/WiredUtil');
    const { buildVariableNodes } = load('common/WiredVariablePickerModel');
    const { VariableType } = external['@nitrodevco/nitro-packets'];
    const position = variable('1', '@projectile.animation.position', { variableType: VariableType.INTERNAL, hasTextConnector: true, textConnector: new Map() });

    assert.equal(conditionEvaluationAddon.forceFurniSelection(), true);
    assert.equal(getPackedVariableText(position, (0xFF << 8) | 0x05), 'x: -1, y: 5');

    // "a" listed after "a.b" can be chosen: the group takes the variable.
    const child = variable('2', 'a.b');
    const parent = variable('3', 'a');

    assert.equal(buildVariableNodes([ child, parent ])[0].variable, parent);
});

await test('a merged source gets back what it had only while the box still allows it', () => {
    const { switchMergedSourceType } = load('WiredInputSources');
    const { moveTowardsAction } = action('MoveTowards');
    const triggerable = box([ 0, 1 ], { inputSourcesConf: { allowedFurniSources: [ [ 100 ], [ 100 ] ], allowedUserSources: [ [ 0, 11 ] ], defaultFurniSources: [], defaultUserSources: [] }, furniSourceTypes: [ 100, 100 ], userSourceTypes: [ 0 ] });
    const edit = { triggerable, definition: moveTowardsAction, form: { targetIsUser: false, tiles: 1 } };

    assert.deepEqual(plain(switchMergedSourceType(edit, 0, USER, { [USER]: 11 }).triggerable.userSourceTypes), [ 11 ]);
    assert.deepEqual(plain(switchMergedSourceType(edit, 0, USER, { [USER]: 5 }).triggerable.userSourceTypes), [ 0 ]);
});
