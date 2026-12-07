/**
 * `utils/hierarchicalDropdown` (build 116's `UnknownClass_7dd027`): the way to a picked option, and
 * where its columns go; and the two trees the variable FX editor fills it with
 * (`VariableFxVisualizationSettingsPreset.unk_180d76` / `unk_c315e1`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findHierarchicalPath, hierarchicalCaption, HierarchicalOption, placeHierarchicalBranch, placeHierarchicalRoot } from '../src/utils/hierarchicalDropdown';
import { VARIABLE_FX_ICON_IDS, variableFxIconOptions, variableFxStyleOptions } from '../src/wired/elements/addon/variablefx/model/VariableFxIconOptions';
import type { VariableFxStyleDefinition } from '../src/wired/elements/addon/variablefx/model/VariableFxStyleDefinition';

const ROW = 22;
const DESKTOP = { width: 1000, height: 800 };
const OPTIONS: readonly HierarchicalOption[] = [
    { label: 'None', value: '' },
    { label: 'Ranch', children: [ { label: 'Corn', value: 'ranch.corn' }, { label: 'Egg', value: 'ranch.egg' } ] },
];

void test('a picked option is named with the branches it is in', () => {
    assert.equal(hierarchicalCaption(OPTIONS, ''), 'None');
    assert.equal(hierarchicalCaption(OPTIONS, 'ranch.egg'), 'Ranch > Egg');
    assert.equal(hierarchicalCaption(OPTIONS, 'ranch'), '');
    assert.equal(findHierarchicalPath(OPTIONS, 'gone'), undefined);
});

void test('the first column hangs under the drop-down, 180 to 280 wide and 300 tall at most', () => {
    assert.deepEqual(placeHierarchicalRoot({ x: 150, y: 296, width: 181, height: 24 }, 5, ROW, DESKTOP), { x: 150, y: 320, width: 181, height: 114 });
    assert.deepEqual(placeHierarchicalRoot({ x: 150, y: 296, width: 90, height: 24 }, 29, ROW, DESKTOP), { x: 150, y: 320, width: 180, height: 300 });
    assert.equal(placeHierarchicalRoot({ x: 0, y: 0, width: 400, height: 24 }, 5, ROW, DESKTOP).width, 280);
});

void test('the first column goes above the drop-down when it does not fit below, and stays on the desktop', () => {
    assert.equal(placeHierarchicalRoot({ x: 150, y: 600, width: 180, height: 24 }, 29, ROW, DESKTOP).y, 300);
    assert.equal(placeHierarchicalRoot({ x: 950, y: 10, width: 180, height: 24 }, 5, ROW, DESKTOP).x, 820);
    assert.equal(placeHierarchicalRoot({ x: 10, y: 100, width: 180, height: 24 }, 29, ROW, { width: 1000, height: 350 }).y, 0);
    // A desktop lower than a column's 300 cuts the column to it.
    assert.equal(placeHierarchicalRoot({ x: 10, y: 0, width: 180, height: 24 }, 29, ROW, { width: 1000, height: 200 }).height, 200);
});

void test('a sub menu shares a border with its column, its first row level with the branch', () => {
    const parent = { x: 150, y: 320, width: 181, height: 300 };

    assert.deepEqual(placeHierarchicalBranch(parent, 500, 10, ROW, 181, DESKTOP), { x: 330, y: 498, width: 181, height: 224 });
    // Kept on the desktop at the bottom.
    assert.equal(placeHierarchicalBranch(parent, 700, 10, ROW, 181, DESKTOP).y, 576);
    // On the left where the right has no room.
    assert.equal(placeHierarchicalBranch({ ...parent, x: 700 }, 500, 10, ROW, 181, DESKTOP).x, 520);
});

void test('the icon picker lists every icon once, a campaign in its own sub menu after the plain ones', () => {
    const options = variableFxIconOptions();
    const branches = options.filter(option => option.children);

    assert.deepEqual(options[0], { label: '${wiredfurni.params.variablefx.icon.none}', value: '' });
    assert.deepEqual(branches.map(branch => [ branch.label, branch.children?.length ]), [
        [ '${wiredfurni.params.variablefx.icon.ranch}', 10 ],
        [ '${wiredfurni.params.variablefx.icon.xmas26}', 27 ],
    ]);
    assert.deepEqual(options.slice(-2), branches);
    assert.deepEqual(options.flatMap(option => (option.children ? option.children.map(child => child.value) : [ option.value ])), VARIABLE_FX_ICON_IDS);
});

void test('the style picker groups a style by the campaign of the icon it is drawn with', () => {
    const style = (id: number, icon?: string) => ({ id, localizationKey: `style.${id}`, extra: new Map(icon ? [ [ 'icon', icon ] ] : []) }) as unknown as VariableFxStyleDefinition;

    assert.deepEqual(variableFxStyleOptions([ style(0, 'misc_skull'), style(1), style(2, 'xmas26.snowman') ]), [
        { label: '${style.0}', value: '0' },
        { label: '${style.1}', value: '1' },
        { label: '${wiredfurni.params.variablefx.icon.xmas26}', children: [ { label: '${style.2}', value: '2' } ] },
    ]);
});
