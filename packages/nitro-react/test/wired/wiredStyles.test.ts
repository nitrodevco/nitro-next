/** Which style a wired dialog takes, and where the holidays' header draws its pictures. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isWiredNewYear, splitWiredHolidayRect, wiredHolidayHeaderFrame, wiredHolidayHeaderLayout } from '../../src/wired/common/wiredHolidayHeader';
import { defaultWiredStyleName, getPreferredWiredStyle, isWiredHolidays, knownWiredStyleName, resolveWiredAssetName, WIRED_STYLE_OPTIONS, WIRED_STYLES } from '../../src/wired/styles/WiredStyles';

const at = (text: string) => new Date(`${text}T12:00:00Z`);

void test('the holidays last from December to 6 January, in UTC', () => {
    assert.equal(isWiredHolidays(new Date('2026-11-30T23:59:59Z')), false);
    assert.equal(isWiredHolidays(new Date('2026-12-01T00:00:00Z')), true);
    assert.equal(isWiredHolidays(at('2027-01-06')), true);
    assert.equal(isWiredHolidays(new Date('2027-01-07T00:00:00Z')), false);
});

void test('without a preference the style is midnight, or the holidays\' over them', () => {
    assert.equal(defaultWiredStyleName(at('2026-10-10')), 'midnight illumina');
    assert.equal(defaultWiredStyleName(at('2026-12-24')), 'holidays illumina');
    assert.equal(getPreferredWiredStyle(''), WIRED_STYLES[defaultWiredStyleName()]);
});

void test('only an offered style is a preference', () => {
    for (const name of WIRED_STYLE_OPTIONS) {
        assert.equal(knownWiredStyleName(name), name);
        assert.equal(getPreferredWiredStyle(name).name, name);
    }

    for (const name of [ 'volter', 'ubuntu', 'holidays illumina', 'unknown' ]) assert.equal(knownWiredStyleName(name), '');
});

void test('a theme draws its own bitmaps, then its family\'s, then the shared ones', () => {
    const { 'rose illumina': rose, 'midnight illumina': midnight, 'holidays illumina': holidays, volter_blue: volterBlue } = WIRED_STYLES;

    assert.equal(resolveWiredAssetName(rose, 'enlarge_image'), 'wired_styles_rose_illumina_enlarge_image');
    assert.equal(resolveWiredAssetName(rose, 'move_0'), 'wired_styles_illumina_move_0');
    assert.equal(resolveWiredAssetName(midnight, 'move_0'), 'wired_styles_dark_illumina_move_0');
    assert.equal(resolveWiredAssetName(holidays, 'reduce_image'), 'wired_styles_midnight_illumina_reduce_image');
    assert.equal(resolveWiredAssetName(volterBlue, 'move_0'), 'wired_move_0');
    assert.equal(resolveWiredAssetName(rose, 'add'), 'wired_add');
});

const HEADER = { width: 400, height: 72, textWidth: 100, hasSourceTypeSelector: false };

void test('the holiday picture keeps to the header\'s right and bottom', () => {
    assert.deepEqual(wiredHolidayHeaderLayout({ ...HEADER, newYear: false }), { picture: { x: 0, y: 0, width: 400, height: 72 }, background: { x: -368, y: -88 }, shade: null });
    assert.deepEqual(wiredHolidayHeaderLayout({ ...HEADER, width: 800, height: 200, newYear: true })?.picture, { x: 48, y: 40, width: 752, height: 160 });
    assert.equal(wiredHolidayHeaderLayout({ ...HEADER, height: 0, newYear: false }), null);
});

void test('the fireworks are shaded where the header is crowded', () => {
    const shade = (input: Partial<typeof HEADER>, newYear = false) => wiredHolidayHeaderLayout({ ...HEADER, newYear, ...input })?.shade;

    assert.deepEqual(shade({ textWidth: 307 }), { x: 292, y: 16 });
    assert.equal(shade({ textWidth: 306 }), null);
    assert.ok(shade({ width: 359, height: 73 }));
    assert.equal(shade({ width: 360, height: 73 }), null);
    assert.ok(shade({ hasSourceTypeSelector: true }));
    assert.equal(shade({ hasSourceTypeSelector: true }, true), null);
});

void test('the fireworks go off every six seconds, on either side by turns', () => {
    assert.deepEqual(wiredHolidayHeaderFrame(0, HEADER, false).sheet, { at: { x: 323, y: 2, width: 48, height: 48 }, from: { x: 0, y: 0 } });
    assert.deepEqual(wiredHolidayHeaderFrame(23, HEADER, false).sheet?.from, { x: 1104, y: 0 });
    assert.equal(wiredHolidayHeaderFrame(24, HEADER, false).sheet, null);
    assert.deepEqual(wiredHolidayHeaderFrame(97, HEADER, false).sheet, { at: { x: 333, y: 2, width: 48, height: 48 }, from: { x: 48, y: 48 } });
    assert.deepEqual(wiredHolidayHeaderFrame(96 * 3, HEADER, false).sheet?.from, { x: 0, y: 0 });
});

void test('the celebration plays four rows of its sheet every fifteen seconds', () => {
    assert.deepEqual(wiredHolidayHeaderFrame(17, HEADER, true).sheet, { at: { x: 304, y: 0, width: 96, height: 64 }, from: { x: 96, y: 64 } });
    assert.equal(wiredHolidayHeaderFrame(64, HEADER, true).sheet, null);
    assert.deepEqual(wiredHolidayHeaderFrame(240, HEADER, true).sheet?.from, { x: 0, y: 256 });
});

void test('the snow falls and sways, two layers of it with the fireworks', () => {
    assert.deepEqual(wiredHolidayHeaderFrame(0, HEADER, true).snow, [ { x: -8, y: -152 } ]);
    assert.deepEqual(wiredHolidayHeaderFrame(63, HEADER, false).snow.map(({ y }) => y), [ -89, -314 ]);
    assert.deepEqual(wiredHolidayHeaderFrame(64, HEADER, false).snow.map(({ y }) => y), [ -152, -376 ]);
});

void test('January and the days from 26 December show the celebration', () => {
    assert.equal(isWiredNewYear(new Date('2026-12-25T23:59:59Z')), false);
    assert.equal(isWiredNewYear(new Date('2026-12-26T00:00:00Z')), true);
    assert.equal(isWiredNewYear(at('2027-01-03')), true);
});

void test('a frame under the name is split around it', () => {
    const rect = { x: 300, y: 0, width: 96, height: 64 };

    assert.deepEqual(splitWiredHolidayRect(rect, { x: 10, y: 10, width: 200, height: 30 }), { covered: null, rest: [ rect ] });
    assert.deepEqual(splitWiredHolidayRect(rect, { x: 10, y: 10, width: 310, height: 30 }), {
        covered: { x: 300, y: 10, width: 20, height: 30 },
        rest: [ { x: 300, y: 0, width: 96, height: 10 }, { x: 300, y: 40, width: 96, height: 24 }, { x: 320, y: 10, width: 76, height: 30 } ],
    });
});
