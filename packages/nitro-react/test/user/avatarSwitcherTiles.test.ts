/** The avatar switcher's name rules, its tiles and how the window fits them (`avatarSwitcherTiles`, `avatarNameRules`). */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { layoutTemplate, layoutToTemplate, resolveTemplateNames, TemplateElement, TemplateRect } from '@nitrodevco/nitro-theme';

import { AvatarNameRules, findAvatarNameProblem } from '../../src/utils/avatarNameRules';
import { arrangeAvatarSwitcher, avatarGridHeight, avatarSwitcherTiles } from '../../src/views/avatar-switcher/avatarSwitcherTiles';

const RULES: AvatarNameRules = { minLength: 3, maxLength: 15, allowedCharacters: '_-=?!@:.,', asciiOnly: true };

void test('a name is held to the hotel\'s length and characters', () => {
    assert.equal(findAvatarNameProblem('', RULES), undefined);
    assert.equal(findAvatarNameProblem('ab', RULES), 'tooShort');
    assert.equal(findAvatarNameProblem('abcdefghijklmnop', RULES), 'tooLong');
    assert.equal(findAvatarNameProblem('Bob-3_x', RULES), undefined);
    assert.equal(findAvatarNameProblem('Bob Lee', RULES), 'characters');
    assert.equal(findAvatarNameProblem('Bob+Lee', RULES), 'characters');
});

void test('letters past ASCII pass only where the hotel does not check for them', () => {
    assert.equal(findAvatarNameProblem('Zoë', RULES), 'characters');
    assert.equal(findAvatarNameProblem('Zoë', { ...RULES, asciiOnly: false }), undefined);
    // Cyrillic is past the last Latin letter allowed.
    assert.equal(findAvatarNameProblem('Боб', { ...RULES, asciiOnly: false }), 'characters');
});

const avatar = (name: string) => ({ id: name, name, figure: 'hd-180-1' });
const looks = (tiles: ReturnType<typeof avatarSwitcherTiles>) => tiles.map(tile => `${tile.look}${tile.short ? ' short' : ''}`);

void test('the own avatar is selected, one tile makes another and the other free slots are empty', () => {
    const tiles = avatarSwitcherTiles([ avatar('Ann'), avatar('Bob') ], 3, 0, 'Bob');

    // The second row begins with an empty slot, so it has no room for labels.
    assert.deepEqual(looks(tiles), [ 'avatar', 'selected', 'create', 'empty', 'empty short' ]);
    assert.equal(avatarGridHeight(tiles), 170 + 132);
});

void test('with no slot to fill there is no tile to make one', () => {
    const tiles = avatarSwitcherTiles([ avatar('Ann') ], 0, 2, 'Ann');

    assert.deepEqual(looks(tiles), [ 'selected', 'empty', 'empty' ]);
    assert.equal(avatarGridHeight(tiles), 162);
});

void test('past two rows the grid shows two and its empty slots keep their height', () => {
    const tiles = avatarSwitcherTiles([ 'A', 'B', 'C', 'D', 'E' ].map(avatar), 1, 4, 'A');

    assert.equal(tiles.length, 10);
    assert.ok(tiles.every(tile => !tile.short));
    assert.equal(avatarGridHeight(tiles), 170 + 162);
});

const url = new URL('../../../../scripts/habbo-js-resources/habbo-toolbar-com/avatar_switcher.xml', import.meta.url);
const skip = !existsSync(url) && 'Local habbo-js-resources layout unavailable';

/** The window laid out with its texts 6 pixels a character on lines of 12, by element name. */
const layOut = (visible: Record<string, boolean>, tiles: ReturnType<typeof avatarSwitcherTiles>, captions: Record<string, string> = {}) => {
    const { elements } = layoutToTemplate(readFileSync(url, 'utf8'))!;
    const element = (key: string) => resolveTemplateNames(elements, [ key ]).targets.get(key)!;
    const rects = layoutTemplate(elements, {
        captionOf: ({ name }) => captions[name ?? ''] ?? '',
        visibleOf: ({ name, hidden }) => visible[name ?? ''] ?? !hidden,
        measure: (_element: TemplateElement, text: string, wrap?: number) => {
            const lines = wrap ? Math.ceil((text.length * 6) / wrap) : 1;

            return { width: (text.length * 6) + 4, height: (lines * 12) + 4, textWidth: text.length * 6, textHeight: lines * 12 };
        },
    }, { width: 428, height: 366 }, windowOf => arrangeAvatarSwitcher({ find: key => (element(key) ? windowOf(element(key)) : undefined), root: () => windowOf(elements[0]) }, tiles));

    return { rect: (key: string): TemplateRect => rects.get(element(key))!, window: rects.get(elements[0])! };
};

void test('the window is as tall as its avatars, and the status under them while there is one', { skip }, () => {
    const tiles = avatarSwitcherTiles([ avatar('Ann') ], 1, 0, 'Ann');
    const quiet = layOut({ avatar_selection: true }, tiles);
    const loading = layOut({ avatar_selection: true, status: true }, tiles, { status: 'Loading...' });

    assert.equal(quiet.rect('avatar_grid').height, 162);
    assert.equal(quiet.rect('avatar_scrollbar').height, 162);
    assert.equal(quiet.rect('avatar_selection').height, 177);
    assert.equal(loading.rect('status').y, 183);
    // 6 over the status, and its 26.
    assert.equal(loading.window.height - quiet.window.height, 32);
});

void test('a name\'s error pushes the form\'s foot and the window down by its lines', { skip }, () => {
    const face = { avatar_selection: false, avatar_creation: true };
    const fine = layOut(face, []);
    const wrong = layOut({ ...face, name_error: true }, [], { name_error: 'x'.repeat(100) });

    assert.equal(fine.rect('creation_footer').y, 67);
    assert.equal(fine.rect('avatar_creation').height, 337);
    // Two lines and the gutter, from 69.
    assert.equal(wrong.rect('name_error').height, 28);
    assert.equal(wrong.rect('creation_footer').y, 97);
    assert.equal(wrong.window.height - fine.window.height, 30);
});
