/**
 * The name rules tip (`rules_tip`), shown under or over `name_rules` on the desktop with its pointer
 * towards the link. A press outside both it and the link hides it; the window hides it again on the
 * link's click.
 *
 * Habbo's JavaScript client also turns the pointer along the bubble's edge to the link's middle. A
 * template binding has no `pointerOffset`, so the pointer stays where the bubble's layout puts it.
 */
import { findTemplateChild, FloatingPopup, GetDesktopSize, GlobalRect, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

import { PAID_NAME_CHANGE_TEMPLATE, paidNameChangeTipPlacement } from './paidNameChangeWindow';

export interface PaidNameChangeRulesTipProps {
    /** Where `name_rules` was on the desktop when pressed. */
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
