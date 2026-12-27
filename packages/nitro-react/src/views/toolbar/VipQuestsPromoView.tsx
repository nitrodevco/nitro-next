import { startCitizenshipVipQuests, toggleCitizenshipVipQuestsPromo } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useQuestsStore } from '#base/context/quests';
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

/** The window's height while folded. */
const FOLDED_HEIGHT = 33;

/**
 * The "Welcome!" box of the citizenship VIP quest campaign (`CitizenshipVipQuestsPromoExtension`).
 * It exists while `citizenship.vip.quest.promotion.enabled` and docks when the server sends
 * `CitizenshipVipOfferPromoEnabled`, in place of `club_promo`. `quests_button` starts the campaign
 * `citizenship.vip.tutorial.quest.campaign.name` names and undocks the box.
 */
export const VipQuestsPromoView = () => {
    const attached = useQuestsStore(x => x.vipQuestsPromoAttached);

    if (!attached) return null;

    return <VipQuestsPromoContent />;
};

const VipQuestsPromoContent = () => {
    const { send } = useWebSocketContext();
    const expanded = useQuestsStore(x => x.vipQuestsPromoExpanded);

    const arrange = ({ root }: TemplateWindows) => {
        if (!expanded) root()?.setHeight(FOLDED_HEIGHT);
    };

    return (
        <Box layout={{ marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-toolbar-com/vip_quests_promo_xml"
                arrange={arrange}
                bindings={{
                    minimize_region: { onPointerTap: toggleCitizenshipVipQuestsPromo },
                    maximize_region: { onPointerTap: toggleCitizenshipVipQuestsPromo },
                    content_itemlist: { visible: expanded },
                    promo_img: { visible: expanded },
                    quests_button: { onPointerTap: () => startCitizenshipVipQuests(send) },
                }}
            />
        </Box>
    );
};
