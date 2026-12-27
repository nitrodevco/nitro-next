/**
 * The all sets tab's page for the selected set, `habbicon_view.xml`'s `set_page_container`
 * (`HabbiconSetPageView`, `HabbiconRewardPanelView`). With no set the page is hidden.
 *
 * The set grid is filled up to 20 tiles with empty ones. The reward can be bought only while the set
 * can be and the reward is neither owned nor claimable, and the price is written only then.
 * `rewardTile` is `null` in Flash, so the reward's frame never opens the item popup.
 */
import { FederatedPointerEvent, Texture } from 'pixi.js';

import { claimHabbicon, openHabbiconSetPurchaseConfirmation } from '#base/commands';
import { getHabbiconSetProgressRatio, HabbiconEntryModel, HabbiconSetModel } from '#base/context/habbicons';
import { useTranslation } from '#base/context/system';
import { Region, TemplateBindings, TemplateItem, TemplateWindows, ThemeImage } from '#base/theme';
import { getCurrencyIconStyle } from '#base/utils';

import { HABBICON_REWARD_PRICE, habbiconPriceBindings } from './habbiconPrice';
import { HabbiconProgressBarView } from './HabbiconProgressBarView';
import { arrangeHabbiconRewardPrices, hideHabbiconProgressBar } from './habbiconTemplate';
import { habbiconEmptyTileItem, habbiconTileItem } from './habbiconTileItems';

const VISIBLE_SLOT_COUNT = 20;

/** The grey square shown while the reward has no preview. */
const MISSING_PREVIEW_COLOR = '#8f8f8f';

const isRewardOwned = (reward: HabbiconEntryModel | undefined): boolean => !!reward && (reward.owned || reward.favorite);

const isRewardClaimable = (reward: HabbiconEntryModel | undefined): boolean => !!reward && reward.claimable && !isRewardOwned(reward);

const isRewardBuyable = (set: HabbiconSetModel | undefined, reward: HabbiconEntryModel | undefined): boolean => !!set && set.canBuy && !!reward && !reward.owned && !reward.favorite && !reward.claimable;

export interface HabbiconSetPageBindingsOptions {
    set: HabbiconSetModel | undefined;
    t: ReturnType<typeof useTranslation>;
    send: Parameters<typeof claimHabbicon>[0];
    config: Record<string, unknown>;
    previews: Readonly<Record<number, Texture>>;
    lockedPreviews: Readonly<Record<number, Texture>>;
    animate: boolean;
    /** Changes with every `refresh`: the grid is filled anew and scrolled back, the bar snaps. */
    resetKey: string;
    activeTileId: string | undefined;
    hoveredTileId: string | undefined;
    onTileClick: (entry: HabbiconEntryModel, event: FederatedPointerEvent) => void;
    onTileHover: (entry: HabbiconEntryModel, hovered: boolean) => void;
}

const rewardPanelBindings = (set: HabbiconSetModel, { t, send, config, previews }: HabbiconSetPageBindingsOptions): TemplateBindings => {
    const reward = set.rewardHabbicon;

    if (!reward) return { reward_panel: { visible: false }, reward_buy_container: { visible: false } };

    const preview = previews[reward.habbiconId];
    const owned = isRewardOwned(reward);
    const claimable = isRewardClaimable(reward);
    const buyable = isRewardBuyable(set, reward);

    let description = t('habbicon_book.reward.locked', 'Complete this set to unlock the reward.');

    if (claimable) description = t('habbicon_book.reward.claimable', 'Reward ready to claim.');
    else if (owned) description = t('habbicon_book.reward.claimed', 'Reward claimed.');

    return {
        reward_panel: { visible: true },
        reward_title: { caption: '${habbicon_book.reward.title}' },
        reward_habbicon: {
            children: preview
                ? (
                        <ThemeImage
                            texture={preview}
                            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                            layout={{ position: 'absolute', left: 0, top: 0, width: 40, height: 40 }}
                        />
                    )
                : (
                        <Region
                            backgroundColor={MISSING_PREVIEW_COLOR}
                            layout={{ position: 'absolute', left: 0, top: 0, width: 40, height: 40 }}
                        />
                    ),
        },
        reward_description: { caption: description },
        reward_action_button: {
            caption: owned ? '${habbicon_reward.claimed}' : '${habbicon_reward.claim}',
            disableSection: !claimable,
            onPointerTap: () => {
                if (isRewardClaimable(reward)) claimHabbicon(send, reward.habbiconId);
            },
        },
        reward_buy_container: { visible: buyable },
        ...(buyable && habbiconPriceBindings(HABBICON_REWARD_PRICE, set.priceCredits, set.priceActivityPoints, getCurrencyIconStyle(set.activityPointType, config, false))),
        reward_buy_button: {
            onPointerTap: () => {
                if (isRewardBuyable(set, reward)) openHabbiconSetPurchaseConfirmation(set);
            },
        },
    };
};

/** Lays out the price while the reward can be bought. */
export const arrangeHabbiconRewardPrice = (windows: TemplateWindows, set: HabbiconSetModel | undefined, config: Record<string, unknown>) => {
    if (!set || !isRewardBuyable(set, set.rewardHabbicon)) return;

    arrangeHabbiconRewardPrices(windows, getCurrencyIconStyle(set.activityPointType, config, false));
};

export const habbiconSetPageBindings = (options: HabbiconSetPageBindingsOptions): TemplateBindings => {
    const { set, t, previews, lockedPreviews, animate, resetKey, activeTileId, hoveredTileId, onTileClick, onTileHover } = options;

    if (!set) return { set_page_container: { visible: false } };

    const tiles: TemplateItem[] = set.habbicons.map(entry => habbiconTileItem({
        from: 'tile_template',
        entry,
        texture: (entry.owned || entry.claimable) ? previews[entry.habbiconId] : lockedPreviews[entry.habbiconId],
        active: entry.id === activeTileId,
        hovered: entry.id === hoveredTileId,
        onClick: onTileClick,
        onHover: onTileHover,
    }));

    for (let slot = 0; slot < Math.max(0, VISIBLE_SLOT_COUNT - set.habbicons.length); slot++) tiles.push(habbiconEmptyTileItem(slot));

    return {
        set_page_container: { visible: true },
        set_title: { caption: set.title },
        set_description: { caption: set.description },
        set_progress_bar: {
            children: (
                <HabbiconProgressBarView
                    part="set_progress_bar"
                    ratio={getHabbiconSetProgressRatio(set)}
                    animate={animate}
                    resetKey={resetKey}
                />
            ),
        },
        ...hideHabbiconProgressBar('set_progress_bar'),
        set_progress_text: { caption: t('habbicon_book.set_progress.count', '', { collected: String(set.completed), total: String(set.total) }) },
        set_grid: { items: tiles, scrollResetKey: resetKey },
        ...rewardPanelBindings(set, options),
    };
};
