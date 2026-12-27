/**
 * `groupStore`, one for the whole client (`HabboGroupsManager`). Its windows reopen onto what they
 * held (the details cache, the badge parts the server sends once), so a window-scoped store would
 * add nothing.
 */
import { createStore } from 'zustand';

import { createGroupDetailsSlice, GroupDetailsSlice } from './GroupDetailsSlice';
import { createGroupForumSlice, GroupForumSlice } from './GroupForumSlice';
import { createGroupManagementSlice, GroupManagementSlice } from './GroupManagementSlice';
import { createGroupMembersSlice, GroupMembersSlice } from './GroupMembersSlice';
import { createGroupRoomInfoSlice, GroupRoomInfoSlice } from './GroupRoomInfoSlice';
import { createGroupsOverviewSlice, GroupsOverviewSlice } from './GroupsOverviewSlice';

export type GroupStore = GroupDetailsSlice & GroupMembersSlice & GroupManagementSlice & GroupRoomInfoSlice & GroupForumSlice & GroupsOverviewSlice;

export const createGroupStore = () => createStore<GroupStore>()((set, get, store) => ({
    ...createGroupDetailsSlice(set, get, store),
    ...createGroupMembersSlice(set, get, store),
    ...createGroupManagementSlice(set, get, store),
    ...createGroupRoomInfoSlice(set, get, store),
    ...createGroupForumSlice(set, get, store),
    ...createGroupsOverviewSlice(set, get, store),
}));

export const groupStore = createGroupStore();
