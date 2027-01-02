/**
 * The sanction a call for help topic picks in the mod action window (`modActionForTopic`), from
 * `cfh.topic_id.to.sanction_type_id`.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

/** What is picked before the topic. */
const CURRENT = 3;

const picks = (mapping, topicId) => {
    const { MOD_ACTIONS, modActionForTopic } = loadSource('nitro-react/src/commands/moderation/moderationCommands', {
        '@nitrodevco/nitro-packets': {},
        '#base/context/communication': {},
        '#base/context/moderation': {},
        '#base/context/system': { configString: key => ((key === 'cfh.topic_id.to.sanction_type_id') ? mapping : '') },
    });
    const index = modActionForTopic(topicId, CURRENT);

    return (index < 0) ? index : MOD_ACTIONS[index].name;
};

await test('a topic picks the action its id is mapped to, which is not the action\'s place in the menu', () => {
    assert.equal(picks('0=1,3=6,13=106,16=102', 3), 'Ban 100 years');
    assert.equal(picks('0=1,3=6,13=106,16=102', 13), 'Ban avatar-only 100 years');
    assert.equal(picks('0=1,3=6,13=106,16=102', 16), 'Lock trade 1 week');
});

await test('a topic that is not mapped takes topic 0\'s action, and none without it', () => {
    assert.equal(picks('0=1,3=6', 99), 'Alert');
    assert.equal(picks('3=6', 99), -1);
    assert.equal(picks('', 3), -1);
});

await test('an entry that is no pair is passed over, and the first of two for a topic counts', () => {
    assert.equal(picks('0=1,3,3=6=2,3=x,3=6', 3), 'Alert');
    assert.equal(picks('3=6,3=1', 3), 'Ban 100 years');
});

await test('an action the menu does not have leaves the pick as it is', () => {
    assert.equal(picks('3=999', 3), 'Ban 7 days');
});
