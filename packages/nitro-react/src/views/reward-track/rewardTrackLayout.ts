/**
 * How the reward track's window lays itself out again once it is less high than its layout
 * (`compact`), and round texts longer than its layout has room for: the task list's tabs
 * (`RewardTrackTaskListView.layout`), the selected task (`RewardTrackTaskDetailsView.layout`), a task
 * row (`RewardTrackTaskRowView`) and the premium tier's labels (`RewardTrackView`).
 */
import type { LayoutWindow, TemplateRect, TemplateWindows } from '#base/theme';

/** The list header's right padding, and the tabs' place in it: below the title, or beside it. */
const HEADER_PADDING = 14;
const TABS_BELOW = { headerHeight: 95, y: 58 };
const TABS_BESIDE = { headerHeight: 57, y: 14 };
const TITLE_TABS_GAP = 12;
/** A tab is as wide as its caption and this, no less than the minimum, and as the layout has it where there is room. */
const TAB_CAPTION_PADDING = 18;
const TAB_MIN_WIDTH = 64;
const TAB_LAYOUT_WIDTH = 88;
/** The caption's margin in its tab, each side. */
const TAB_TEXT_MARGIN = 4;
const TASKS_BOTTOM_GAP = 8;

/** A task's picture and its texts' column, compact. */
const COMPACT_HEADER_MIN = 61;
const COMPACT_HEADER_MAX = 127;
const COMPACT_TEXT_X = 78;
const COMPACT_IMAGE = { x: 16, width: 52, height: 50 };
/** The levels' list, as high as the layout has it, and the gap its items take when there is less room. */
const LEVELS_HEIGHT = 150;
const LEVELS_SPACING = 9;
const LEVELS_TIGHT_HEIGHT = 105;
const LEVELS_TIGHT_SPACING = 4;
const HINT_GAP = 8;

/** The labels' height with a line each; higher, they take the picture's room. */
const PREMIUM_LABELS_HEIGHT = 30;
const PREMIUM_LABELS_BOTTOM_GAP = 2;
/** The premium gift, over the labels while they leave it this much. */
const PREMIUM_GIFT = { width: 41, height: 36 };

/** A tab's width for its caption. */
export const rewardTrackTabWidth = (textWidth: number): number => Math.max(TAB_MIN_WIDTH, Math.ceil(textWidth) + TAB_CAPTION_PADDING);

export interface RewardTrackTabs {
    headerHeight: number;
    x: number;
    y: number;
    width: number;
    widths: number[];
}

/**
 * The tabs go beside the title in a compact window with room for them, else below it. Without room
 * for their captions they narrow alike, down to the minimum.
 */
export const layoutRewardTrackTabs = (captionWidths: readonly number[], spacing: number, headerWidth: number, titleRight: number, compact: boolean): RewardTrackTabs => {
    const right = headerWidth - HEADER_PADDING;
    const gaps = (captionWidths.length - 1) * spacing;
    const sum = (widths: readonly number[]) => widths.reduce((total, width) => total + width, 0) + gaps;
    const captions = sum(captionWidths);

    if (compact && ((titleRight + TITLE_TABS_GAP + captions) <= right)) {
        return { ...TABS_BESIDE, x: right - captions, width: captions, widths: [ ...captionWidths ] };
    }

    const width = right - HEADER_PADDING;
    const roomy = captionWidths.map(caption => Math.max(TAB_LAYOUT_WIDTH, caption));
    const least = (TAB_MIN_WIDTH * captionWidths.length) + gaps;
    const ratio = (captions > width) ? ((width - least) / (captions - least)) : 1;

    return {
        ...TABS_BELOW,
        x: HEADER_PADDING,
        width,
        widths: (sum(roomy) <= width) ? roomy : captionWidths.map(caption => TAB_MIN_WIDTH + Math.floor((caption - TAB_MIN_WIDTH) * ratio)),
    };
};

/** Whether the tab cuts its caption, which its tooltip then shows. */
export const isRewardTrackTabCut = (textWidth: number, tabWidth: number): boolean => textWidth > (tabWidth - (2 * TAB_TEXT_MARGIN));

export interface RewardTrackDetails {
    headerHeight: number;
    image: TemplateRect;
    name: { x: number; y: number };
    description: TemplateRect;
    levels: { y: number; height: number };
    list: { y: number; height: number; spacing: number };
}

/** The selected task's parts over its hint, which is at `hintY`. */
export const layoutRewardTrackDetails = (hintY: number, compact: boolean): RewardTrackDetails => {
    if (!compact) {
        return {
            headerHeight: 128,
            image: { x: 23, y: 23, width: 104, height: 100 },
            name: { x: 137, y: 35 },
            description: { x: 137, y: 59, width: 469, height: 63 },
            levels: { y: 127, height: 200 },
            list: { y: 35, height: LEVELS_HEIGHT, spacing: LEVELS_SPACING },
        };
    }

    const listY = 32;
    const bottom = hintY - HINT_GAP;
    const headerHeight = Math.max(COMPACT_HEADER_MIN, Math.min(COMPACT_HEADER_MAX, bottom - listY - LEVELS_HEIGHT));
    const top = Math.floor((headerHeight - COMPACT_HEADER_MIN) / 2);
    const levelsHeight = bottom - headerHeight;
    const listHeight = levelsHeight - listY;

    return {
        headerHeight,
        image: { ...COMPACT_IMAGE, y: Math.floor((headerHeight - COMPACT_IMAGE.height) / 2) },
        name: { x: COMPACT_TEXT_X, y: top + 8 },
        description: { x: COMPACT_TEXT_X, y: top + 29, width: 528, height: headerHeight - top - 29 },
        levels: { y: headerHeight, height: levelsHeight },
        list: { y: listY, height: listHeight, spacing: (listHeight < LEVELS_TIGHT_HEIGHT) ? LEVELS_TIGHT_SPACING : LEVELS_SPACING },
    };
};

const setRect = (window: LayoutWindow | undefined, { x, y, width, height }: TemplateRect) => window?.setRectangle(x, y, width, height);

/** The task list: its tabs, and the tasks between its header and the premium line. */
export const arrangeRewardTrackTaskList = ({ find }: TemplateWindows, captionWidths: readonly number[], compact: boolean): void => {
    const header = find('task_list/header');
    const tabs = find('tab_selection');
    const title = find('tasks_title');
    const completion = find('tasks_completion_txt');
    const tasks = find('tasks');
    const rewardInfo = find('reward_info');

    if (!header || !tabs || !title || !completion || !tasks || !rewardInfo) return;

    const laidOut = layoutRewardTrackTabs(captionWidths, tabs.getSpacing(), header.width, Math.max(title.x + title.width, completion.x + completion.width), compact);

    header.setHeight(laidOut.headerHeight);
    tabs.setRectangle(laidOut.x, laidOut.y, laidOut.width, tabs.height);

    for (const [ index, width ] of laidOut.widths.entries()) {
        const caption = find(`tab_selection/@${index}/button_text`);

        find(`tab_selection/@${index}`)?.setWidth(width);
        caption?.setWidth(width - (2 * TAB_TEXT_MARGIN));
        caption?.setX(TAB_TEXT_MARGIN);
    }

    tabs.arrangeListItems();

    // Below the title the list covers the header's bottom line.
    const top = (laidOut.headerHeight === TABS_BESIDE.headerHeight) ? laidOut.headerHeight : (laidOut.headerHeight - 1);

    tasks.setRectangle(tasks.x, top, tasks.width, rewardInfo.y - top - TASKS_BOTTOM_GAP);

    const tip = find('premium_tip');
    const upgrade = find('reward_info_not_premium');
    const button = find('get_premium_btn');

    if (!tip || !upgrade || !button) return;

    tip.setWidth(button.x - tip.x - 9);
    tip.setY(Math.floor((upgrade.height - tip.height) / 2));
};

/** The selected task: its picture, texts and levels over its hint, whose text keeps clear of the button. */
export const arrangeRewardTrackDetails = ({ find }: TemplateWindows, hasHintButton: boolean, compact: boolean): void => {
    const hint = find('task_hint_border');

    if (!hint) return;

    const { headerHeight, image, name, description, levels, list } = layoutRewardTrackDetails(hint.y, compact);
    const nameRegion = find('task_info_name_region');
    const levelsWindow = find('task_levels');
    const listWindow = find('levels');

    find('task_info_header')?.setHeight(headerHeight);
    setRect(find('task_info_img'), image);
    nameRegion?.setX(name.x);
    nameRegion?.setY(name.y);
    setRect(find('task_info_description'), description);
    levelsWindow?.setRectangle(levelsWindow.x, levels.y, levelsWindow.width, levels.height);
    listWindow?.setRectangle(listWindow.x, list.y, listWindow.width, list.height);
    listWindow?.setSpacing(list.spacing);

    const text = find('task_hint_text');
    const button = find('hint_redirect_btn');

    if (text && button) text.setWidth((hasHintButton ? (button.x - 10) : (hint.width - 16)) - text.x);
};

/** A task row grows with a description of more lines than its layout has. */
export const arrangeRewardTrackTaskRow = ({ root, find }: TemplateWindows): void => {
    const row = root();
    const description = find('task_description');

    if (!row || !description || (description.textHeight <= description.height)) return;

    const growth = Math.ceil(description.textHeight) + 4 - description.height;

    description.setHeight(description.height + growth);
    row.setHeight(row.height + growth);

    for (const name of [ 'loading_bar', 'task_progress_txt' ]) find(name)?.offset(0, growth);
    for (const name of [ 'task_image', 'task_reward' ]) find(name)?.offset(0, Math.floor(growth / 2));
};

/** Whether the premium tier's labels are higher than a line each. */
export const isRewardTrackPremiumStacked = (labelsHeight: number): boolean => labelsHeight > PREMIUM_LABELS_HEIGHT;

/** Labels of more lines go to the tier's bottom, and the premium gift over them while it has room. */
export const arrangeRewardTrackPremiumTier = ({ find }: TemplateWindows): void => {
    const tier = find('premium_tier_cont');
    const labels = find('premium_labels');
    const image = find('premium_image');

    if (!tier || !labels || !image || !isRewardTrackPremiumStacked(labels.height)) return;

    labels.setY(tier.height - labels.height - PREMIUM_LABELS_BOTTOM_GAP);
    image.setRectangle(Math.floor((labels.width - PREMIUM_GIFT.width) / 2), 0, image.width, image.height);

    if (labels.y < PREMIUM_GIFT.height) image.visible = false;
};
