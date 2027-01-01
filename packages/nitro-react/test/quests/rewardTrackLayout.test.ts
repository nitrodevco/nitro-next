/** Where the reward track's tabs, tasks and task details go as the window gets lower (`rewardTrackLayout`). */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { layoutTemplate, layoutToTemplate, resolveTemplateNames, TemplateElement, TemplateRect, TemplateWindows } from '@nitrodevco/nitro-theme';

import { arrangeRewardTrackDetails, arrangeRewardTrackPremiumTier, arrangeRewardTrackTaskList, arrangeRewardTrackTaskRow, isRewardTrackTabCut, layoutRewardTrackDetails, layoutRewardTrackTabs, rewardTrackTabWidth } from '../../src/views/reward-track/rewardTrackLayout';

const HEADER_WIDTH = 444;
const SPACING = 7;
const HINT_Y = 331;

void test('the tabs are below the title at the layout\'s width while the window has its height', () => {
    assert.deepEqual(layoutRewardTrackTabs([ 64, 70, 80 ], SPACING, HEADER_WIDTH, 232, false), { headerHeight: 95, x: 14, y: 58, width: 416, widths: [ 88, 88, 88 ] });
});

void test('a compact window puts the tabs beside a title that leaves them room', () => {
    // 64 + 64 + 30 + 14 = 172, up to 430.
    assert.deepEqual(layoutRewardTrackTabs([ 64, 64, 30 ], SPACING, HEADER_WIDTH, 246, true), { headerHeight: 57, x: 258, y: 14, width: 172, widths: [ 64, 64, 30 ] });
    assert.equal(layoutRewardTrackTabs([ 64, 64, 30 ], SPACING, HEADER_WIDTH, 247, true).headerHeight, 95);
});

void test('tabs wider than the layout\'s keep their captions, and narrow together once they do not fit', () => {
    assert.deepEqual(layoutRewardTrackTabs([ 90, 150, 160 ], SPACING, HEADER_WIDTH, 232, false).widths, [ 90, 150, 160 ]);

    const { widths } = layoutRewardTrackTabs([ 64, 264, 264 ], SPACING, HEADER_WIDTH, 232, false);

    assert.deepEqual(widths, [ 64, 169, 169 ]);
    assert.equal(isRewardTrackTabCut(246, widths[1]), true);
    assert.equal(isRewardTrackTabCut(20, widths[0]), false);
});

void test('a tab is as wide as its caption and its padding, from a minimum', () => {
    assert.equal(rewardTrackTabWidth(20), 64);
    assert.equal(rewardTrackTabWidth(60.2), 79);
});

void test('the task details close up as their hint moves up, the levels\' list taking what is left', () => {
    assert.deepEqual(layoutRewardTrackDetails(HINT_Y, false).list, { y: 35, height: 150, spacing: 9 });

    // 20 lower: the picture's part gives way first.
    assert.deepEqual(layoutRewardTrackDetails(HINT_Y - 20, true), {
        headerHeight: 121,
        image: { x: 16, y: 35, width: 52, height: 50 },
        name: { x: 78, y: 38 },
        description: { x: 78, y: 59, width: 528, height: 62 },
        levels: { y: 121, height: 182 },
        list: { y: 32, height: 150, spacing: 9 },
    });
    // The window at its least height.
    assert.deepEqual(layoutRewardTrackDetails(HINT_Y - 186, true).list, { y: 32, height: 44, spacing: 4 });
});

const url = new URL('../../../../scripts/habbo-js-resources/habbo-quest-engine-com/reward_track_main.xml', import.meta.url);
const skip = !existsSync(url) && 'Local habbo-js-resources layout unavailable';

/** The window laid out `height` high, its texts 6 pixels a character on lines of 12, by element name. */
const layOut = (height: number, arrange: (windows: TemplateWindows) => void, captions: Record<string, string> = {}) => {
    const { elements } = layoutToTemplate(readFileSync(url, 'utf8'))!;
    const element = (key: string) => resolveTemplateNames(elements, [ key ]).targets.get(key)!;
    const rects = layoutTemplate(elements, {
        captionOf: ({ name }) => captions[name ?? ''] ?? 'text',
        measure: (_element: TemplateElement, text: string, wrap?: number) => {
            const lines = wrap ? Math.ceil((text.length * 6) / wrap) : 1;

            return { width: (text.length * 6) + 4, height: (lines * 12) + 4, textWidth: text.length * 6, textHeight: lines * 12 };
        },
    }, { width: 1103, height }, windowOf => arrange({ find: key => (element(key) ? windowOf(element(key)) : undefined), root: () => windowOf(elements[0]) }));

    return (key: string): TemplateRect => rects.get(element(key))!;
};

void test('the lowest window keeps its tasks over the premium line and its levels over the hint', { skip }, () => {
    const rect = layOut(536, (windows) => {
        arrangeRewardTrackTaskList(windows, [ 64, 64, 64 ], true);
        arrangeRewardTrackDetails(windows, true, true);
    });

    assert.equal(rect('task_list/header').height, 57);
    assert.equal(rect('tasks').y, 57);
    assert.equal(rect('tasks').y + rect('tasks').height, rect('reward_info').y - 8);
    assert.equal(rect('task_levels').y + rect('task_levels').height, rect('task_hint_border').y - 8);
    assert.equal(rect('levels').height, 44);
    assert.equal(rect('task_hint_text').x + rect('task_hint_text').width, rect('hint_redirect_btn').x - 10);
});

void test('a window of its layout\'s height keeps the layout\'s places', { skip }, () => {
    const before = layOut(722, () => undefined);
    const after = layOut(722, (windows) => {
        arrangeRewardTrackTaskList(windows, [ 64, 64, 64 ], false);
        arrangeRewardTrackDetails(windows, true, false);
    });

    for (const key of [ 'task_list/header', 'tab_selection/@1', 'tasks', 'task_info_header', 'task_info_img', 'task_info_name_region', 'task_info_description', 'task_levels', 'levels' ]) assert.deepEqual(after(key), before(key), key);
});

void test('a task row grows by the lines its description wraps to', { skip }, () => {
    const row = (description: string) => layOut(722, ({ find }) => arrangeRewardTrackTaskRow({ root: () => find('task_template'), find: key => find(`task_template/${key}`) }), { task_description: description });
    const short = row('short');
    const long = row('a description that takes two lines of its column, no more');

    assert.equal(short('task_template').height, 61);
    assert.equal(long('task_template').height, 73);
    assert.equal(long('task_template/loading_bar').y, short('task_template/loading_bar').y + 12);
    assert.equal(long('task_image').y, short('task_image').y + 6);
});

void test('premium labels of more lines go to the tier\'s bottom, and the gift goes once they reach it', { skip }, () => {
    const tier = (description: string) => layOut(722, arrangeRewardTrackPremiumTier, { title: 'Premium', desc: description });
    const line = tier('short');
    const lines = tier('a description of two lines');
    const many = tier('a description that goes on for so many lines that it leaves the gift no room');

    assert.equal(line('premium_image').x, 24);
    assert.equal(lines('premium_labels').y + lines('premium_labels').height, 78);
    assert.deepEqual([ lines('premium_image').x, lines('premium_image').y, lines('premium_image').hidden ], [ 29, 0, undefined ]);
    assert.equal(many('premium_image').hidden, true);
});
