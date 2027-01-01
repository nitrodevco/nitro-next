import type { TemplateWindows } from '#base/theme';

const WINDOW_MARGIN = 10;

/** `resizeWindow`: the window is its `list` and this much more. */
const WINDOW_HEIGHT_MARGIN = 40;

/**
 * Makes room for the illustration, then sizes `message_list` to the message, no taller than the
 * desktop leaves, and the window to the list.
 */
export const arrangeSimpleAlert = (illustrated: boolean, subtitled: boolean, desktopHeight: number) => ({ find, root }: TemplateWindows) => {
    const window = root();
    const list = find('list');
    const listTop = find('list_top');
    const listBottom = find('list_bottom');
    const illustration = find('illustration');

    if (!window || !list || !listTop || !listBottom) return;

    if (illustrated && illustration && (illustration.width > 1)) {
        listTop.setX(illustration.width + WINDOW_MARGIN);
        // A limit, not a height: arranging the lists shrinks `list_top` back to a short message.
        listTop.minHeight = illustration.height + WINDOW_MARGIN;
        listTop.limit();
        listBottom.setWidth(listTop.x + listTop.width);
        window.setWidth(listTop.x + listTop.width + (2 * WINDOW_MARGIN));
    }

    const messageList = find('message_list');
    const messageText = find('message');

    if (messageList && messageText) {
        listBottom.arrangeListItems();

        const subtitleHeight = subtitled ? (find('subtitle')?.height ?? 0) : 0;
        const room = desktopHeight - (2 * WINDOW_MARGIN) - WINDOW_HEIGHT_MARGIN - listBottom.height - list.getSpacing() - subtitleHeight;

        messageList.setHeight(Math.min(messageText.height, Math.max(1, room)));
        listTop.arrangeListItems();
        list.arrangeListItems();
    }

    window.setHeight(list.height + WINDOW_HEIGHT_MARGIN);
};
