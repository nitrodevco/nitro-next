/**
 * Build 128's name rules (`_unmatched/UnknownClass_b2d590.unk_e31886`): the window's `rules_tip`
 * bubble, which `open` moves onto the desktop, shown under or over `name_rules` as
 * `paidNameChangeTipPlacement` places it, its pointer towards the link, `about_title` and
 * `about_text` captioned as `showInstructions` captions them, and `about_scroll` scrolling the text
 * the bubble leaves no room for. A press outside both it and the link hides it (`unk_537447`); the
 * window hides it again on the link's click.
 *
 * Build 128 also turns the pointer along the bubble's edge to the link's middle
 * (`BubbleController.pointerOffset`); a template binding has no `pointerOffset`, so the pointer stays
 * where the bubble's layout puts it.
 */
import { findTemplateChild, FloatingPopup, GetDesktopSize, GlobalRect, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

import { PAID_NAME_CHANGE_TEMPLATE, paidNameChangeTipPlacement } from './paidNameChangeWindow';

export interface PaidNameChangeRulesTipProps {
    /** `name_rules` on the desktop, as it was pressed. */
    anchor: GlobalRect;
    title: string;
    text: string;
    onClose: () => void;
}

export const PaidNameChangeRulesTip = ({ anchor, title, text, onClose }: PaidNameChangeRulesTipProps) => {
    const template = useTemplate(PAID_NAME_CHANGE_TEMPLATE);
    const tip = template && findTemplateChild(template.elements, 'rules_tip');
    const scroll = tip && findTemplateChild(tip.children, 'about_scroll');
    const aboutText = scroll && findTemplateChild(scroll.children, 'about_text');

    if (!tip || !scroll || !aboutText) return null;

    const placement = paidNameChangeTipPlacement(anchor, GetDesktopSize(), tip, scroll, aboutText, text);
    const arrange = ({ find, root }: TemplateWindows) => {
        root()?.setHeight(placement.height);
        find('about_scroll')?.setHeight(placement.scrollHeight);
    };

    return (
        <FloatingPopup
            x={placement.x}
            y={placement.y}
            onOutsideClick={onClose}
            layout={{ width: tip.width, height: placement.height }}
        >
            <TemplateWindow
                id={PAID_NAME_CHANGE_TEMPLATE}
                part="rules_tip"
                arrange={arrange}
                bindings={{
                    '': { visible: true, direction: placement.direction },
                    about_title: { caption: title },
                    about_text: { caption: text },
                }}
            />
        </FloatingPopup>
    );
};
