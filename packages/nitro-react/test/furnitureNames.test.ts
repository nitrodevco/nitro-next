/**
 * `utils/furnitureNames`: build 136's furni names in the language `:lang` activated - the names a
 * furnidata file gives (`aOr`, JSON by `Mbt` and XML by `Wbt`, each kept by `addName`), a furnidata
 * entry with such a name laid over it, and the Turkish case its searches fold to
 * (`StringUtil._searchEntries`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { FurnitureTypeEnum, IFurnitureData } from '@nitrodevco/nitro-api';

import { isTurkishName, parseFurnitureNames, searchLowerCase, withFurnitureName } from '../src/utils/furnitureNames';

const entries = (names: ReadonlyMap<string, string>) => [ ...names.entries() ];

const furni = (fullName: string, originalName: string): IFurnitureData => ({
    id: 1,
    className: fullName.split('*')[0],
    fullName,
    type: FurnitureTypeEnum.Floor,
    localizedName: originalName,
    originalName,
} as IFurnitureData);

void test('a JSON furnidata gives each section its names, an entry alone as well as a list', () => {
    const names = parseFurnitureNames(` {
        "roomitemtypes": { "furnitype": [
            { "classname": "chair", "name": "  Sandalye  " },
            { "classname": "chair*2", "name": "Mavi sandalye" },
            { "classname": "table", "name": "table" },
            { "classname": "lamp", "name": "   " },
            { "classname": "", "name": "No class" },
            { "classname": "rug" }
        ] },
        "wallitemtypes": { "furnitype": { "classname": "window", "name": "Pencere" } }
    }`);

    // Trimmed; one named as its class, a blank one, one with no class or no name are not kept.
    assert.deepEqual(entries(names.floor), [ [ 'chair', 'Sandalye' ], [ 'chair*2', 'Mavi sandalye' ] ]);
    assert.deepEqual(entries(names.wall), [ [ 'window', 'Pencere' ] ]);
});

void test('an XML furnidata gives each section its names, with its references and CDATA read', () => {
    const names = parseFurnitureNames(`<?xml version="1.0" encoding="UTF-8"?>
<furnidata>
    <roomitemtypes>
        <furnitype id="1" classname="chair">
            <revision>1</revision>
            <name>Tom &amp; Jerry&#39;s &#x15F;eker</name>
        </furnitype>
        <furnitype id="2" classname='sofa*3'><name><![CDATA[Kanepe <3>]]></name></furnitype>
        <furnitype id="3" classname="empty"/>
        <furnitype id="4" classname="same"><name>same</name></furnitype>
    </roomitemtypes>
    <wallitemtypes>
        <furnitype id="5" classname="poster"><name>Afiş</name></furnitype>
    </wallitemtypes>
</furnidata>`);

    assert.deepEqual(entries(names.floor), [ [ 'chair', 'Tom & Jerry\'s şeker' ], [ 'sofa*3', 'Kanepe <3>' ] ]);
    assert.deepEqual(entries(names.wall), [ [ 'poster', 'Afiş' ] ]);
});

void test('a file that names nothing otherwise than as its class is refused', () => {
    assert.throws(() => parseFurnitureNames('{ "roomitemtypes": { "furnitype": [ { "classname": "chair", "name": "chair" } ] } }'), /no translated names/);
    assert.throws(() => parseFurnitureNames('<furnidata><roomitemtypes></roomitemtypes></furnidata>'), /no translated names/);
});

void test('a translated name is laid over the furnidata entry and tells its language', () => {
    const chair = furni('chair*2', 'Blue Chair');
    const names = new Map([ [ 'chair*2', 'Mavi sandalye' ] ]);
    const translated = withFurnitureName(chair, names, 'tr');

    assert.equal(translated.localizedName, 'Mavi sandalye');
    assert.equal(translated.translatedName, 'Mavi sandalye');
    assert.equal(translated.nameLanguage, 'tr');
    assert.equal(translated.originalName, 'Blue Chair');

    // Nothing changes: the same entry comes back.
    assert.equal(withFurnitureName(translated, names, 'tr'), translated);

    // Names go: the original name again, no language.
    const reverted = withFurnitureName(translated, undefined, undefined);

    assert.equal(reverted.localizedName, 'Blue Chair');
    assert.equal(reverted.translatedName, undefined);
    assert.equal(reverted.nameLanguage, undefined);
});

void test('the language is every name\'s while its furnidata is the one loaded, and none for a name the language lacks', () => {
    const chair = furni('chair', 'Sandalye');

    // `hash === loadedFileHash`: no names of its own, the loaded furnidata is the language's.
    assert.equal(withFurnitureName(chair, undefined, 'tr').nameLanguage, 'tr');
    assert.equal(withFurnitureName(chair, undefined, 'tr').localizedName, 'Sandalye');

    // A language that names other classes but not this one.
    const untranslated = withFurnitureName(chair, new Map([ [ 'sofa', 'Kanepe' ] ]), 'tr');

    assert.equal(untranslated.nameLanguage, undefined);
    assert.equal(untranslated.localizedName, 'Sandalye');
    assert.equal(untranslated, chair);
});

void test('a search folds Turkish text in Turkish case, any other in the plain one', () => {
    assert.equal(searchLowerCase('İSTANBUL', 'tr'), 'istanbul');
    assert.equal(searchLowerCase('IŞIK', 'tr'), 'ışık');
    assert.equal(searchLowerCase('IŞIK', 'en'), 'işik');
    assert.equal(searchLowerCase('IŞIK', undefined), 'işik');
    assert.equal(isTurkishName('tr'), true);
    assert.equal(isTurkishName('fi'), false);
    assert.equal(isTurkishName(undefined), false);
});
