/**
 * Build 128's paid name change window (`_unmatched/UnknownClass_b2d590`) as its view draws the name
 * form, beside the requirements panel (`paidNameChangeRequirementsPanel`) and the reserved names
 * (`paidNameChangeReservationsList`): the texts `showInstructions` sets, the price `refresh` puts in
 * `costs` and the text of `name_status`, what `open` and `unk_962948` move and size, the name
 * balloon the preview fits round the name (`UnknownClass_4a83c7.update`) and where `unk_e31886`
 * opens the name rules.
 */
import type { IPaidNameChangeOffer } from '@nitrodevco/nitro-packets';

import { PAID_NAME_CHANGE_DIAMONDS_TYPE, PaidNameChangeLocalizer, PaidNameChangePrice } from '#base/commands';
import { GlobalRect, LayoutWindow, measureTemplateText, TemplateBindings, TemplateElement, templateTextMargins, TemplateWindows } from '#base/theme';

/** The window's layout, build 128's. */
export const PAID_NAME_CHANGE_TEMPLATE = 'habbo-avatar-editor-com/avatar_editor_paid_name_change';

/** `showInstructions`: the characters a name may hold besides letters and numbers when the hotel sets no `register.allowed.characters`. */
const DEFAULT_ALLOWED_CHARACTERS = '_-=?!@:.';

/** `unk_962948`: `name_status`'s height, the form's, the window's, and where the form's foot sits, before the status grows. */
const STATUS_HEIGHT = 31;
const FORM_HEIGHT = 224;
const WINDOW_HEIGHT = 270;
const FOOT: readonly [ string, number ][] = [ [ 'footer_rule', 191 ], [ 'show_reserved', 201 ], [ 'check_name', 197 ], [ 'purchase_name', 197 ] ];

/** `unk_e31886`: the tip's margin from what it points at and from the desktop's edges, its least height, and the room under its text. */
const TIP_MARGIN = 5;
const TIP_MIN_HEIGHT = 60;
const TIP_BOTTOM = 20;

/** What `showInstructions` writes: `name_length`'s text, and the whole of the name rules (`about_text`). */
export interface PaidNameChangeInstructions {
    nameLength: string;
    about: string;
}

/**
 * `showInstructions`: the length a name takes - the hotel's own text for 3 to 15 - and the characters
 * it may hold - the hotel's own text for the default set - then, after a blank line, the cooldown,
 * that friends see the new name at once, and that the old name stays reserved.
 */
export const paidNameChangeInstructions = (localize: PaidNameChangeLocalizer, minLength: number, maxLength: number, allowedCharacters: string): PaidNameChangeInstructions => {
    const nameLength = ((minLength === 3) && (maxLength === 15))
        ? localize('profile.namechange.description03', '3-15 characters')
        : localize('login.create_avatar.choose_name.character_count', `${minLength}-${maxLength} characters.`, { minLength: String(minLength), maxLength: String(maxLength) });
    const characters = allowedCharacters || DEFAULT_ALLOWED_CHARACTERS;
    const allowed = (characters === DEFAULT_ALLOWED_CHARACTERS)
        ? localize('profile.namechange.description02', 'Your name can contain lowercase and uppercase letters, numbers, and the characters _-=?!@:.')
        : localize('avatareditor.name.allowed_characters', `Your name can contain letters, numbers, and the characters ${characters}`, { characters });
    const notes = [
        localize('avatareditor.name.cooldown', 'You can change again in 30 days.'),
        localize('profile.namechange.description05', 'Your friends will see your new name right away.'),
        localize('avatareditor.name.reservations_help', 'Your old name stays reserved for you. Releasing it lets another Habbo use it.'),
    ];

    return { nameLength, about: `${[ nameLength, allowed ].join('\n')}\n\n${notes.join('\n')}` };
};

/**
 * `refresh`'s `costs`: the credit icon and the credits when the change costs credits, the credits
 * text alone saying it is free when it costs nothing; " + " between credits and activity points;
 * the diamond icon for diamonds; the activity points.
 */
export const paidNameChangeCostBindings = (offer: IPaidNameChangeOffer | null, price: PaidNameChangePrice): TemplateBindings => ({
    credit_icon: { visible: !!price.credits },
    credits: { visible: !!price.credits || !price.points, caption: price.credits || (price.points ? '' : price.total) },
    plus: { visible: !!price.credits && !!price.points },
    currency_icon: { visible: !!price.points && (offer?.activityPointType === PAID_NAME_CHANGE_DIAMONDS_TYPE) },
    currency: { visible: !!price.points, caption: price.points },
});

/** `refresh`'s `name_status`: what the window waits for, else its message, else the cooldown. */
export const paidNameChangeStatusText = (loading: boolean, message: string, localize: PaidNameChangeLocalizer): string => (loading
    ? localize('avatareditor.name.checking_requirements', 'Checking requirements…')
    : (message || localize('avatareditor.name.cooldown', 'You can change again in 30 days.')));

/** `open`: `name_rules`, as wide as its caption, against `name_field`'s right edge, and `name_length` ending 6 before it. */
export const arrangePaidNameChangeRules = ({ find }: TemplateWindows) => {
    const rules = find('name_rules');
    const field = find('name_field');
    const length = find('name_length');

    if (!rules || !field || !length) return;

    rules.setX((field.x + field.width) - rules.width);
    length.setWidth(Math.max(0, rules.x - length.x - 6));
};

/**
 * `UnknownClass_4a83c7.update` without a bubble: `name_balloon` 14 wider than the name, at most as
 * wide as `chat_balloon`, centred across it, and `preview_name` 6 narrower than the balloon.
 */
export const arrangePaidNameChangePreviewName = ({ find }: TemplateWindows) => {
    const bubble = find('chat_balloon');
    const border = find('name_balloon');
    const name = find('preview_name');

    if (!bubble || !border || !name) return;

    border.setWidth(Math.min(bubble.width, Math.ceil(name.textWidth) + 14));
    border.setX((bubble.width - border.width) >> 1);
    name.setWidth(border.width - 6);
};

/** `unk_962948`: `name_status` grows past its 31 with its text, and the form, its foot and the window by as much. */
export const arrangePaidNameChangeForm = ({ find }: TemplateWindows, window: LayoutWindow) => {
    const status = find('name_status');

    if (!status) return;

    const extra = Math.max(0, (Math.ceil(status.textHeight) + 6) - STATUS_HEIGHT);

    status.setHeight(STATUS_HEIGHT + extra);
    find('name_form')?.setHeight(FORM_HEIGHT + extra);

    for (const [ name, y ] of FOOT) find(name)?.setY(y + extra);

    window.setHeight(WINDOW_HEIGHT + extra);
};

/** Where `unk_e31886` opens `rules_tip`, on the desktop, and how tall its bubble and `about_scroll` are. */
export interface PaidNameChangeTipPlacement {
    x: number;
    y: number;
    height: number;
    scrollHeight: number;
    /** The bubble's pointer: up at `name_rules` from under it, down from over it. */
    direction: 'up' | 'down';
}

/** `about_text`'s height with `text` in it: the field wrapped inside its margins, floored, and the margins (`TextController.refreshTextImage`). */
const aboutTextHeight = (aboutText: TemplateElement, text: string) => {
    const margins = templateTextMargins(aboutText);
    const field = measureTemplateText(aboutText, text, Math.max(1, aboutText.width - margins.left - margins.right));

    return field ? (Math.floor(field.height) + margins.top + margins.bottom) : aboutText.height;
};

/**
 * `unk_e31886`: the tip wants room for `about_scroll`'s top, the whole of `about_text` and 20 under
 * it. It opens under `name_rules` (`anchor`) when that room is there or there is no less room than
 * over it, else over it - at most as tall as the side it takes, at least 60 - 5 from the link, its
 * right edge on the link's unless that leaves the desktop, and never past either edge.
 */
export const paidNameChangeTipPlacement = (anchor: GlobalRect, desktop: { width: number; height: number }, tip: TemplateElement, scroll: TemplateElement, aboutText: TemplateElement, text: string): PaidNameChangeTipPlacement => {
    const anchorBottom = anchor.y + anchor.height;
    const spaceBelow = desktop.height - anchorBottom - (2 * TIP_MARGIN);
    const spaceAbove = anchor.y - (2 * TIP_MARGIN);
    const wanted = scroll.y + aboutTextHeight(aboutText, text) + TIP_BOTTOM;
    const below = (wanted <= spaceBelow) || (spaceBelow >= spaceAbove);
    const height = Math.min(wanted, Math.max(TIP_MIN_HEIGHT, below ? spaceBelow : spaceAbove));

    return {
        x: Math.round(Math.max(TIP_MARGIN, Math.min((anchor.x + anchor.width) - tip.width, desktop.width - tip.width - TIP_MARGIN))),
        y: Math.round(below ? (anchorBottom + TIP_MARGIN) : (anchor.y - height - TIP_MARGIN)),
        height,
        scrollHeight: height - scroll.y - TIP_BOTTOM,
        direction: below ? 'up' : 'down',
    };
};
