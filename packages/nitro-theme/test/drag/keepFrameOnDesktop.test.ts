import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { Container } from 'pixi.js';

import { getLaidOutOrigin, isDesktopFrame, keepFrameOnDesktop, markFrameContainer } from '../../src/drag/keepFrameOnDesktop';
import { markModalDialogContainer } from '../../src/utils/modalLayer';
import { setWindowLayer } from '../../src/utils/windowLayer';

const DESKTOP = { width: 1024, height: 600 };
const TITLE_BAR = 33;

const keep = (x: number, y: number, width: number, reach: number) => keepFrameOnDesktop({ x, y, width, reach }, DESKTOP);

/** A container laid out at `left, top`. */
const box = (left = 0, top = 0) => {
    const node = new Container();

    Object.defineProperty(node, 'layout', { value: { computedLayout: { left, top, width: 100, height: 100 } } });

    return node;
};

afterEach(() => setWindowLayer(null));

void test('a frame on the desktop stays where it is', () => {
    assert.deepEqual(keep(100, 200, 300, TITLE_BAR), { x: 100, y: 200 });
});

void test('all of a frame\'s width and its title bar stay on the desktop', () => {
    assert.deepEqual(keep(-50, -20, 300, TITLE_BAR), { x: 0, y: 0 });
    assert.deepEqual(keep(900, 590, 300, TITLE_BAR), { x: 724, y: 567 });
});

void test('a frame that reaches with its full height is kept whole', () => {
    assert.deepEqual(keep(100, 400, 300, 450), { x: 100, y: 150 });
});

void test('a frame larger than the desktop keeps its title bar at the top and its right edge in reach', () => {
    assert.deepEqual(keep(-100, -50, 1200, 700), { x: -176, y: 0 });
});

void test('the laid out origin adds up the layout and the moves of every box', () => {
    const layer = box();
    const placing = box(40, 30);
    const frame = box(5, 6);

    frame.position.set(100, 200);
    layer.addChild(placing);
    placing.addChild(frame);

    assert.deepEqual(getLaidOutOrigin(frame), { x: 145, y: 236 });
});

void test('only a frame that is the desktop\'s or a modal\'s own is a desktop frame', () => {
    const layer = box();
    const window = box();
    const content = box();
    const pane = box();
    const modal = box();
    const dialog = box();
    const loose = box();

    setWindowLayer(layer);
    markModalDialogContainer(modal, true);

    for (const frame of [ window, pane, dialog, loose ]) markFrameContainer(frame);

    layer.addChild(window);
    window.addChild(content);
    content.addChild(pane);
    modal.addChild(dialog);
    new Container().addChild(loose);

    assert.equal(isDesktopFrame(window), true);
    assert.equal(isDesktopFrame(pane), false, 'a pane is part of its window');
    assert.equal(isDesktopFrame(dialog), true);
    assert.equal(isDesktopFrame(loose), false, 'a frame off the desktop, such as a preview\'s');
});
