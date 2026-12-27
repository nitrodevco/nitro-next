import { TemplateBinding, TemplateWindow } from '#base/theme';

/** Which of the area's switches is being flipped. */
export type AreaHideOption = 'invisible' | 'wallItems' | 'inverted';

export interface FurnitureAreaHideViewProps {
    invisible: boolean;
    wallItems: boolean;
    inverted: boolean;
    /** While the area is hiding, its settings are fixed; only the off switch still does anything. */
    isOn: boolean;
    onToggleOption: (option: AreaHideOption, value: boolean) => void;
    onSelect: () => void;
    onClear: () => void;
    onToggle: () => void;
    onClose: () => void;
}

/** The texts faded with the checkboxes while the area is on. */
const TEXT_NAMES = [ 'hidearea_info', 'areaselection_title', 'areaselection_info', 'options_title', 'invisibility_txt', 'invisibility_info', 'wallitems_txt', 'invert_txt', 'invert_info' ];

/**
 * The area-hide controls (`area_hide_ui`, `AreaHideFurniWidget`): mark an area on the floor, then
 * say what should happen inside it. Selecting happens in the room; the buttons here only start and
 * clear it. While the area is on, the buttons and checkboxes are disabled. Every change is sent as
 * it is made, so `apply_button` stays hidden. The layout spells `invisiblity_checkbox` that way.
 */
export const FurnitureAreaHideView = ({
    invisible,
    wallItems,
    inverted,
    isOn,
    onToggleOption,
    onSelect,
    onClear,
    onToggle,
    onClose,
}: FurnitureAreaHideViewProps) => {
    const blend = (isOn ? 0.5 : 1);

    const checkbox = (option: AreaHideOption, selected: boolean): TemplateBinding => ({
        selected,
        disabled: isOn,
        alpha: blend,
        onPointerTap: () => onToggleOption(option, !selected),
    });

    return (
        <TemplateWindow
            id="habbo-room-ui-com/area_hide_ui_xml"
            frame={{ id: 'areahide_ui', centered: true, rememberPosition: false, onClose }}
            bindings={{
                ...Object.fromEntries(TEXT_NAMES.map(name => [ name, { alpha: blend } ])),
                wallitems_checkbox: checkbox('wallItems', wallItems),
                invert_checkbox: checkbox('inverted', inverted),
                invisiblity_checkbox: checkbox('invisible', invisible),
                select_button: { disabled: isOn, onPointerTap: onSelect },
                clear_button: { disabled: isOn, onPointerTap: onClear },
                apply_button: { visible: false },
                on_off_button: { caption: isOn ? '${widget.areahide.button.off}' : '${widget.areahide.button.on}', onPointerTap: onToggle },
            }}
        />
    );
};
