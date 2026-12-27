import { CatalogTypeEnum } from '@nitrodevco/nitro-api';

import { openClubCenter, openCostumes, showVipBenefits } from '#base/commands';
import { getCatalogStore } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { CustomUserNotificationType } from '#base/context/room';
import { useConfigData, useTranslation } from '#base/context/system';
import { TemplateBindings, TemplateWindow, useTemplateFrame } from '#base/theme';
import { configReader } from '#base/utils';

/**
 * The popup for a missing requirement, one of three layouts by `type`
 * (`CustomUserNotificationWidget`): VIP hopper or gate, costume hopper, or a talent show vote with
 * no stage or audience. `buy_costumes` opens the avatar editor's effects tab when the user owns a
 * costume (an effect of sub type 1), else the `costumes` catalogue page.
 */
const LIBRARY = 'habbo-room-ui-com';

const TEMPLATES: Record<CustomUserNotificationType, string> = {
    viphopper: `${LIBRARY}/viprequired_xml`,
    vipgate: `${LIBRARY}/viprequired_xml`,
    costumehopper: `${LIBRARY}/costumehopper_costumerequired_xml`,
    respectfailedstage: `${LIBRARY}/respect_giving_failed_notification_xml`,
    respectfailedaudience: `${LIBRARY}/respect_giving_failed_notification_xml`,
};

/** The VIP texts are picked by this prefix. */
const VIP_TEXT_PREFIX: Partial<Record<CustomUserNotificationType, string>> = { viphopper: 'viphopper', vipgate: 'gate' };

/** The talent show texts and picture are picked by this suffix. */
const RESPECT_SUFFIX: Partial<Record<CustomUserNotificationType, string>> = { respectfailedstage: 'stage', respectfailedaudience: 'audience' };

export interface CustomUserNotificationViewProps {
    type: CustomUserNotificationType;
    onClose: () => void;
}

export const CustomUserNotificationView = ({ type, onClose }: CustomUserNotificationViewProps) => {
    const { send } = useWebSocketContext();
    const config = useConfigData();
    const t = useTranslation();
    const frame = useTemplateFrame({ id: `custom_user_notification_${type}`, centered: true, rememberPosition: false, onClose });
    const vipPrefix = VIP_TEXT_PREFIX[type];
    const respectSuffix = RESPECT_SUFFIX[type];

    const buyCostumes = () => {
        openCostumes();
        onClose();
    };

    const respectText = () => {
        const text = t(`respect.giving.failed.no.${respectSuffix}`);
        const minimum = configReader(config).configString('respect.talent.show.min.audience');

        return minimum ? text.replace('%users%', minimum) : text;
    };

    const bindings: TemplateBindings = {
        close: { onPointerTap: onClose },
        ...(vipPrefix && {
            title: { caption: `\${${vipPrefix}.viprequired.title}` },
            bodytext: { caption: `\${${vipPrefix}.viprequired.bodytext}` },
            buy_vip: {
                onPointerTap: () => {
                    openClubCenter(send);
                    onClose();
                },
            },
            vip_benefits: { onPointerTap: () => showVipBenefits(getCatalogStore(CatalogTypeEnum.Normal)) },
        }),
        ...(type === 'costumehopper' && { buy_costumes: { onPointerTap: buyCostumes } }),
        ...(respectSuffix && {
            body_txt: { caption: respectText() },
            respectFailedNotificationBitmap: { asset: `\${image.library.url}notifications/habbo_talent_show_${respectSuffix}.png` },
        }),
    };

    return (
        <TemplateWindow
            id={TEMPLATES[type]}
            frame={frame}
            bindings={bindings}
        />
    );
};
