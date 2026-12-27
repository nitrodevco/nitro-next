/**
 * The window map (`tools/window-map.mjs`): what the client's source draws is read from its code, never its
 * comments; a file's equally large templates are each a window; a name in one export reaches the files
 * importing another export of its file that uses it; the preview host's files draw nothing; and the
 * toolbar's menus are windows of their own, not the toolbar's.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const { buildWindowMap, withoutComments } = await import('../window-map.mjs');

/** A template whose root is `tag`, `width` by `height`. */
const template = (tag, width = 100, height = 100) => ({ elements: [ { tag, width, height } ] });

/** The window map of a source tree written into a temporary folder (`files`: path from `src` to text). */
const mapOf = (templates, files) => {
    const src = fs.mkdtempSync(path.join(os.tmpdir(), 'window-map-'));

    try {
        for (const [ file, text ] of Object.entries(files)) {
            fs.mkdirSync(path.dirname(path.join(src, file)), { recursive: true });
            fs.writeFileSync(path.join(src, file), text);
        }

        return buildWindowMap({ templates, src, nitroFrames: {}, texts: {} });
    } finally {
        fs.rmSync(src, { recursive: true, force: true });
    }
};

await test('comments are blanked to spaces, every offset and line break kept', () => {
    const text = 'const a = 1; // a `lib-com/x` here\n/* and\n `lib-com/y` */ const b = 2;';
    const stripped = withoutComments(text);

    assert.equal(stripped.length, text.length);
    assert.equal(stripped, text.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, ' ')));
    assert.ok(!stripped.includes('lib-com'));
});

await test('strings, template literals and regular expressions are not comments', () => {
    const code = [
        'const url = \'https://x/*y\';',
        'const path = "a//b";',
        'const label = `72px "${face.replace(/"/g, \'\')}", ${`/*${inner}*/`}`;',
        'const quoted = /[\\s"\\\\]/.test(value) ? `"${value}"` : value;',
        'const half = width / 2 / 3;',
    ].join('\n');

    assert.equal(withoutComments(code), code);
    assert.equal(withoutComments(`${code}\n// after`), `${code}\n        `);
});

await test('a template named only in a comment is drawn by no window', () => {
    const map = mapOf({
        'lib-com/main_frame': template('frame'),
        'lib-com/real_part': template('container', 10, 10),
        'lib-com/commented_part': template('container', 10, 10),
    }, {
        'helpers/layouts.ts': [
            '/** Builds `layout_x` from `lib-com/commented_part` (Flash\'s, not this port\'s). */',
            'export const layoutOf = (name: string) => `lib-com/${name}`;',
        ].join('\n'),
        'views/main/MainView.tsx': [
            'import { layoutOf } from \'../../helpers/layouts\';',
            '// The frame, and its `lib-com/commented_part` - see layouts.',
            'export const MainView = () => [ \'lib-com/main_frame\', \'lib-com/real_part\', layoutOf(\'z\') ];',
        ].join('\n'),
    });

    assert.deepEqual(map.windows['lib-com/main_frame'].parts, [ 'lib-com/real_part' ]);
    assert.ok(!map.parts['lib-com/commented_part']);
    assert.ok(map.unused.includes('lib-com/commented_part'));
});

await test('a view\'s equally large templates are each a window, neither a part of the other', () => {
    const map = mapOf({
        'lib-com/card': template('container', 257, 114),
        'lib-com/card_other': template('container', 257, 114),
        'lib-com/small': template('container', 10, 10),
    }, {
        'views/card/CardView.tsx': 'export const CardView = (other: boolean) => [ other ? \'lib-com/card_other\' : \'lib-com/card\', \'lib-com/small\' ];',
    });

    assert.ok(map.windows['lib-com/card'] && map.windows['lib-com/card_other']);
    assert.deepEqual(map.windows['lib-com/card'].parts, [ 'lib-com/small' ]);
    assert.deepEqual(map.parts['lib-com/small'].windows, [ 'lib-com/card', 'lib-com/card_other' ]);
});

await test('a name in one export reaches the files importing another export of its file that uses it', () => {
    const map = mapOf({
        'lib-com/main_frame': template('frame'),
        'lib-com/grid_item': template('container', 10, 10),
        'lib-com/other_item': template('container', 10, 10),
    }, {
        'widgets/gridItem.ts': [
            'export const itemName = () => \'lib-com/grid_item\';',
            'export const gridItem = () => ({ template: itemName() });',
            'export const otherItem = () => \'lib-com/other_item\';',
        ].join('\n'),
        'views/main/MainView.tsx': [
            'import { gridItem } from \'../../widgets/gridItem\';',
            'export const MainView = () => [ \'lib-com/main_frame\', gridItem() ];',
        ].join('\n'),
    });

    assert.deepEqual(map.windows['lib-com/main_frame'].parts, [ 'lib-com/grid_item' ]);
    assert.deepEqual(map.orphans, [ 'lib-com/other_item' ]);
});

await test('the preview host\'s logic and views draw nothing: a state named like a template is no part', () => {
    const map = mapOf({
        'lib-com/main_frame': template('frame'),
        'lib-com/other_frame': template('frame'),
        'lib-com/memenu': template('container', 10, 10),
    }, {
        'views/main/MainView.tsx': 'export const MainView = () => \'lib-com/main_frame\';',
        'views/other/OtherView.tsx': 'export const OtherView = () => \'lib-com/other_frame\';',
        'preview/designStates.ts': [
            'export const MAIN_WINDOW = \'lib-com/main_frame\';',
            'export const OTHER_WINDOW = \'lib-com/other_frame\';',
            'export const STATES = [ { id: \'memenu\', tab: \'memenu\' } ];',
        ].join('\n'),
        'views/preview/DesignMainView.tsx': [
            'import { MAIN_WINDOW } from \'../../preview/designStates\';',
            'export const DesignMainView = () => [ MAIN_WINDOW, \'lib-com/memenu\' ];',
        ].join('\n'),
    });

    assert.deepEqual(map.windows['lib-com/main_frame'].parts, []);
    assert.deepEqual(map.windows['lib-com/other_frame'].parts, []);
    assert.ok(!map.parts['lib-com/memenu']);
    assert.ok(map.unused.includes('lib-com/memenu'));
});

await test('the toolbar\'s bar is its window, and the menus it opens over it are windows with none of its parts', () => {
    const bar = 'habbo-toolbar-com/bottom_bar_left_xml';
    const background = 'habbo-toolbar-com/bottom_background_border_xml';
    const meMenu = 'habbo-toolbar-com/me_menu_new_view_xml';
    const progMenu = 'habbo-toolbar-com/prog_menu_view_xml';
    const friendBar = 'habbo-friend-bar-com/new_bar_xml';
    // The bundles' sizes: the me menu (546 x 53) is a little larger than the bar (623 x 46).
    const map = mapOf({
        [bar]: template('container', 623, 46),
        [background]: template('border', 293, 54),
        [meMenu]: template('border', 546, 53),
        [progMenu]: template('border', 362, 53),
        [friendBar]: template('container', 300, 48),
    }, {
        'views/friend-bar/FriendBarView.tsx': `export const FriendBarView = () => '${friendBar}';`,
        'views/toolbar/ToolbarView.tsx': [
            'import { FriendBarView } from \'../friend-bar/FriendBarView\';',
            `export const ToolbarView = () => [ '${background}', '${bar}', FriendBarView(), '${meMenu}', '${progMenu}' ];`,
        ].join('\n'),
    });

    assert.equal(map.windows[bar].name, 'Toolbar');
    assert.deepEqual(map.windows[bar].parts, [ friendBar, background ]);
    assert.deepEqual([ map.windows[meMenu].name, map.windows[meMenu].parts ], [ 'Me menu', [] ]);
    assert.deepEqual([ map.windows[progMenu].name, map.windows[progMenu].parts ], [ 'Progression menu', [] ]);
    assert.deepEqual(map.parts[friendBar].windows, [ bar ]);
    assert.ok(!map.parts[meMenu] && !map.parts[progMenu]);
});
