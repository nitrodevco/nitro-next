/**
 * The groups window (`groups_overview`): categories down the side, and a row per group or
 * invitation. While a page is on its way the list is disabled under "loading", with what it last
 * held.
 */
import { GROUP_OVERVIEW_ROLE_ADMIN, GROUP_OVERVIEW_ROLE_MEMBER, GROUP_OVERVIEW_ROLE_NONE, GROUP_OVERVIEW_ROLE_OWNER, GROUPS_OVERVIEW_INVITATIONS, GROUPS_OVERVIEW_NEW, GROUPS_OVERVIEW_TRENDING, IGroupOverviewEntry } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { GROUPS_OVERVIEW_FRAME_ID, GroupsOverview, groupsOverviewPageCount } from '#base/context/groups';
import { useGroupBadgeImageUrl, useTranslation } from '#base/context/system';
import { findTemplateChild, TemplateBindings, TemplateItem, TemplateWindow, useTemplate, useTemplateFitHeight, useTemplateFrame } from '#base/theme';

export interface GroupsOverviewViewProps {
    overview: GroupsOverview;
    invitationCount: number;
    /** The invitations an answer is on its way for. */
    sentInvitationIds: readonly number[];
    isRejectingAll: boolean;
    onClose: () => void;
    onSettings: () => void;
    onCreate: () => void;
    onRejectAll: () => void;
    onCategory: (category: number) => void;
    onSearch: (text: string) => void;
    onSearchSubmit: () => void;
    onStepPage: (step: number) => void;
    onOpenGroup: (groupId: number) => void;
    onHomeRoom: (roomId: number) => void;
    onRespond: (invitationId: number, accept: boolean) => void;
}

const TEMPLATE = 'habbo-groups-com/groups_overview';

const CATEGORIES = [ 0, 1, 2, 3, 4, 5 ];

/** The window fits itself to the desktop down to this height; its categories then scroll. */
const MIN_HEIGHT = 360;
/** What the categories' box has round the create button, under the last category. */
const CREATE_BUTTON_MARGINS = 16;

/** A category's background and label colour; the create button lights the same. */
const SELECTED_COLOR = 0xff377f99;
const HOVER_COLOR = 0xffdce9ed;
const RESTING_COLOR = 0xfff6f6f0;
const SELECTED_LABEL_COLOR = 0xffffff;
const LABEL_COLOR = 0x45463e;

/** The create button's place among the hovered categories. */
const HOVER_CREATE = -1;

/** The search box's width, beside "reject all" and without it. */
const SEARCH_WIDTH_BESIDE_REJECT_ALL = 392;
const SEARCH_WIDTH = 498;

/** How much wider a row is without a scrollbar. */
const ROW_WIDTH_WITHOUT_SCROLLBAR = 10;

/** The role badge's colour. */
const INVITED_ROLE_COLOR = 0xffffedd3;
const OTHER_ROLE_COLOR = 0xffefefe8;
const ROLE_COLORS: Record<number, number> = {
    [GROUP_OVERVIEW_ROLE_OWNER]: 0xfffff2cc,
    [GROUP_OVERVIEW_ROLE_ADMIN]: 0xffe2ecf8,
    [GROUP_OVERVIEW_ROLE_MEMBER]: 0xffe3eddb,
};

/** Where the date or the inviter goes: an invitation's shares the line with its buttons. */
const INVITER_LINE = { x: 140, width: 198, fontSize: 11, color: 0x626457 };
const DATE_LINE = { x: 174, width: 160, fontSize: 12, color: 0x4d7545 };

export const GroupsOverviewView = ({
    overview,
    invitationCount,
    sentInvitationIds,
    isRejectingAll,
    onClose,
    onSettings,
    onCreate,
    onRejectAll,
    onCategory,
    onSearch,
    onSearchSubmit,
    onStepPage,
    onOpenGroup,
    onHomeRoom,
    onRespond,
}: GroupsOverviewViewProps) => {
    const t = useTranslation();
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const template = useTemplate(TEMPLATE);
    const frame = useTemplateFrame({ id: GROUPS_OVERVIEW_FRAME_ID, centered: true, keepFullHeightVisible: true, rememberPosition: false, onClose });
    const height = useTemplateFitHeight(template, MIN_HEIGHT);
    const [ hovered, setHovered ] = useState<number | undefined>(undefined);

    const { category, search, searchText, pageIndex, entries, totalEntries, loading, errorCode, listedCategory, filled } = overview;
    const pageCount = groupsOverviewPageCount(totalEntries);
    const isOnInvitations = category === GROUPS_OVERVIEW_INVITATIONS;
    const row = template && findTemplateChild(template.elements, 'group_row');

    const hoverHandlers = (part: number) => ({
        onPointerOver: () => setHovered(part),
        onPointerOut: () => setHovered(undefined),
    });

    const categoryBindings = (index: number): TemplateBindings => {
        const isSelected = index === category;

        return {
            [`navigation_${index}`]: { onPointerTap: () => onCategory(index), ...hoverHandlers(index) },
            [`navigation_${index}/selection`]: { color: isSelected ? SELECTED_COLOR : ((hovered === index) ? HOVER_COLOR : RESTING_COLOR) },
            [`navigation_${index}/label`]: { color: isSelected ? SELECTED_LABEL_COLOR : LABEL_COLOR, bold: isSelected },
        };
    };

    /** When a new group was made, or who an invitation is from. */
    const metadata = (entry: IGroupOverviewEntry): { text: string; tooltip: string } => {
        if (listedCategory === GROUPS_OVERVIEW_NEW) return { text: t('groups.created', '', { date: entry.creationDate }), tooltip: '' };

        if (!entry.invitationId) return { text: '', tooltip: '' };

        if (entry.inviterId === 0) return { text: '${groups.invitation.by_wired}', tooltip: '' };

        if (!entry.inviterName.length) return { text: '${groups.invitation.by_user_unavailable}', tooltip: '' };

        return { text: t('groups.invitation.by_user', '', { name: entry.inviterName }), tooltip: t('groups.invitation.by_user.tooltip', '', { name: entry.inviterName }) };
    };

    const rowBindings = (entry: IGroupOverviewEntry): TemplateBindings => {
        const isInvited = entry.invitationId !== 0;
        const hasRole = isInvited || (entry.role !== GROUP_OVERVIEW_ROLE_NONE);
        const { text, tooltip } = metadata(entry);

        return {
            group_name: { caption: entry.name },
            group_description: { caption: entry.description, setCaptionAfterBuild: true },
            member_count: { caption: t('groups.members', '', { count: String(entry.memberCount) }) },
            open_group: { tooltip: entry.name, onPointerTap: () => onOpenGroup(entry.groupId) },
            details: { onPointerTap: () => onOpenGroup(entry.groupId) },
            group_badge: { asset: entry.badgeCode ? groupBadgeUrl(entry.badgeCode) : undefined },
            role_badge: { visible: hasRole, color: isInvited ? INVITED_ROLE_COLOR : (ROLE_COLORS[entry.role] ?? OTHER_ROLE_COLOR) },
            role: { caption: hasRole ? (isInvited ? '${groups.role.invited}' : `\${groups.role.${entry.role}}`) : '' },
            home_room_link: { visible: (listedCategory !== GROUPS_OVERVIEW_INVITATIONS) && (entry.homeRoomId > 0), onPointerTap: () => onHomeRoom(entry.homeRoomId) },
            metadata_region: { visible: (listedCategory === GROUPS_OVERVIEW_NEW) || isInvited, tooltip },
            metadata: { caption: text, color: (isInvited ? INVITER_LINE : DATE_LINE).color },
            invitation_actions: { visible: isInvited, disableSection: isRejectingAll || sentInvitationIds.includes(entry.invitationId) },
            accept: { onPointerTap: () => onRespond(entry.invitationId, true) },
            reject: { onPointerTap: () => onRespond(entry.invitationId, false) },
        };
    };

    const rows: TemplateItem[] = row
        ? entries.map(entry => ({
                key: `${entry.groupId}:${entry.invitationId}`,
                from: row,
                bindings: rowBindings(entry),
                arrange: ({ find }) => {
                    const line = entry.invitationId ? INVITER_LINE : DATE_LINE;
                    const region = find('metadata_region');

                    region?.setX(line.x);
                    region?.setWidth(line.width);
                    find('metadata')?.setFontSize(line.fontSize);
                },
            }))
        : [];

    const hasSearchText = !!search && ((category === GROUPS_OVERVIEW_TRENDING) || (category === GROUPS_OVERVIEW_NEW));
    const status = loading
        ? '${groups.loading}'
        : errorCode
            ? `\${groups.result.${errorCode}}`
            : hasSearchText ? `\${groups.empty.search.${category}}` : '${groups.empty}';

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            height={height}
            arrange={({ find }) => {
                const navigation = find('navigation');
                const lastCategory = find(`navigation_${GROUPS_OVERVIEW_INVITATIONS}`);
                const create = find('create_group');

                if (navigation && lastCategory && create) navigation.setHeight(Math.max(find('navigation_scroll')?.height ?? 0, lastCategory.y + lastCategory.height + create.height + CREATE_BUTTON_MARGINS));

                find('search_border')?.setWidth(isOnInvitations ? SEARCH_WIDTH_BESIDE_REJECT_ALL : SEARCH_WIDTH);

                const list = find('groups_list');

                if (!list || !row) return;

                const width = row.width + (list.isScrollBarVisible ? 0 : ROW_WIDTH_WITHOUT_SCROLLBAR);

                for (const item of list.listItems) item.setWidth(width);
            }}
            bindings={{
                ...Object.assign({}, ...CATEGORIES.map(categoryBindings)),
                section_title: { caption: `\${groups.list.${category}}` },
                section_description: { caption: `\${groups.list.description.${category}}` },
                settings: { onPointerTap: onSettings },
                invitation_count_badge: { visible: invitationCount > 0 },
                invitation_count: { caption: String(invitationCount), setCaptionAfterBuild: true },
                create_group: { onPointerTap: onCreate, ...hoverHandlers(HOVER_CREATE) },
                create_group_background: { color: (hovered === HOVER_CREATE) ? HOVER_COLOR : RESTING_COLOR },
                reject_all: { visible: isOnInvitations, disableSection: (invitationCount === 0) || isRejectingAll, onPointerTap: onRejectAll },
                search_placeholder: { visible: searchText.length === 0 },
                search_input: { caption: searchText, onChange: onSearch, onEnter: onSearchSubmit },
                list_container: { disableSection: loading },
                groups_list: { items: rows, scrollResetKey: filled },
                status_text: { visible: loading || (errorCode !== 0) || (entries.length === 0), caption: status },
                previous_page: { disableSection: loading || (pageIndex === 0), onPointerTap: () => onStepPage(-1) },
                next_page: { disableSection: loading || ((pageIndex + 1) >= pageCount), onPointerTap: () => onStepPage(1) },
                page_text: { caption: t('groups.page', '', { page: String(pageIndex + 1), pages: String(pageCount), total: String(totalEntries) }) },
            }}
        />
    );
};
