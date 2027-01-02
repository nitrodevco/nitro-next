/** What a chat bubble's text field is given (`ChatBubbleContent`): the order of escaping and the client's own html. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource, readSource } from '../../../../tools/load-source.mjs';

const { RoomChatTypeEnum } = loadSource('nitro-api/src/session/enum/RoomChatTypeEnum');
// The escaping needs none of what its file draws text with.
const CANVAS = 'nitro-theme/src/chat/ChatBubbleCanvas';
const unused = Object.fromEntries([ ...readSource(`${CANVAS}.ts`).matchAll(/from '([^']+)'/g) ].map(x => [ x[1], {} ]));
const { escapeChatMarkup } = loadSource(CANVAS, unused);
const { buildChatBubbleMarkup, resolveChatBubbleText } = loadSource('nitro-react/src/chat/ChatBubbleContent', {
    '@nitrodevco/nitro-api': { RoomChatTypeEnum },
    '@nitrodevco/nitro-theme/chat': { applyChatColourToChat: text => text, escapeChatMarkup },
    '#base/utils': {},
    './chatBubbleTheme': { chatBubbleTheme: () => undefined },
});

const NOTICE = { allowHTML: false, isAnonymous: true, isNotification: false, textColor: 0 };

const markupOf = (chatType, text, extraParam) => buildChatBubbleMarkup(resolveChatBubbleText({ chatType, text, extraParam }, 'Ada', key => key), 'Ada', chatType, NOTICE, []).markup;

// Flash escapes a line (`fixHtml`) before it fills in the 67 gesture's (`applySpecialChatContent`). Ours escaped both, and
// the bubble read `<b>6666666...`.
await test('the 67 gesture\'s own html is drawn, what a player types is escaped', () => {
    assert.equal(markupOf(RoomChatTypeEnum.SpecialSystem, '', 67), '<b>6666666...  77777777777777...</b>');
    assert.equal(markupOf(RoomChatTypeEnum.SpecialSystem, '<b>hi</b>', 1), '');
    assert.equal(markupOf(RoomChatTypeEnum.Speak, '<b>hi</b>', 0), '&lt;b&gt;hi&lt;/b&gt;');
});
