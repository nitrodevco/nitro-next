/**
 * The icons a number display can carry and the option trees of the two pickers with sub menus, as
 * build 116's `VariableFxVisualizationSettingsPreset` makes them: an entry whose icon belongs to a
 * campaign (`ranch.corn`) goes into that campaign's sub menu, at the place of its first one. The icon
 * picker groups the icons themselves, the style picker each style by the icon it is drawn with.
 *
 * Labels are captions (`${key}`). The AS3 build lists everything flat, the ranch icons only for staff
 * or with `wired.variablefx.campaign.icons.enabled`; build 116 has no such gate.
 */
import { HierarchicalBranch, HierarchicalLeaf, HierarchicalOption } from '#base/utils/hierarchicalDropdown';

import type { VariableFxStyleDefinition } from './VariableFxStyleDefinition';

const ICON_LOCALIZATION_PREFIX = 'wiredfurni.params.variablefx.icon.';

const STANDARD_ICON_IDS = [ '', 'battery', 'burning', 'cash', 'cooldown', 'droplet', 'energy', 'eye', 'fish', 'food', 'freezing', 'gems', 'gold', 'health', 'honor', 'magic', 'mana', 'poison', 'repairing', 'reputation', 'shield', 'stamina', 'star_power', 'stealth', 'timeleft', 'upgrading', 'wooden_logs' ];
const RANCH_ICON_IDS = [ 'ranch.aubergine', 'ranch.carrot', 'ranch.corn', 'ranch.egg', 'ranch.grape', 'ranch.potato', 'ranch.pumpkin', 'ranch.sapling', 'ranch.tomato', 'ranch.wheat' ];
const XMAS26_ICON_IDS = [ 'xmas26.bauble_red', 'xmas26.bauble_blue', 'xmas26.bauble_green', 'xmas26.bauble_gold', 'xmas26.bell', 'xmas26.candycane', 'xmas26.coal', 'xmas26.cookie', 'xmas26.gingerbreadman', 'xmas26.ice_cube', 'xmas26.key', 'xmas26.list', 'xmas26.present_green', 'xmas26.present_red', 'xmas26.present_blue', 'xmas26.present_purple', 'xmas26.present_pink', 'xmas26.present_orange', 'xmas26.present_gold', 'xmas26.santahat', 'xmas26.snowball', 'xmas26.stocking', 'xmas26.ticket_red', 'xmas26.ticket_blue', 'xmas26.ticket_orange', 'xmas26.ticket_green', 'xmas26.tree' ];

/** Flash's one `STANDARD_ICON_IDS` list, `''` being no icon. */
export const VARIABLE_FX_ICON_IDS: readonly string[] = [ ...STANDARD_ICON_IDS, ...RANCH_ICON_IDS, ...XMAS26_ICON_IDS ];

const iconCaption = (id: string): string => '${' + ICON_LOCALIZATION_PREFIX + id + '}';

/** `iconDisplayString` over a whole list. */
const groupByCampaign = (entries: readonly { icon: string; option: HierarchicalLeaf }[]): HierarchicalOption[] => {
    const options: HierarchicalOption[] = [];
    const campaigns = new Map<string, HierarchicalLeaf[]>();

    for (const { icon, option } of entries) {
        const dot = icon.indexOf('.');

        if (dot < 0) {
            options.push(option);

            continue;
        }

        const campaign = icon.substring(0, dot);
        const listed = campaigns.get(campaign);

        if (listed) {
            listed.push(option);

            continue;
        }

        const children = [ option ];

        campaigns.set(campaign, children);
        options.push({ label: iconCaption(campaign), children } satisfies HierarchicalBranch);
    }

    return options;
};

/** `unk_180d76`: the icon picker's options, each valued its icon id. */
export const variableFxIconOptions = (): HierarchicalOption[] =>
    groupByCampaign(VARIABLE_FX_ICON_IDS.map(icon => ({ icon, option: { label: iconCaption(icon || 'none'), value: icon } })));

/** `unk_c315e1`: a category's style picker's options, each valued its style id. */
export const variableFxStyleOptions = (styles: readonly VariableFxStyleDefinition[]): HierarchicalOption[] =>
    groupByCampaign(styles.map(style => ({ icon: style.extra.get('icon') ?? '', option: { label: '${' + style.localizationKey + '}', value: String(style.id) } })));
