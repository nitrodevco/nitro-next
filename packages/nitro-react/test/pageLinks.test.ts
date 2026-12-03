/**
 * Build 128's guards on what the client hands the page around it: `_je` / `navigateToURL` open a
 * page only for an http or https URL with no user name or password, resolved against the page
 * (`resolveWebPageUrl`, `openWebPage`, `openHabboMainPage`), and `ExternalInterface.call` calls only
 * the page functions `installBrowserExternalInterfaces_2` allows (`callPageFunction`).
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { callPageFunction, PAGE_FUNCTIONS, tryCallPageFunction } from '../src/utils/callPageFunction';
import { openHabboMainPage, openWebPage, resolveWebPageUrl } from '../src/utils/openWebPage';

const PAGE = 'https://hotel.example.com/client/index.html';

const resolved = (url: string, base: string = PAGE) => resolveWebPageUrl(url, base)?.href;

void test('an http or https link opens as it is', () => {
    assert.equal(resolved('https://help.habbo.com/hc/en-us'), 'https://help.habbo.com/hc/en-us');
    assert.equal(resolved('http://example.com/page?x=1#top'), 'http://example.com/page?x=1#top');
    assert.equal(resolved('HTTPS://EXAMPLE.COM/A'), 'https://example.com/A');
});

void test('a relative link is resolved against the page', () => {
    assert.equal(resolved('/shop'), 'https://hotel.example.com/shop');
    assert.equal(resolved('settings/wallet'), 'https://hotel.example.com/client/settings/wallet');
    assert.equal(resolved('//cdn.example.com/x'), 'https://cdn.example.com/x');
});

void test('another scheme opens nothing', () => {
    assert.equal(resolved('javascript:alert(1)'), undefined);
    assert.equal(resolved(' JavaScript:alert(1)'), undefined);
    assert.equal(resolved('data:text/html,<script>alert(1)</script>'), undefined);
    assert.equal(resolved('event:navigator/goto/1'), undefined);
    assert.equal(resolved('file:///C:/Windows'), undefined);
    assert.equal(resolved('ftp://example.com/'), undefined);
    // Relative to a page that is not http(s) itself.
    assert.equal(resolved('/shop', 'file:///C:/client/index.html'), undefined);
});

void test('a link with a user name or a password opens nothing', () => {
    assert.equal(resolved('https://user@example.com/'), undefined);
    assert.equal(resolved('https://user:secret@example.com/'), undefined);
    assert.equal(resolved('https://:secret@example.com/'), undefined);
});

void test('a blank or unparsable link opens nothing', () => {
    assert.equal(resolved(''), undefined);
    assert.equal(resolved('   '), undefined);
    assert.equal(resolved('http://'), undefined);
    assert.equal(resolved('https://exa mple.com/'), undefined);
});

/** A page with `window.open` recorded, its `baseURI` the client's page. */
const stubPage = () => {
    const opened: { url: string; target: string; features: string | undefined }[] = [];
    const handle = { opener: 'client' as unknown };

    Reflect.set(globalThis, 'window', {
        document: { baseURI: PAGE },
        open: (url: string, target: string, features?: string) => {
            opened.push({ url, target, features });

            return handle;
        },
    });

    return { opened, handle };
};

afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
});

void test('openWebPage opens an allowed page in a new tab, and nothing else', () => {
    const { opened } = stubPage();

    openWebPage('/shop');
    openWebPage('javascript:alert(1)');
    openWebPage('');

    assert.deepEqual(opened, [ { url: 'https://hotel.example.com/shop', target: '_blank', features: 'noopener' } ]);
});

void test('openHabboMainPage opens an allowed page in habboMain without an opener, and nothing else', () => {
    const { opened, handle } = stubPage();

    openHabboMainPage('https://user:secret@example.com/');
    openHabboMainPage('data:text/html,x');
    openHabboMainPage('https://help.habbo.com/');

    assert.deepEqual(opened, [ { url: 'https://help.habbo.com/', target: 'habboMain', features: undefined } ]);
    assert.equal(handle.opener, null);
});

void test('the allowlist is build 128\'s nineteen names, and holds every function the client calls', () => {
    assert.equal(PAGE_FUNCTIONS.size, 19);

    for (const name of [ 'FlashExternalInterface.track', 'FlashExternalInterface.logLoginStep', 'TargetedWebOffer.checkOffer', 'SponsorPay.loadIntegration', 'SponsorPay.showVideo', 'SponsorPay.backgroundLoad', 'supersonicAdsLoadCampaigns', 'supersonicAdsCamapaignEngage' ]) {
        assert.ok(PAGE_FUNCTIONS.has(name), name);
    }
});

void test('an allowed function is called on its owner with the arguments', () => {
    const calls: unknown[][] = [];
    const owner = {
        track(this: unknown, ...args: unknown[]) {
            calls.push([ this, ...args ]);

            return 'tracked';
        },
    };

    Reflect.set(globalThis, 'FlashExternalInterface', owner);

    try {
        assert.equal(callPageFunction('FlashExternalInterface.track', 'category', 'action', 3), 'tracked');
        assert.deepEqual(calls, [ [ owner, 'category', 'action', 3 ] ]);
    } finally {
        Reflect.deleteProperty(globalThis, 'FlashExternalInterface');
    }
});

void test('a path off the list is not called, nor evaluated', () => {
    let called = 0;

    Reflect.set(globalThis, 'pageSecret', () => called++);

    try {
        assert.throws(() => callPageFunction('pageSecret'), /not a page function/);
        assert.throws(() => callPageFunction('window.pageSecret'), /not a page function/);
        assert.throws(() => callPageFunction('(() => pageSecret())'), /not a page function/);
        assert.throws(() => callPageFunction('FlashExternalInterface.track; pageSecret()'), /not a page function/);
        assert.equal(tryCallPageFunction('pageSecret'), undefined);
        assert.equal(called, 0);
    } finally {
        Reflect.deleteProperty(globalThis, 'pageSecret');
    }
});

void test('an allowed name the page does not have throws, and the try form answers undefined', () => {
    assert.throws(() => callPageFunction('SponsorPay.showVideo'), /is not a function/);
    assert.throws(() => callPageFunction('supersonicAdsLoadCampaigns'), /is not a function/);
    assert.equal(tryCallPageFunction('TargetedWebOffer.checkOffer'), undefined);
});
