import { TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';

/**
 * One message-of-the-day window (`MOTDNotification`, `motd_notification_xml`), centred, with one
 * list item per message.
 */
const TEMPLATE = 'habbo-notifications-com/motd_notification_xml';
const ITEM_TEMPLATE = 'habbo-notifications-com/motd_notification_item_xml';

/** Each item is its text's height plus this. */
const LIST_ITEM_HEIGHT_MARGIN = 20;

/** The `relative_vertical_scale_strech` flag (sic), which the item carries. */
const RELATIVE_VERTICAL_SCALE_STRETCH = 2048;

export interface MotdNotificationViewProps {
    /** The store's id of this window, which names its frame. */
    id: number;
    /** One list item each. */
    messages: string[];
    onClose: () => void;
}

export const MotdNotificationView = ({ id, messages, onClose }: MotdNotificationViewProps) => {
    const item = useTemplate(ITEM_TEMPLATE);
    const frame = useTemplateFrame({ id: `motd_notification_${id}`, centered: true, rememberPosition: false, onClose });

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={frame}
            bindings={{
                close: { onPointerTap: onClose },
                message_list: {
                    items: item
                        ? messages.map((message, index) => ({
                                key: String(index),
                                from: item,
                                bindings: { message_text: { caption: message } },
                                arrange: ({ find, root }: TemplateWindows) => {
                                    const clone = root();
                                    const field = find('message_text');

                                    if (!clone || !field) return;

                                    // The text, stretched with the item, shrinks to fit.
                                    clone.setHeight(field.textHeight + LIST_ITEM_HEIGHT_MARGIN);
                                    // The list's content box grows as items go in, and would stretch them with it.
                                    clone.setParamFlag(RELATIVE_VERTICAL_SCALE_STRETCH, false);
                                },
                            }))
                        : [],
                },
            }}
        />
    );
};
