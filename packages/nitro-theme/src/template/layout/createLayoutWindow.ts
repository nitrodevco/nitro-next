import { BoxSizerWindow } from './BoxSizerWindow';
import { ButtonWindow } from './ButtonWindow';
import { FrameWindow } from './FrameWindow';
import { GridWindow } from './GridWindow';
import { LabelWindow } from './LabelWindow';
import { GRID_TAGS, LIST_TAGS, SCROLLABLE_TAGS } from './layoutTags';
import { LayoutWindow } from './LayoutWindow';
import { ListWindow } from './ListWindow';
import { ScrollableWindow } from './ScrollableWindow';
import { SelectorListWindow } from './SelectorListWindow';
import { TabContextWindow } from './TabContextWindow';
import type { CreateLayoutWindow } from './templateLayoutTypes';
import { TextFieldWindow } from './TextFieldWindow';
import { TextWindow } from './TextWindow';

/** The `TextFieldController` types: `html` (`HTMLTextController`), `input`, `password`. */
const FIELD_TAGS = new Set([ 'html', 'input', 'password' ]);

/** The window types whose caption sizes them (`ButtonController`, `SelectableButtonController`, `TabButtonController`). */
const TEMPLATE_CAPTION_BUTTON_TAGS: ReadonlySet<string> = new Set([ 'button', 'button_thick', 'button_group_left', 'button_group_center', 'button_group_right', 'tab_button' ]);

/** The window an element is, by its type: the `WindowController` class `WindowParser` makes for it. */
export const createLayoutWindow: CreateLayoutWindow = (element, rect, param, parent, input) => {
    const skin = SCROLLABLE_TAGS.has(element.tag) ? input.skinOf?.(element) : undefined;

    if (skin) return new ScrollableWindow(element, rect, param, parent, skin, input, createLayoutWindow);

    const tabSkin = element.tag === 'tab_context' ? input.skinOf?.(element) : undefined;

    if (tabSkin) return new TabContextWindow(element, rect, param, parent, tabSkin, input, createLayoutWindow);
    if (element.tag === 'tab_selector' || element.tag === 'selector_list') return new SelectorListWindow(element, rect, param, parent);
    if (element.tag === 'label') return new LabelWindow(element, rect, param, parent);

    const buttonLabel = TEMPLATE_CAPTION_BUTTON_TAGS.has(element.tag) ? input.buttonLabelOf?.(element) : undefined;

    if (buttonLabel) return new ButtonWindow(element, rect, param, parent, buttonLabel);
    if (element.tag === 'text' || element.tag === 'link' || element.tag === 'formatted_text') return new TextWindow(element, rect, param, parent);
    if (FIELD_TAGS.has(element.tag)) return new TextFieldWindow(element, rect, param, parent);
    // Without its window layout, a scrollable list or grid is laid out as the plain one.
    if (LIST_TAGS.has(element.tag)) return new ListWindow(element, rect, param, parent, { spacing: input.spacingOf?.(element) });
    if (GRID_TAGS.has(element.tag)) return new GridWindow(element, rect, param, parent, input.spacingOf?.(element));
    // A bubble is a `FrameController` too (`BubbleController`).
    if (element.tag === 'frame' || element.tag === 'bubble') return new FrameWindow(element, rect, param, parent);
    if (element.tag === 'boxsizer') return new BoxSizerWindow(element, rect, param, parent);

    return new LayoutWindow(element, rect, param, parent);
};
