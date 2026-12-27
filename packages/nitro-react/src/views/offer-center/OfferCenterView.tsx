/**
 * The offer centre's reward list (`OfferCenter` on `offer_center_xml`): built and centred each time
 * it opens, one row per delivered reward, newest first. A row's date is when it was built
 * (`rowDate`).
 *
 * The icon is a floor (`s`) or wall (`i`) item's, an effect's `fx_icon_<id>` (`e`), or `icon_hc` for
 * a club product (`h`). Other types draw nothing.
 */
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { OfferReward, useOfferCenterStore } from '#base/context/offer-center';
import { LayoutImage, TemplateItem, TemplateWindow, useTemplateFrame } from '#base/theme';

const rewardIconAsset = (reward: OfferReward): string | undefined => {
    switch (reward.contentType) {
        case 's':
            return GetRoomEngine().getFurnitureFloorIconUrl(reward.classId);
        case 'i':
            return GetRoomEngine().getFurnitureWallIconUrl(reward.classId, undefined);
        case 'e':
            return LayoutImage(`habbo-inventory-com/fx_icon_${reward.classId}.png`);
        case 'h':
            return LayoutImage('habbo-catalog-com/icon_hc.png');
    }

    return undefined;
};

export interface OfferCenterViewProps {
    onClose: () => void;
}

export const OfferCenterView = ({ onClose }: OfferCenterViewProps) => {
    const rewards = useOfferCenterStore(x => x.rewards);
    // The frame is a scaling target held to 377 wide.
    const frame = useTemplateFrame({ id: 'offer_center', centered: true, rememberPosition: false, resizeDirection: 'y', onClose });

    const rows: TemplateItem[] = rewards.map((reward, index) => {
        const icon = rewardIconAsset(reward);

        return {
            key: `${rewards.length - index}`,
            from: 'reward_list/@0',
            bindings: {
                reward_date: { caption: reward.rowDate },
                reward_name: { caption: reward.name },
                reward_icon: icon ? { asset: icon } : {},
            },
        };
    });

    return (
        <TemplateWindow
            id="habbo-catalog-com/offer_center_xml"
            frame={frame}
            bindings={{
                reward_list: { items: rows },
            }}
        />
    );
};
