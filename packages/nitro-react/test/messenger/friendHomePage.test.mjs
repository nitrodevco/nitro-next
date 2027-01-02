/**
 * The friend list's home button (`openFriendHomePage`): the friend's page on the hotel's site, from
 * `link.format.userpage`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const pageOf = (format, friend) => {
    const opened = [];
    const { openFriendHomePage } = loadSource('nitro-react/src/commands/user/friendListCommands', {
        '@nitrodevco/nitro-packets': {},
        '#base/context/communication': {},
        '#base/context/notifications': {},
        '#base/context/room': {},
        '#base/context/system': { configString: key => ((key === 'link.format.userpage') ? format : '') },
        '#base/context/user': {},
        '#base/utils': { openHabboMainPage: url => opened.push(url) },
        '../room/roomUserCommands': {},
    });

    openFriendHomePage(friend);

    return opened;
};

await test('the page is the hotel\'s format with the friend\'s name and id filled in', () => {
    assert.deepEqual(pageOf('https://hotel.test/profile/%username%', { playerId: 7, name: 'claudia' }), [ 'https://hotel.test/profile/claudia' ]);
    assert.deepEqual(pageOf('https://hotel.test/home/%ID%?name=%username%', { playerId: 7, name: 'claudia' }), [ 'https://hotel.test/home/7?name=claudia' ]);
});

await test('a name\'s own ?, #, % and $ stay in the name', () => {
    assert.deepEqual(pageOf('https://hotel.test/profile/%username%', { playerId: 7, name: 'a?b#c%ID%$&' }), [ 'https://hotel.test/profile/a%3Fb%23c%25ID%25%24%26' ]);
});
