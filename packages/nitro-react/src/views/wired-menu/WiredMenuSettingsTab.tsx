/**
 * The wired menu's settings tab (`WiredMenuSettingsTab`): who may modify and read the room's wired,
 * the timezone, reload and roll back, and the account's wired preferences.
 *
 * The permission and timezone sections are disabled for anyone but the owner or staff. Reload needs
 * write permission, roll back the owner or staff.
 *
 * A box implied by another is ticked and disabled: group rights (2) includes group admins (3), read
 * for everyone (0) includes every level, and a level that may modify may read. The saved masks only
 * hold what was ticked by hand.
 *
 * The layout's section title is `${wiredmenu.settings.room_settings)`, a parenthesis for a brace, so
 * Flash shows it as it stands, and so does this.
 */
import { changeWiredMenuPreferences, reloadWiredRoom, rollbackWiredRoom, setWiredPermission, setWiredTimezone } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue, useTranslation } from '#base/context/system';
import { useWiredHasWritePermission, useWiredIsRoomOwnerOrStaff, useWiredStore, WIRED_MODIFY_PERMISSION_LEVELS, WIRED_READ_PERMISSION_LEVELS } from '#base/context/wired';
import { TemplateBindings, TemplateWindow } from '#base/theme';
import { isWiredHolidays, WIRED_STYLE_OPTIONS } from '#base/wired';

/** The options' texts, in the order of `WIRED_STYLE_OPTIONS`, with what shows until a hotel has them. */
const STYLE_LABELS = [
    { key: 'light', fallback: 'Light' },
    { key: 'dark', fallback: 'Dark' },
    { key: 'midnight', fallback: 'Midnight' },
    { key: 'twilight', fallback: 'Twilight' },
    { key: 'forest', fallback: 'Forest' },
    { key: 'rose', fallback: 'Rose' },
    { key: 'frost', fallback: 'Frost' },
    { key: 'crimson', fallback: 'Crimson' },
];

interface PermissionBox {
    selected: boolean;
    implied: boolean;
}

const permissionBoxes = (modifyMask: number, readMask: number) => {
    const modify: Record<number, PermissionBox> = {};
    const read: Record<number, PermissionBox> = {};

    for (const level of WIRED_MODIFY_PERMISSION_LEVELS) modify[level] = { selected: (modifyMask & (1 << level)) !== 0, implied: false };
    for (const level of WIRED_READ_PERMISSION_LEVELS) read[level] = { selected: (readMask & (1 << level)) !== 0, implied: false };

    if (modify[2].selected) modify[3] = { selected: true, implied: true };
    if (read[2].selected) read[3] = { selected: true, implied: true };

    if (read[0].selected) {
        for (const level of WIRED_READ_PERMISSION_LEVELS) if (level !== 0) read[level] = { selected: true, implied: true };
    }

    for (const level of WIRED_MODIFY_PERMISSION_LEVELS) if (modify[level].selected) read[level] = { selected: true, implied: true };

    return { modify, read };
};

export const WiredMenuSettingsTab = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const modifyMask = useWiredStore(x => x.settingsModifyMask);
    const readMask = useWiredStore(x => x.settingsReadMask);
    const timezone = useWiredStore(x => x.settingsTimezone);
    const wiredMenuButton = useWiredStore(x => x.wiredMenuButton);
    const wiredInspectButton = useWiredStore(x => x.wiredInspectButton);
    const playTestMode = useWiredStore(x => x.playTestMode);
    const showAllNotifications = useWiredStore(x => x.showAllNotifications);
    const wiredUiStyle = useWiredStore(x => x.wiredUiStyle);
    const isRoomOwnerOrStaff = useWiredIsRoomOwnerOrStaff();
    const hasWritePermission = useWiredHasWritePermission();
    const timezonesConfig = useConfigValue<string>('wired.timezones');

    const { modify, read } = permissionBoxes(Math.max(0, modifyMask), Math.max(0, readMask));

    // The room's timezone first, then the hotel's list without it.
    const configured = (!timezonesConfig || !timezonesConfig.length) ? [ 'UTC' ] : timezonesConfig.split(',');
    const timezones = [ ...((timezone !== null) && (timezone !== '') ? [ timezone ] : []), ...configured.filter(zone => zone !== timezone) ];

    const styleLabel = (key: string, fallback: string) => t(`wiredmenu.settings.preferences.wired_style.${key}`, fallback);
    const defaultStyleLabel = isWiredHolidays() ? styleLabel('holidays', 'Holidays') : styleLabel('midnight', 'Midnight');
    const styleItems = [
        t('wiredmenu.settings.preferences.wired_style.default', `Default (${defaultStyleLabel})`, { name: defaultStyleLabel }),
        ...STYLE_LABELS.map(({ key, fallback }) => styleLabel(key, fallback)),
    ];

    const permissionBox = (mask: 'modify' | 'read', level: number, box: PermissionBox): TemplateBindings => ({
        [`${mask}_${level}_checkbox`]: {
            selected: box.selected,
            disableSection: box.implied,
            onPointerTap: () => setWiredPermission(send, mask, level, !box.selected),
        },
    });

    const preferenceBox = (name: string, selected: boolean, change: (selected: boolean) => void): TemplateBindings => ({
        [name]: { selected, onPointerTap: () => change(!selected) },
    });

    return (
        <TemplateWindow
            id="habbo-user-defined-room-events-com/wired_menu_view_xml"
            part="settings_container"
            bindings={{
                '': { visible: true },
                modify_settings_container: { disableSection: !isRoomOwnerOrStaff },
                read_settings_container: { disableSection: !isRoomOwnerOrStaff },
                timezone_container: { disableSection: !isRoomOwnerOrStaff },
                ...Object.assign({}, ...WIRED_MODIFY_PERMISSION_LEVELS.map(level => permissionBox('modify', level, modify[level]))) as TemplateBindings,
                ...Object.assign({}, ...WIRED_READ_PERMISSION_LEVELS.map(level => permissionBox('read', level, read[level]))) as TemplateBindings,
                timezone_picker: {
                    options: timezones,
                    selection: 0,
                    disableSection: timezones.length < 2,
                    onSelect: index => setWiredTimezone(send, timezones[index] ?? ''),
                },
                reload_room_btn: { disableSection: !hasWritePermission, onPointerTap: () => reloadWiredRoom(send) },
                roll_back_btn: { disableSection: !isRoomOwnerOrStaff, onPointerTap: () => rollbackWiredRoom(send) },
                ...preferenceBox('preference_toolbar_checkbox', wiredMenuButton, selected => changeWiredMenuPreferences(send, { wiredMenuButton: selected })),
                ...preferenceBox('preference_inspect_button_checkbox', wiredInspectButton, selected => changeWiredMenuPreferences(send, { wiredInspectButton: selected })),
                ...preferenceBox('preference_playtest_checkbox', playTestMode, selected => changeWiredMenuPreferences(send, { playTestMode: selected })),
                ...preferenceBox('preference_all_notifications_checkbox', showAllNotifications, selected => changeWiredMenuPreferences(send, { showAllNotifications: selected })),
                wired_style_picker: {
                    options: styleItems,
                    selection: WIRED_STYLE_OPTIONS.findIndex(option => option === wiredUiStyle) + 1,
                    onSelect: index => changeWiredMenuPreferences(send, { wiredUiStyle: WIRED_STYLE_OPTIONS[index - 1] ?? '' }),
                },
            }}
        />
    );
};
