/**
 * Build 128's name change requirements (`_unmatched/UnknownClass_d4f944`) as the paid name change
 * window's `requirements` panel shows them while a change is blocked (`render`): a notice of what
 * blocks it, then the other requirements, each with its mark, and under them the divider,
 * `manage_reserved` and `close_requirements`. What the requirements are, and which one blocks, is
 * `getPaidNameChangeRequirements`.
 */
import type { IPaidNameChangeOffer } from '@nitrodevco/nitro-packets';

import { PaidNameChangeLocalizer } from '#base/commands';
import { PAID_NAME_CHANGE_REQUIREMENTS, PaidNameChangeBlocker, PaidNameChangeRequirement, PaidNameChangeRequirements } from '#base/context/user';
import { LayoutImage, LayoutWindow, TemplateBindings, TemplateWindows } from '#base/theme';

/** `render`'s marks: a requirement met, one not met (and the notice of an unmet one), and the notice of a change refused outright. */
const CHECK_MARK = LayoutImage('habbo-window-manager-com/common_check_mark.png');
const CHECK_MARK_GREY = LayoutImage('habbo-window-manager-com/common_check_mark_grey.png');
const LOCKED_ICON = LayoutImage('habbo-window-manager-com/inventory_trading_trading_locked_icon.png');

/** What the panel shows: a blocker the requirements panel is for (not one still to arrive). */
type PaidNameChangeNotice = Exclude<PaidNameChangeBlocker, 'loading'>;

/** `render`'s `local8`: a change refused outright - no offer, or a banned account - lists no requirements. */
const isRefused = (blocker: PaidNameChangeNotice) => (blocker === 'unavailable') || (blocker === 'banned');

/** `render`: a requirement is listed unless the change is refused or it is the one the notice is about; the slots only with a limit. */
const isRowShown = (requirement: PaidNameChangeRequirement, blocker: PaidNameChangeNotice, limit: number) => !isRefused(blocker)
    && (blocker !== requirement)
    && ((requirement !== 'slots') || (limit > 0));

/** `obf_S2`: the days of cooldown left. */
const daysLeft = (days: number, localize: PaidNameChangeLocalizer) => ((days === 1)
    ? localize('avatareditor.name.one_day_left', '1 day left')
    : localize('avatareditor.name.days_left', `${days} days left`, { days: String(days) }));

/** `notice`: the notice's title and detail for what blocks the change; `price` is the whole price. */
const notice = (blocker: PaidNameChangeNotice, offer: IPaidNameChangeOffer | null, price: string, localize: PaidNameChangeLocalizer): [ string, string ] => {
    switch (blocker) {
        case 'cooldown': {
            const days = offer?.cooldownDays ?? 0;

            return [ daysLeft(days, localize), localize('profile.requirements.requirement02', 'Wait 30 days after creating your avatar or changing your name.').replace(/\[x\]/gi, String(days)) ];
        }
        case 'club':
            return [ localize('avatareditor.name.club_required', 'Habbo Club required'), localize('avatareditor.name.join_club', 'You need an active Habbo Club membership to change your name.') ];
        case 'funds':
            return [ localize('avatareditor.name.insufficient_balance', 'Insufficient balance'), localize('avatareditor.name.required_price', `Changing your name costs ${price}.`, { price }) ];
        case 'slots':
            return [ localize('avatareditor.name.slots_full', 'Reserved names full'), localize('avatareditor.name.reserved_limit', 'Release a reserved name before changing your username.') ];
        case 'banned':
            return [ localize('avatareditor.name.change_restricted', 'Name change restricted'), localize('profile.namechange.notification.banned', 'You are banned from changing your name.') ];
        case 'unavailable':
            return [ localize('avatareditor.name.change_unavailable', 'Name change unavailable'), localize('avatareditor.name.unavailable', 'Username changes are unavailable.') ];
    }
};

/** `render`'s `label` of a listed requirement; the funds row shows `costs` in its place. */
const label = (requirement: PaidNameChangeRequirement, reservedNameCount: number, limit: number, localize: PaidNameChangeLocalizer) => {
    switch (requirement) {
        case 'club':
            return localize('profile.requirements.requirement01', 'Active Habbo Club membership');
        case 'cooldown':
            return localize('avatareditor.name.wait_complete', '30-day waiting period complete');
        case 'slots':
            return localize('avatareditor.name.slots_used', `${reservedNameCount} of ${limit} reserved name slots used`, { count: String(reservedNameCount), limit: String(limit) });
        case 'funds':
            return undefined;
    }
};

/**
 * `render`'s captions and marks: the title; the notice with its icon - the lock for a change refused
 * outright, else the grey mark; each listed requirement's mark, met or not, and its label;
 * `manage_reserved` while there are reserved names. Nothing while nothing blocks the change or what
 * it needs is still to arrive.
 */
export const paidNameChangeRequirementBindings = ({ met, blocker }: PaidNameChangeRequirements, offer: IPaidNameChangeOffer | null, reservedNameCount: number, price: string, localize: PaidNameChangeLocalizer): TemplateBindings => {
    if (!blocker || (blocker === 'loading')) return {};

    const limit = offer?.reservedNamesLimit ?? 0;
    const [ title, detail ] = notice(blocker, offer, price, localize);
    const bindings: TemplateBindings = {
        requirements_title: { caption: localize('avatareditor.name.requirements', 'Name change requirements') },
        notice_icon: { asset: isRefused(blocker) ? LOCKED_ICON : CHECK_MARK_GREY },
        notice_title: { caption: title },
        notice_detail: { caption: detail },
        manage_reserved: { visible: reservedNameCount > 0 },
    };

    for (const requirement of PAID_NAME_CHANGE_REQUIREMENTS) {
        const shown = isRowShown(requirement, blocker, limit);
        const text = label(requirement, reservedNameCount, limit, localize);

        bindings[`requirement_${requirement}`] = { visible: shown };

        if (!shown) continue;

        bindings[`requirement_${requirement}/mark`] = { asset: met[requirement] ? CHECK_MARK : CHECK_MARK_GREY };

        if (text !== undefined) bindings[`requirement_${requirement}/label`] = { caption: text };
    }

    return bindings;
};

/** `textHeight`: a text as tall as its text and 4 more; its height. */
const fitText = (text: LayoutWindow) => {
    text.setHeight(Math.ceil(text.textHeight) + 4);

    return text.height;
};

/**
 * `render`'s layout, then the window's height (`refresh`): the notice 6 under the title (at least at
 * 37), its detail under its title (at least at 23) and it 5 under its detail (at least 62 tall); the
 * listed requirements 10 under it, 4 apart, each as tall as its label and 1 more - the funds row as
 * `costs` and 1 more - and at least 24; the divider 2 over where a next row would go (at least at
 * 191), `manage_reserved` 10 and `close_requirements` 6 under it; the panel ending 2 under that
 * button, and the window 46 taller than the panel.
 */
export const arrangePaidNameChangeRequirements = ({ find }: TemplateWindows, window: LayoutWindow, blocker: Exclude<PaidNameChangeBlocker, 'loading'>, limit: number) => {
    const panel = find('requirements');
    const title = find('requirements_title');
    const noticeBox = find('requirement_notice');
    const noticeTitle = find('notice_title');
    const noticeDetail = find('notice_detail');
    const divider = find('requirements_divider');
    const manage = find('manage_reserved');
    const close = find('close_requirements');

    if (!panel || !title || !noticeBox || !noticeTitle || !noticeDetail || !divider || !manage || !close) return;

    noticeBox.setY(Math.max(37, title.y + fitText(title) + 6));
    noticeDetail.setY(Math.max(23, noticeTitle.y + fitText(noticeTitle)));
    noticeBox.setHeight(Math.max(62, noticeDetail.y + fitText(noticeDetail) + 5));

    const costsHeight = find('costs')?.height ?? 0;
    let y = noticeBox.y + noticeBox.height + 10;

    for (const requirement of PAID_NAME_CHANGE_REQUIREMENTS) {
        const row = find(`requirement_${requirement}`);

        if (!row || !isRowShown(requirement, blocker, limit)) continue;

        const rowLabel = find(`requirement_${requirement}/label`);

        row.setY(y);
        row.setHeight(Math.max(24, rowLabel ? (fitText(rowLabel) + 1) : (costsHeight + 1)));
        y = row.y + row.height + 4;
    }

    divider.setY(Math.max(191, y - 2));
    manage.setY(divider.y + 10);
    close.setY(divider.y + 6);
    panel.setHeight(close.y + close.height + 2);
    window.setHeight(46 + panel.height);
};
