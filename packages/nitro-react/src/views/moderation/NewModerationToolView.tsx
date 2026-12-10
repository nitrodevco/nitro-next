import { banWithNewModerationTool, closeNewModerationTool, donateNewModerationToolCoins, donateNewModerationToolFurni, sendNewModerationToolHotelAlert, sendNewModerationToolWarning, setNewModerationToolTab, stepNewModerationToolCoins, stepNewModerationToolFurni } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { NEW_MOD_TOOL_BAN, NEW_MOD_TOOL_GIVE_COINS, NEW_MOD_TOOL_GIVE_FURNI, NEW_MOD_TOOL_HOTEL_ALERT, NEW_MOD_TOOL_MAIN_VIEW, NEW_MOD_TOOL_SEND_WARNING, useNewModerationToolActions, useNewModerationToolStore } from '#base/context/moderation';
import { TemplateWindow, useTemplateFrame } from '#base/theme';

/** `duration_selector`'s caption in the layout, shown until an entry is picked. */
const DURATION_CAPTION = '1 Month';

/**
 * Flash's `NewModerationTool` window (`new_moderation_tool_xml`): the main view's five buttons,
 * each opening its tab in `subview_wrapper` with a return button back. The main view and each tab
 * have a `send_warning_btn`, so those two are bound by their parent. What the buttons do is
 * `newModerationToolCommands`; the store keeps what the tabs hold while the window is closed.
 */
export const NewModerationToolView = () => {
    const { send } = useWebSocketContext();
    const { updateNewModerationTool } = useNewModerationToolActions();
    // Where `buildFromXML` puts it: the layout's own place.
    const frame = useTemplateFrame({ id: 'new_moderation_tool', defaultPosition: { x: 42, y: 42 }, onClose: () => closeNewModerationTool(send) });
    const activeTab = useNewModerationToolStore(x => x.activeTab);
    const banUserName = useNewModerationToolStore(x => x.banUserName);
    const banSelected = useNewModerationToolStore(x => x.banSelected);
    const banDuration = useNewModerationToolStore(x => x.banDuration);
    const hotelAlertText = useNewModerationToolStore(x => x.hotelAlertText);
    const warningUserName = useNewModerationToolStore(x => x.warningUserName);
    const warningText = useNewModerationToolStore(x => x.warningText);
    const coinsUserName = useNewModerationToolStore(x => x.coinsUserName);
    const coinsAmount = useNewModerationToolStore(x => x.coinsAmount);
    const donatingCoins = useNewModerationToolStore(x => x.donatingCoins);
    const furniUserName = useNewModerationToolStore(x => x.furniUserName);
    const furniProductName = useNewModerationToolStore(x => x.furniProductName);
    const furniAmount = useNewModerationToolStore(x => x.furniAmount);

    return (
        <TemplateWindow
            id="habbo-moderation-com/new_moderation_tool_xml"
            frame={frame}
            bindings={{
                main_view: { visible: activeTab === NEW_MOD_TOOL_MAIN_VIEW },
                ban_user_btn: { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_BAN) },
                hotel_alert_btn: { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_HOTEL_ALERT) },
                'main_view/send_warning_btn': { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_SEND_WARNING) },
                give_coins_btn: { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_GIVE_COINS) },
                give_furni_btn: { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_GIVE_FURNI) },
                subview_wrapper: { visible: activeTab !== NEW_MOD_TOOL_MAIN_VIEW },
                return_btn: { onPointerTap: () => setNewModerationToolTab(NEW_MOD_TOOL_MAIN_VIEW) },
                // `UserBanManagementTool`.
                ban_view: { visible: activeTab === NEW_MOD_TOOL_BAN },
                ban_username_input: { caption: banUserName, onChange: value => updateNewModerationTool({ banUserName: value }) },
                ban_radio: { selected: banSelected, onPointerTap: () => updateNewModerationTool({ banSelected: true }) },
                unban_radio: { selected: !banSelected, onPointerTap: () => updateNewModerationTool({ banSelected: false }) },
                duration_selector: { selection: banDuration, ...((banDuration === -1) ? { caption: DURATION_CAPTION } : {}), onSelect: index => updateNewModerationTool({ banDuration: index }) },
                ban_btn: { onPointerTap: () => banWithNewModerationTool(send) },
                // `HotelAlertTool`.
                hotel_alert_view: { visible: activeTab === NEW_MOD_TOOL_HOTEL_ALERT },
                hotel_alert_input: { caption: hotelAlertText, onChange: value => updateNewModerationTool({ hotelAlertText: value }) },
                send_hotel_alert_btn: { onPointerTap: () => sendNewModerationToolHotelAlert(send) },
                // `SendWarning`.
                send_warning_view: { visible: activeTab === NEW_MOD_TOOL_SEND_WARNING },
                warning_username_input: { caption: warningUserName, onChange: value => updateNewModerationTool({ warningUserName: value }) },
                warning_input: { caption: warningText, onChange: value => updateNewModerationTool({ warningText: value }) },
                'send_warning_view/send_warning_btn': { onPointerTap: () => sendNewModerationToolWarning(send) },
                // `GiveCredits`.
                give_coins_view: { visible: activeTab === NEW_MOD_TOOL_GIVE_COINS },
                give_coins_username_input: { caption: coinsUserName },
                amount_coins_input: { caption: coinsAmount, onChange: value => updateNewModerationTool({ coinsAmount: value }) },
                plus_btn_coins: { onPointerTap: () => stepNewModerationToolCoins(1) },
                minus_btn_coins: { onPointerTap: () => stepNewModerationToolCoins(-1) },
                add_coins_btn: { disabled: donatingCoins, onPointerTap: () => donateNewModerationToolCoins(send) },
                // `GiveFurniture`.
                give_furni_view: { visible: activeTab === NEW_MOD_TOOL_GIVE_FURNI },
                give_furni_username_input: { caption: furniUserName, onChange: value => updateNewModerationTool({ furniUserName: value }) },
                product_name_input: { caption: furniProductName, onChange: value => updateNewModerationTool({ furniProductName: value }) },
                amount_furni_input: { caption: furniAmount },
                plus_btn_furni: { onPointerTap: () => stepNewModerationToolFurni(1) },
                minus_btn_furni: { onPointerTap: () => stepNewModerationToolFurni(-1) },
                add_furni_btn: { onPointerTap: () => donateNewModerationToolFurni(send) },
            }}
        />
    );
};
