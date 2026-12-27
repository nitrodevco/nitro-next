import { TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

/**
 * The room event card (`RoomEventInfoCtrl`, `iro_event_info_xml`), docked in the toolbar's extension
 * column: the running event, expanded or folded to its title bar, or the button to make one.
 */
const TEMPLATE = 'habbo-navigator-com/iro_event_info_xml';

/** The expanded card's and the title bar's heights. */
const EXPANDED_HEIGHT = 135;
const CONTRACTED_HEIGHT = 25;

export interface NavigatorRoomEventInfoViewProps {
    /** Set while an event runs. */
    eventName: string | undefined;
    eventDescription: string;
    expanded: boolean;
    isOwner: boolean;
    /** The owner, an event moderator or a room controller (level 1). */
    canModify: boolean;
    /** Whoever may modify one, or an admin of the room's group. */
    canCreate: boolean;
    canExtend: boolean;
    onBackgroundClick: () => void;
    onModify: () => void;
    onExtend: () => void;
}

export const NavigatorRoomEventInfoView = ({ eventName, eventDescription, expanded, isOwner, canModify, canCreate, canExtend, onBackgroundClick, onModify, onExtend }: NavigatorRoomEventInfoViewProps) => {
    const hasEvent = eventName !== undefined;
    const open = expanded && hasEvent;
    const canEdit = open && canModify;

    const bindings: TemplateBindings = {
        event_bg_owner: { visible: open && isOwner },
        event_bg_visitor: { visible: open && !isOwner },
        event_bg_contracted: { visible: !open },
        bg_region: { onPointerTap: onBackgroundClick },
        modify_link_region: { visible: canEdit, onPointerTap: onModify },
        extend_event_region: { visible: canEdit && canExtend, onPointerTap: onExtend },
        get_event: { visible: !hasEvent && canCreate },
        create_link: { visible: false },
        in_progress_txt: { visible: open && !canModify },
        desc_txt: { visible: open, caption: eventDescription },
        header_txt: { visible: hasEvent, caption: eventName ?? '' },
    };

    const arrange = ({ root }: TemplateWindows) => root()?.setHeight(open ? EXPANDED_HEIGHT : CONTRACTED_HEIGHT);

    return (
        <TemplateWindow
            id={TEMPLATE}
            bindings={bindings}
            arrange={arrange}
        />
    );
};
