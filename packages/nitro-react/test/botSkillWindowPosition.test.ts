/**
 * A bot's Change Name and Setup Speech windows open over the menu they were asked for from
 * (`BotSkillConfigurationViewBase.open`), each skill in a window of its own.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStore } from 'zustand';

import { getBotSkillWindowPosition } from '../src/components/room/widgets/bot-skills/botSkillWindowPosition';
import { BOT_SKILL_CHANGE_NAME, BOT_SKILL_SETUP_CHAT, createRoomBotsSlice, RoomBotsSlice } from '../src/context/room/store/RoomBotsSlice';

const DESKTOP = { width: 1024, height: 768 };
const NAME = { width: 209, height: 119 };

void test('the window has its bottom centre on the menu\'s, on whole pixels', () => {
    assert.deepEqual(getBotSkillWindowPosition({ x: 600, y: 400 }, NAME, DESKTOP), { x: 495, y: 281 });
});

void test('a window that would hang over an edge of the desktop is moved back onto it', () => {
    assert.deepEqual(getBotSkillWindowPosition({ x: 20, y: 60 }, NAME, DESKTOP), { x: 0, y: 0 });
    assert.deepEqual(getBotSkillWindowPosition({ x: 1000, y: 800 }, NAME, DESKTOP), { x: 815, y: 649 });
});

void test('there is one window for each skill, and one opened again starts over at its new place', () => {
    const store = createStore<RoomBotsSlice>()(createRoomBotsSlice);
    const { openBotSkillConfiguration, setBotSkillConfigurationData, closeBotSkillConfiguration } = store.getState();
    const open = () => store.getState().botSkillConfigurations.map(({ botId, skillType, point, data }) => [ botId, skillType, point.x, data ]);

    openBotSkillConfiguration(1, BOT_SKILL_CHANGE_NAME, { x: 10, y: 10 });
    openBotSkillConfiguration(1, BOT_SKILL_SETUP_CHAT, { x: 20, y: 20 });
    setBotSkillConfigurationData(1, BOT_SKILL_CHANGE_NAME, 'Bob');
    setBotSkillConfigurationData(2, BOT_SKILL_SETUP_CHAT, 'another bot\'s');

    assert.deepEqual(open(), [ [ 1, BOT_SKILL_CHANGE_NAME, 10, 'Bob' ], [ 1, BOT_SKILL_SETUP_CHAT, 20, undefined ] ]);

    const openingId = store.getState().botSkillConfigurations[0].openingId;

    openBotSkillConfiguration(2, BOT_SKILL_CHANGE_NAME, { x: 30, y: 30 });

    assert.deepEqual(open(), [ [ 1, BOT_SKILL_SETUP_CHAT, 20, undefined ], [ 2, BOT_SKILL_CHANGE_NAME, 30, undefined ] ]);
    assert.notEqual(store.getState().botSkillConfigurations[1].openingId, openingId);

    closeBotSkillConfiguration(BOT_SKILL_SETUP_CHAT);

    assert.deepEqual(open(), [ [ 2, BOT_SKILL_CHANGE_NAME, 30, undefined ] ]);
});
