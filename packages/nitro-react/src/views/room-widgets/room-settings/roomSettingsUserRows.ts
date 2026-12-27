/**
 * The rows of the room settings' user lists: users with rights, friends who could be given them, and
 * banned users (`UserListCtrl`, `BanListCtrl`).
 *
 * Unlike Flash, the arrow shows only while its row is hovered (Flash shows it on every row until the
 * pointer has left that row once), and a picked banned row keeps its colour while hovered.
 */
import { Template, TemplateBindings, TemplateItem } from '#base/theme';

export const FLAT_CONTROLLER_TEMPLATE = 'habbo-navigator-com/ros_flat_controller_xml';
export const FRIEND_TEMPLATE = 'habbo-navigator-com/ros_friend_xml';
export const BANNED_USER_TEMPLATE = 'habbo-navigator-com/ros_banned_user_xml';

/** Odd and even rows, the hovered row and the picked banned row. */
const ROW_COLOR_ODD = 0xffffffff;
const ROW_COLOR_EVEN = 0xffe9e9e1;
const ROW_COLOR_HOVER = 0xffb6d9ff;
const ROW_COLOR_PICKED = 0xff9ab8d9;

export interface UserRowArgs {
    userId: number;
    name: string;
    index: number;
    /** Under the pointer. */
    hovered: boolean;
    /** Its eye is under the pointer. */
    eyeHovered: boolean;
    /** The picked banned row. */
    picked?: boolean;
    /** True for the two rights lists' rows; a banned row has no `arrow_icon`. */
    hasArrow: boolean;
    onPress: () => void;
    onHover: (hovered: boolean) => void;
    onEyeHover: (hovered: boolean) => void;
    onEye: () => void;
}

const rowColor = ({ index, hovered, picked }: UserRowArgs) => (picked ? ROW_COLOR_PICKED : (hovered ? ROW_COLOR_HOVER : (((index % 2) !== 0) ? ROW_COLOR_ODD : ROW_COLOR_EVEN)));

export const userRowItem = (template: Template, args: UserRowArgs): TemplateItem => {
    const { userId, name, hovered, eyeHovered, hasArrow, onPress, onHover, onEyeHover, onEye } = args;
    const bindings: TemplateBindings = {
        '': { color: rowColor(args) },
        bg_region: { onPointerTap: onPress, onPointerOver: () => onHover(true), onPointerOut: () => onHover(false) },
        user_info_region: { onPointerTap: onEye, onPointerOver: () => onEyeHover(true), onPointerOut: () => onEyeHover(false) },
        icon_eye_off: { visible: !eyeHovered },
        icon_eye_over: { visible: eyeHovered },
        user_name_txt: { caption: name },
    };

    if (hasArrow) bindings.arrow_icon = { visible: hovered };

    return { key: String(userId), from: template, bindings };
};
