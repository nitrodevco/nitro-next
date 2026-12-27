import { GlobalRect } from '#base/theme';
import { HabbiconPickerLook, HabbiconPickerView } from '#base/views/habbicons/HabbiconPickerView';

/**
 * The chat bar's habbicon menu (`HabbiconSelector`); `HabbiconPickerView` is shared with the
 * messenger. Flash hides the menu on a press on the room; this one, like the chat style menu, closes
 * on a press anywhere outside it.
 */
const LOOK: HabbiconPickerLook = {
    template: 'habbo-room-ui-com/habbiconselector_menu_xml',
    width: 245,
    minHeight: 91,
    maxHeight: 292,
    topBarHeight: 42,
    bottomPadding: 6,
    columns: 5,
    slotSize: 42,
    slotSpacing: 2,
    filledColor: 0x1f1f1f,
    emptyColor: 0x343434,
    hoverColor: 0x2a2a2a,
    filledBlend: 1,
    emptyBlend: 1,
    seededPlaceholder: true,
};

/** The menu stays right of this, with its bottom 55 above the button's. */
const SCREEN_LEFT_BORDER = 92;
const CHAT_BAR_POPUP_OFFSET = 55;

export interface HabbiconSelectorViewProps {
    /** `chat_extra_button` on screen, which the menu is aligned to. */
    anchor: GlobalRect;
    /** A habbicon picked; the shift key keeps the menu up. */
    onPick: (habbiconId: number, keepOpen: boolean) => void;
    onOpenHub: () => void;
    onClose: () => void;
}

export const HabbiconSelectorView = ({ anchor, onPick, onOpenHub, onClose }: HabbiconSelectorViewProps) => (
    <HabbiconPickerView
        look={LOOK}
        x={Math.max(SCREEN_LEFT_BORDER, Math.round(anchor.x))}
        bottom={Math.round(anchor.y + anchor.height) - CHAT_BAR_POPUP_OFFSET}
        onPick={onPick}
        onOpenHub={onOpenHub}
        onClose={onClose}
    />
);
