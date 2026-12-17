/**
 * The friends to invite to a group - build 140's `UnknownClass_cc4d70`, `group_invite_friends`, a
 * `friend_row` (`UnknownClass_9856db`) each: the face, which opens the profile, the name, and the
 * invite button, which says how far inviting is. Sorted by name, fifty a page, those whose name holds
 * what is searched for. The rows take the scrollbar's place while there is none.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { IMessengerFriend } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { AvatarFaceImage } from '#base/components';
import { GROUP_INVITE_FRIENDS_FRAME_ID, GROUP_INVITE_NONE, GROUP_INVITE_SENDING, GROUP_INVITE_SENT, groupInviteKey } from '#base/context/groups';
import { useTranslation } from '#base/context/system';
import { findTemplateChild, TemplateItem, TemplateWindow, useTemplate, useTemplateFrame } from '#base/theme';

export interface GroupInviteFriendsViewProps {
    groupId: number;
    groupName: string;
    friends: Record<number, IMessengerFriend>;
    /** `GROUP_INVITE_*` by `groupInviteKey`. */
    inviteStates: Readonly<Record<string, number>>;
    onClose: () => void;
    onProfile: (userId: number) => void;
    onInvite: (userId: number) => void;
}

const TEMPLATE = 'habbo-groups-com/group_invite_friends';

const PAGE_SIZE = 50;
/** How much wider a row is without a scrollbar. */
const ROW_WIDTH_WITHOUT_SCROLLBAR = 10;
/** `HabboFaceFocuser.focusUserFace(image, HEAD, 2, 1)`. */
const FACE_DIRECTION = 2;

const INVITE_CAPTIONS: Record<number, string> = {
    [GROUP_INVITE_NONE]: '${groups.invite_friends.invite}',
    [GROUP_INVITE_SENDING]: '${groups.invite_friends.sending}',
    [GROUP_INVITE_SENT]: '${groups.invite_friends.sent}',
};

const compareNames = (a: string, b: string) => ((a < b) ? -1 : ((a > b) ? 1 : 0));

export const GroupInviteFriendsView = ({ groupId, groupName, friends, inviteStates, onClose, onProfile, onInvite }: GroupInviteFriendsViewProps) => {
    const t = useTranslation();
    const template = useTemplate(TEMPLATE);
    const frame = useTemplateFrame({ id: GROUP_INVITE_FRIENDS_FRAME_ID, centered: true, rememberPosition: false, onClose });
    const [ searchText, setSearchText ] = useState('');
    const [ wantedPage, setWantedPage ] = useState(0);

    const search = searchText.trim().toLowerCase();
    const found = Object.values(friends)
        .filter(friend => friend.name.toLowerCase().includes(search))
        .sort((a, b) => compareNames(a.name.toLowerCase(), b.name.toLowerCase()));
    const pageCount = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(wantedPage, pageCount - 1);
    const shown = found.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const row = template && findTemplateChild(template.elements, 'friend_row');

    const rows: TemplateItem[] = row
        ? shown.map((friend) => {
                const state = inviteStates[groupInviteKey(groupId, friend.playerId)] ?? GROUP_INVITE_NONE;

                return {
                    key: String(friend.playerId),
                    from: row,
                    bindings: {
                        friend_name: { caption: friend.name },
                        profile_region: { onPointerTap: () => onProfile(friend.playerId) },
                        face_bitmap: {
                            children: !!friend.figure && (
                                <AvatarFaceImage
                                    figure={friend.figure}
                                    gender={AvatarGenderType.Male}
                                    direction={FACE_DIRECTION}
                                    layout={{ position: 'absolute', left: 0, top: 0 }}
                                />
                            ),
                        },
                        invite: { caption: INVITE_CAPTIONS[state], disableSection: state !== GROUP_INVITE_NONE, onPointerTap: () => onInvite(friend.playerId) },
                    },
                };
            })
        : [];

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            arrange={({ find }) => {
                const list = find('friends_list');

                if (!list || !row) return;

                const width = row.width + (list.isScrollBarVisible ? 0 : ROW_WIDTH_WITHOUT_SCROLLBAR);

                for (const item of list.listItems) item.setWidth(width);
            }}
            bindings={{
                group_name: { caption: groupName },
                search_placeholder: { visible: searchText.length === 0 },
                search_input: {
                    caption: searchText,
                    onChange: (text) => {
                        setSearchText(text);
                        setWantedPage(0);
                    },
                },
                // Every fill takes the list back to its top: another page, or other friends on it.
                friends_list: { items: rows, scrollResetKey: `${page}:${search}:${shown.map(friend => friend.playerId).join()}` },
                empty: { visible: shown.length === 0 },
                previous: { disableSection: page === 0, onPointerTap: () => setWantedPage(Math.max(0, page - 1)) },
                next: { disableSection: (page + 1) >= pageCount, onPointerTap: () => setWantedPage(Math.min(pageCount - 1, page + 1)) },
                page: { caption: t('groups.invite_friends.page', '', { page: String(page + 1), pages: String(pageCount) }) },
            }}
        />
    );
};
