/**
 * The avatar switcher window (`avatar_switcher_xml`): the account's avatars, one of which is logged
 * in as by pressing it, or the form that makes another (`avatar_creation`). What its buttons do is
 * `avatarSwitcherCommands`. A hotel that makes them over the whole client shows
 * `AvatarCreationView` instead of the form, over this window.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { cancelAvatarCreation, closeAvatarSwitcher, editAvatarName, pickAvatarLook, pickSwitcherAvatar, setAvatarPublicProfile, startAvatarCreation, submitAvatarCreation } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useIsWindowVisible, useTranslation } from '#base/context/system';
import { AVATAR_SWITCHER_FRAME_ID, useUserStore } from '#base/context/user';
import { TemplateBinding, TemplateItem, TemplateWindow, useAvatarImageTexture, useTemplate, useTemplateFrame } from '#base/theme';

import { arrangeAvatarSwitcher, AVATAR_TILE_OUTLINE, AvatarSwitcherTile, avatarSwitcherTiles, AvatarTileLook } from './avatarSwitcherTiles';

const TILE_COLORS: Record<AvatarTileLook, { fill: number; border: number; hover: number }> = {
    avatar: { fill: 0xffc7d0ca, border: 0xffa4b3ad, hover: 0xffd5e0d9 },
    selected: { fill: 0xffbcd8d2, border: 0xff4c7977, hover: 0xffcbe5de },
    create: { fill: 0xffd5e4de, border: 0xff91b2a9, hover: 0xffe0eee8 },
    empty: { fill: 0xffdbded4, border: 0xffcdd2c8, hover: 0xffdbded4 },
};

const SCROLLBAR: TemplateBinding = { visible: true, autoHideScrollBar: true, scrollBarColors: { track: 0xffdce7e1, bar: 0xffb7fff8 } };

const NAME_BOX_COLOR = 0xff9dafa7;
const NAME_BOX_ERROR_COLOR = 0xffab4846;
const STATUS_COLOR = 0x000000;
const STATUS_ERROR_COLOR = 0xab4846;

/** Southwest. */
const FIGURE_DIRECTION = 4;
/** Where `figure` starts inside the outline it is centred in. */
const FIGURE_ORIGIN = 1;

const centred = (outer: number, inner: number) => ((inner > outer) ? 0 : (Math.floor(outer / 2) - Math.floor(inner / 2))) - FIGURE_ORIGIN;

const AvatarTileFigure = ({ figure }: { figure: string }) => {
    const { texture, width, height } = useAvatarImageTexture(figure, AvatarGenderType.Male, { cropped: true, direction: FIGURE_DIRECTION });

    if (!texture) return null;

    return (
        <pixiSprite
            texture={texture}
            eventMode="none"
            layout={{ position: 'absolute', left: centred(AVATAR_TILE_OUTLINE.width, width), top: centred(AVATAR_TILE_OUTLINE.height, height), width, height }}
        />
    );
};

export const AvatarSwitcherView = () => (useIsWindowVisible('avatar_switcher') ? <AvatarSwitcherWindow /> : null);

const AvatarSwitcherWindow = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const { creation, avatars, creatableSlots, emptySlots, status, statusIsError, name, nameError, nameEditable, looks, look, publicProfile } = useUserStore(x => x.avatarSwitcher);
    const userName = useUserStore(x => x.name);
    const tileTemplate = useTemplate('habbo-toolbar-com/avatar_switcher_tile_xml');
    const frame = useTemplateFrame({ id: AVATAR_SWITCHER_FRAME_ID, centered: true, rememberPosition: false, onClose: closeAvatarSwitcher });
    const [ hovered, setHovered ] = useState<string | null>(null);
    const creating = creation === 'window';
    const tiles = avatarSwitcherTiles(avatars, creatableSlots, emptySlots, userName);

    /** A tile with nothing to press does not light up either. */
    const tileItem = (key: string, tileLook: AvatarTileLook, { figure, label, short, onPress }: { figure?: string; label?: string; short: boolean; onPress?: () => void }): TemplateItem[] => {
        if (!tileTemplate) return [];

        const colors = TILE_COLORS[tileLook];
        const border = (tileLook === 'selected') ? 2 : 1;

        return [ {
            key,
            from: tileTemplate,
            bindings: {
                '': onPress
                    ? {
                            onPointerTap: onPress,
                            onPointerOver: () => setHovered(key),
                            onPointerOut: () => setHovered(current => ((current === key) ? null : current)),
                        }
                    : { disabled: true },
                tile_outline: { color: colors.border },
                tile_background: { color: (onPress && (hovered === key)) ? colors.hover : colors.fill },
                plus: { visible: tileLook === 'create' },
                figure: { visible: !!figure, children: figure && <AvatarTileFigure figure={figure} /> },
                avatar_label: { visible: !!label, caption: label, textAlign: 'center', bold: tileLook === 'selected' },
            },
            arrange: ({ root, find }) => {
                if (short) root()?.setHeight(AVATAR_TILE_OUTLINE.height);

                find('tile_background')?.setRectangle(border, border, AVATAR_TILE_OUTLINE.width - (2 * border), AVATAR_TILE_OUTLINE.height - (2 * border));
            },
        } ];
    };

    const avatarTile = ({ look: tileLook, avatar, short }: AvatarSwitcherTile, index: number): TemplateItem[] => {
        if (avatar) return tileItem(`avatar-${avatar.id}`, tileLook, { figure: avatar.figure, label: avatar.name, short, onPress: () => pickSwitcherAvatar(send, avatar) });
        if (tileLook === 'create') return tileItem('create', tileLook, { label: t('login.select_avatar.create_avatar', 'Create avatar'), short, onPress: () => startAvatarCreation(send) });

        return tileItem(`empty-${index}`, tileLook, { short });
    };

    return (
        <TemplateWindow
            id="habbo-toolbar-com/avatar_switcher_xml"
            frame={frame}
            arrange={windows => arrangeAvatarSwitcher(windows, tiles)}
            bindings={{
                '': { caption: creating ? t('login.create_avatar.title', 'Create your Habbo avatar') : t('login.select_avatar.title', 'Select avatar') },
                avatar_selection: { visible: !creating },
                avatar_grid: { items: tiles.flatMap(avatarTile) },
                avatar_scrollbar: SCROLLBAR,
                avatar_creation: { visible: creating },
                look_label: { caption: t('login.create_avatar.choose_looks.title', 'Choose a starter look.') },
                look_grid: {
                    items: looks.flatMap((choice, index) => tileItem(`look-${index}`, (choice === look) ? 'selected' : 'avatar', { figure: choice.figure, short: true, onPress: () => pickAvatarLook(choice) })),
                },
                look_scrollbar: SCROLLBAR,
                name_label: { caption: t('login.create_avatar.choose_name.title', 'Name your Habbo.') },
                name_box: { strokeColor: nameError ? NAME_BOX_ERROR_COLOR : NAME_BOX_COLOR },
                avatar_name: { caption: name, disabled: !nameEditable, onChange: editAvatarName },
                name_error: { visible: !!nameError, caption: nameError },
                profile_visible: { selected: publicProfile, onPointerTap: () => setAvatarPublicProfile(!publicProfile) },
                privacy_label: { caption: t('login.create_avatar.public_profile', 'Make my profile public') },
                cancel_creation: { caption: t('generic.cancel', 'Cancel'), onPointerTap: cancelAvatarCreation },
                confirm_creation: {
                    caption: t('login.select_avatar.create_avatar', 'Create avatar'),
                    disabled: !name || !!nameError,
                    onPointerTap: () => submitAvatarCreation(send),
                },
                status: { visible: !!status, caption: status, color: statusIsError ? STATUS_ERROR_COLOR : STATUS_COLOR },
            }}
        />
    );
};
