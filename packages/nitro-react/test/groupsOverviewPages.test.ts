/**
 * The pages behind the groups window as build 140's `UnknownClass_b27045` keeps them: a hundred groups
 * to a request, what is held shown at once, the next hundred asked for before it is needed.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GetGroupsOverviewComposerType, GroupsOverviewMessageType, IGroupOverviewEntry } from '@nitrodevco/nitro-packets';

import { GroupsOverviewPages } from '../src/context/groups/store/GroupsOverviewPages';

const entry = (groupId: number): IGroupOverviewEntry => ({ groupId, name: `Group ${groupId}`, description: '', badgeCode: '', memberCount: 1, role: 0, homeRoomId: 0, invitationId: 0, inviterId: 0, inviterName: '', score: 0, creationDate: '' });

const setUp = () => {
    const requests: GetGroupsOverviewComposerType[] = [];
    const shown: { ids: number[]; pageIndex: number; totalEntries: number }[] = [];
    const errors: number[] = [];
    const clock = { now: 0 };
    const pages = new GroupsOverviewPages(request => requests.push(request), () => clock.now);
    const listener = {
        onData: (entries: IGroupOverviewEntry[], pageIndex: number, totalEntries: number) => shown.push({ ids: entries.map(x => x.groupId), pageIndex, totalEntries }),
        onError: (code: number) => errors.push(code),
    };
    const answer = (request: GetGroupsOverviewComposerType, totalEntries: number, changes: Partial<GroupsOverviewMessageType> = {}) => {
        const first = request.pageIndex * request.pageSize;

        pages.onResult({
            requestId: request.requestId,
            resultCode: 0,
            category: request.category,
            pageIndex: request.pageIndex,
            pageSize: request.pageSize,
            normalizedQuery: request.query,
            totalEntries,
            entries: Array.from({ length: Math.max(0, Math.min(request.pageSize, totalEntries - first)) }, (_, index) => entry(first + index)),
            ...changes,
        });
    };

    return { pages, requests, shown, errors, clock, listener, answer };
};

void test('a page is cut from a request for a hundred, and the pages after it need no other', () => {
    const { pages, requests, shown, listener, answer } = setUp();

    pages.requestPage(4, '', 0, listener);
    assert.deepEqual(requests, [ { requestId: 1, category: 4, pageIndex: 0, pageSize: 100, query: '' } ]);

    answer(requests[0], 45);
    pages.requestPage(4, '', 2, listener);

    assert.equal(requests.length, 1);
    assert.deepEqual(shown.map(page => [ page.ids[0], page.ids.length, page.pageIndex, page.totalEntries ]), [ [ 0, 20, 0, 45 ], [ 40, 5, 2, 45 ] ]);
});

void test('the next hundred is asked for one page before it is needed', () => {
    const { pages, requests, listener, answer } = setUp();

    pages.requestPage(4, '', 0, listener);
    answer(requests[0], 250);
    pages.requestPage(4, '', 2, listener);
    assert.equal(requests.length, 1);

    pages.requestPage(4, '', 3, listener);
    assert.equal(requests.length, 2);
    assert.equal(requests[1].pageIndex, 1);

    // Already on its way.
    pages.requestPage(4, '', 4, listener);
    assert.equal(requests.length, 2);
});

void test('a page a minute old is shown and asked for again', () => {
    const { pages, requests, shown, clock, listener, answer } = setUp();

    pages.requestPage(4, '', 0, listener);
    answer(requests[0], 5);
    clock.now = 60000;
    pages.requestPage(4, '', 0, listener);
    assert.equal(requests.length, 1);

    clock.now = 60001;
    pages.requestPage(4, '', 0, listener);
    assert.equal(requests.length, 2);
    assert.equal(shown.length, 3);
});

void test('answers for another category, another search or a list since forgotten are dropped', () => {
    const { pages, requests, shown, errors, listener, answer } = setUp();

    pages.requestPage(4, '', 0, listener);
    pages.requestPage(5, '', 0, listener);
    answer(requests[0], 5);
    answer(requests[1], 5, { normalizedQuery: 'other' });
    assert.equal(shown.length, 0);

    pages.requestPage(5, 'Cat', 0, listener);
    answer(requests[2], 5, { normalizedQuery: 'cat' });
    assert.equal(shown.length, 1, 'a search is compared without its case');

    pages.requestPage(0, '', 0, listener);
    pages.invalidate();
    answer(requests[3], 0, { resultCode: 8 });
    assert.deepEqual(errors, []);
});

void test('an error is only told for the page shown, and a page past the end becomes the last one', () => {
    const { pages, requests, shown, errors, listener, answer } = setUp();

    pages.requestPage(4, '', 0, listener);
    answer(requests[0], 0, { resultCode: 8 });
    assert.deepEqual(errors, [ 8 ]);

    pages.requestPage(4, '', 7, listener);
    answer(requests[1], 30);
    assert.equal(requests[2].pageIndex, 0);

    answer(requests[2], 30);
    assert.deepEqual([ shown.at(-1)?.pageIndex, shown.at(-1)?.ids.length ], [ 1, 10 ]);
});
