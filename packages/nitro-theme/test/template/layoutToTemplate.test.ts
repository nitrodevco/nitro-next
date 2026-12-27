import assert from 'node:assert/strict';
import { test } from 'node:test';

import { frameMarginsOf, layoutNodeToTemplate, layoutToTemplate, parseLayoutXml, unescapeAs3 } from '../../src/template/layoutToTemplate';
import { localizeCaption, resolveTextKeys } from '../../src/template/localizeCaption';

const layout = (param: string) => `<layout name="sample" width="60" height="40"><window>
    <container width="60" height="40" params="16"><params><param name="${param}"/></params><children>
        <text name="label" width="30" height="10" caption="%24%7Bsample.title%7D"/>
    </children></container>
</window></layout>`;

void test('a parsed layout converts as its text does', () => {
    const xml = layout('relative_scale_strech');

    assert.deepEqual(layoutNodeToTemplate(parseLayoutXml(xml)), layoutToTemplate(xml));
    assert.deepEqual(layoutToTemplate(xml)?.elements[0].params?.scale, [ 'stretch', 'stretch' ]);
    assert.equal(layoutNodeToTemplate(parseLayoutXml('<layout name="none"/>')), undefined);
    assert.equal(layoutNodeToTemplate(undefined), undefined);
});

void test('a param name the client does not have is refused, unless asked to leave it out', () => {
    const xml = layout('relative_scale_stre');

    assert.throws(() => layoutToTemplate(xml), /Unknown window parameter "relative_scale_stre"/);
    assert.deepEqual(layoutToTemplate(xml, { ignoreUnknownParams: true })?.elements[0].params, { parentGraphics: true });
});

void test('a frame\'s content area is its style\'s under its own margins, typed or as text', () => {
    assert.deepEqual(frameMarginsOf({}, [ 6, 25, 6, 7 ]), [ 6, 25, 6, 7 ]);
    assert.deepEqual(frameMarginsOf({ margin_top: 30, margin_left: '2' }, [ 6, 25, 6, 7 ]), [ 2, 30, 6, 7 ]);
    assert.deepEqual(frameMarginsOf({ margin_top: 'tall' }), [ 0, 0, 0, 0 ]);
});

void test('escapes are read as Flash reads them', () => {
    assert.equal(unescapeAs3('l%F6kj %u203A 100%'), 'lökj › 100%');
    assert.equal(parseLayoutXml('<text caption="&#65;&#x203A;&#99999999;"/>')?.attrs.caption, 'A›&#99999999;');
});

void test('a caption is a key only from its start, and a text may name another', () => {
    const texts: Record<string, string> = { greeting: 'Hello ${name}', name: 'Bobba', loop: '${loop}!' };
    const read = (caption: string) => localizeCaption(caption, text => resolveTextKeys(text, key => texts[key]));

    assert.equal(read('${greeting}'), 'Hello Bobba');
    assert.equal(read('A note with ${name}'), 'A note with ${name}');
    assert.equal(read('${missing}'), '${missing}');
    // One that names itself stops after a few levels.
    assert.equal(read('${loop}'), '${loop}!!!!');
});
