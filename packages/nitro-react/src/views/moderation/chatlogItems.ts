/**
 * The chatlog list of `ModChatlogView` and the issue handler's `evidence_list`. Kept apart from the
 * views so each view module exports only its component (Fast Refresh).
 */
import { IRoomChatlogData } from '@nitrodevco/nitro-packets';
import { useLayoutEffect, useRef, useState } from 'react';

import { ModerationWindow } from '#base/context/moderation';
import { findLayoutChildByName, getLayoutListItems, TemplateBindings, TemplateElement, TemplateItem, TemplateWindows } from '#base/theme';

/** Alternating row colours, the first row the shaded one. */
const ROW_COLORS = [ 0xFFC3ECFA, 0xFFFFFFFF ];

/** A line is its message's `textHeight` plus this. */
const LINE_TEXT_MARGIN = 5;

/** The scroller's width, which the list takes while the scroller is hidden. */
const SCROLLER_SPACE = 22;

/**
 * Before the line goes into the list: makes its message, time and chatter as tall as the larger of
 * the time and the message's `textHeight + 5`.
 */
const arrangeLine = ({ find, root }: TemplateWindows) => {
    const line = root();
    const time = find('time_txt');
    const chatter = find('chatter_txt');
    const msg = find('msg_txt');

    if (!line || !time || !chatter || !msg) return;

    const height = Math.max(time.height, msg.textHeight + LINE_TEXT_MARGIN);

    msg.setHeight(height);
    chatter.setHeight(height);
    time.setHeight(height);
    line.setHeight(height);
};

/** "Room: name", or "Room #id" without a name. */
const headerCaption = (record: IRoomChatlogData) => {
    const roomName = record.context.get('roomName');

    if (record.recordType !== 1) return 'Context';

    return roomName ? `Room: ${String(roomName)}` : `Room #${String(record.context.get('roomId') ?? 0)}`;
};

/**
 * Each record as a header and its chat lines; windows they open go beside `caller`. A call for
 * help's evidence passes its `issueId`, which the user info it opens holds. "View room" shows when
 * `viewRoom` is given.
 */
export const chatlogItems = (records: IRoomChatlogData[], header: TemplateElement, line: TemplateElement, caller: string, showWindow: (window: ModerationWindow, caller?: string) => void, viewRoom?: (roomId: number) => void, issueId?: number) => {
    const items: TemplateItem[] = [];

    records.forEach((record, recordIndex) => {
        const roomId = Number(record.context.get('roomId') ?? 0);

        items.push({
            key: `h${recordIndex}`,
            from: header,
            bindings: {
                text: { caption: headerCaption(record) },
                btnHeaderAction: (roomId > 0) ? { caption: 'Room tool', onPointerTap: () => showWindow({ kind: 'roomTool', roomId }, caller) } : { visible: false },
                btnHeaderAction2: ((record.recordType === 1) && (roomId > 0) && viewRoom) ? { caption: 'View room', onPointerTap: () => viewRoom(roomId) } : { visible: false },
            },
        });

        record.chatlog.forEach((entry, index) => {
            const color = ROW_COLORS[index % 2];
            // The time, chatter and message take the line's colour.
            const fill = color & 0xFFFFFF;

            items.push({
                key: `l${recordIndex}:${index}`,
                from: line,
                bindings: {
                    '': { color },
                    time_txt: { caption: entry.timeStamp },
                    chatter_txt: (entry.chatterId > 0)
                        ? { caption: entry.chatterName, underline: true, backgroundColor: fill, onPointerTap: () => showWindow({ kind: 'userInfo', userId: entry.chatterId, issueId }, caller) }
                        : { caption: (entry.chatterId === 0) ? 'Bot / pet' : '-', underline: false, backgroundColor: fill },
                    msg_txt: { caption: entry.msg, backgroundColor: fill },
                },
                arrange: arrangeLine,
            });
        });
    });

    return items;
};

/**
 * The bindings that hide the scroller while the lines fit, and the window's `arrange`, which widens
 * each message to the line's right edge and sets the line's height. It runs once the chatlog is in
 * and on each resize. The list takes the hidden scroller's space; its lines stretch with it and
 * their messages keep their width.
 */
export const useChatlogArrange = (): { bindings: TemplateBindings; arrange: (windows: TemplateWindows) => void } => {
    const [ scrollerHidden, setScrollerHidden ] = useState(false);
    const fits = useRef(scrollerHidden);

    useLayoutEffect(() => {
        if (fits.current !== scrollerHidden) setScrollerHidden(fits.current);
    });

    const arrange = ({ find }: TemplateWindows) => {
        const list = find('evidence_list');

        if (!list) return;

        for (const line of getLayoutListItems(list)) {
            if (line.element?.name !== 'chatline') continue;

            const msg = findLayoutChildByName(line, 'msg_txt');

            if (!msg) continue;

            msg.setWidth(line.width - msg.x);
            msg.setHeight(msg.textHeight + LINE_TEXT_MARGIN);
            line.setHeight(msg.height);
        }

        fits.current = list.scrollableRegion.height <= list.height;

        if (scrollerHidden) list.setWidth(list.width + SCROLLER_SPACE);
    };

    return { bindings: scrollerHidden ? { scroller: { visible: false } } : {}, arrange };
};
