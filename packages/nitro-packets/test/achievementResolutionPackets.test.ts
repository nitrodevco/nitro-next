/**
 * The achievement resolution furni's packets as AS3 reads and writes them: `AchievementResolutionsMessageParser`
 * with its `AchievementResolutionData`, `AchievementResolutionProgressMessageParser`,
 * `AchievementResolutionCompletedMessageParser`, and the two composers its windows send.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AchievementResolutionCompletedMessage } from '../src/incoming/Game/Lobby/AchievementResolutionCompletedMessage';
import { AchievementResolutionProgressMessage } from '../src/incoming/Game/Lobby/AchievementResolutionProgressMessage';
import { AchievementResolutionsMessage } from '../src/incoming/Game/Lobby/AchievementResolutionsMessage';
import { GetResolutionAchievementsComposer } from '../src/outgoing/Game/Lobby/GetResolutionAchievementsComposer';
import { ResetResolutionAchievementComposer } from '../src/outgoing/Game/Lobby/ResetResolutionAchievementComposer';

/** Reads `values` in order with `parse`, failing on one of another type and on any left over. */
const read = <T>(values: (number | string)[], parse: (wrapper: IMessageDataWrapper) => T): T => {
    const queue = [ ...values ];
    const take = (type: string) => {
        const value = queue.shift();

        assert.equal(typeof value, type);

        return value;
    };
    const data = parse({ readInt: () => take('number'), readString: () => take('string') } as unknown as IMessageDataWrapper);

    assert.equal(queue.length, 0);

    return data;
};

void test('the offer is the furni, each achievement with the level to reach, and the seconds left', () => {
    const data = read([ 90, 2, 5, 2, 'ACH_RoomEntry3', 3, 0, 6, 1, 'ACH_Login1', 1, 1, 3600 ], wrapper => new AchievementResolutionsMessage().parse(wrapper));

    assert.deepEqual(data, {
        stuffId: 90,
        achievements: [
            { achievementId: 5, level: 2, badgeId: 'ACH_RoomEntry3', requiredLevel: 3, state: 0 },
            { achievementId: 6, level: 1, badgeId: 'ACH_Login1', requiredLevel: 1, state: 1 },
        ],
        endTime: 3600,
    });
});

void test('progress is the furni, the achievement, its badge, the two numbers and the seconds left', () => {
    const data = read([ 90, 5, 'ACH_RoomEntry3', 12, 20, 60 ], wrapper => new AchievementResolutionProgressMessage().parse(wrapper));

    assert.deepEqual(data, { stuffId: 90, achievementId: 5, requiredLevelBadgeCode: 'ACH_RoomEntry3', userProgress: 12, totalProgress: 20, endTime: 60 });
});

void test('completion is the furni\'s class name and the badge', () => {
    assert.deepEqual(read([ 'ny2013_res', 'ACH_RoomEntry3' ], wrapper => new AchievementResolutionCompletedMessage().parse(wrapper)), { stuffCode: 'ny2013_res', badgeCode: 'ACH_RoomEntry3' });
});

void test('a furni is opened or given an achievement with one packet and reset with the other', () => {
    assert.deepEqual(new GetResolutionAchievementsComposer({ objectId: 90, selectedAchievementId: 5 }).compose(), [ 90, 5 ]);
    assert.deepEqual(new ResetResolutionAchievementComposer({ objectId: 90 }).compose(), [ 90 ]);
});
