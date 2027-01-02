/**
 * New additions in the catalogue (`catalogCommands`): a new index opens on them when the hotel says
 * so, and they are marked opened once, by that or by the next opening of the window.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const NORMAL = 'NORMAL';
const BUILDERS_CLUB = 'BUILDERS_CLUB';

const catalog = ({ available = true, catalogType = NORMAL, notification = true, pageOpenDisabled = false } = {}) => {
    const sent = [];
    const config = { 'toolbar.new_additions.notification.enabled': notification, 'catalog.new.additions.page.open.disabled': pageOpenDisabled };
    const state = {
        catalogType,
        newAdditionsAvailable: available,
        setNewAdditionsAvailable: (value) => { state.newAdditionsAvailable = value; },
    };
    class MarkOpened {}
    const commands = loadSource('nitro-react/src/commands/catalog/catalogCommands', {
        '@nitrodevco/nitro-api': { CatalogTypeEnum: { Normal: NORMAL, BuildersClub: BUILDERS_CLUB } },
        '@nitrodevco/nitro-packets': { MarkCatalogNewAdditionsPageOpenedComposer: MarkOpened },
        zustand: {},
        '#base/context/catalog': {},
        '#base/context/catalog-purchase': {},
        '#base/context/communication': {},
        '#base/context/game-tokens': {},
        '#base/context/system': { configBoolean: key => config[key] },
        '#base/context/user': {},
        '#base/utils': {},
        '../habbicons/habbiconCommands': {},
        './catalogClubCommands': {},
        './catalogPlacementCommands': { cancelMoverOnCatalogToggle: () => true },
        './catalogPurchaseFlowCommands': {},
    });
    const store = { getState: () => state };
    const send = composer => sent.push(composer);

    return { take: () => commands.takeCatalogNewAdditions(send, store), toggle: visible => commands.afterCatalogToggle(send, store, visible), sent };
};

await test('an index with new additions opens on them once and marks them opened', () => {
    const { take, toggle, sent } = catalog();

    assert.equal(take(), true);
    assert.equal(sent.length, 1);
    assert.equal(take(), false);

    toggle(true);

    assert.equal(sent.length, 1);
});

await test('it opens on the front page without new additions, in the builders club, or as the hotel says', () => {
    for (const options of [ { available: false }, { catalogType: BUILDERS_CLUB }, { notification: false }, { pageOpenDisabled: true } ]) {
        const { take, sent } = catalog(options);

        assert.equal(take(), false, JSON.stringify(options));
        assert.equal(sent.length, 0, JSON.stringify(options));
    }
});

await test('new additions the index did not open on are marked when the window next opens', () => {
    const { take, toggle, sent } = catalog({ pageOpenDisabled: true });

    take();
    toggle(false);

    assert.equal(sent.length, 0);

    toggle(true);
    toggle(true);

    assert.equal(sent.length, 1);
});
