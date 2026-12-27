/**
 * Where you are in the line into a full room (`RoomQueueWidget`, layout `room_queue`). The frame's
 * close and Cancel leave the line, which is leaving the room.
 *
 * Unlike Flash, which never shows them, `spectator_info` shows in the spectator line and
 * `change_button` when the server offers another line. Their layout places overlap `cancel_button`,
 * so while either is up `arrange` restacks them.
 */
import { TemplateWindow, TemplateWindows } from '#base/theme';

export interface RoomQueueViewProps {
    /** How many are ahead, plus you. */
    position: number;
    /** Whether this is the spectator line or the visitor one - they are worded differently. */
    spectator: boolean;
    /** A club line moves faster, and says so. */
    clubQueue: boolean;
    /** Only offered when there is another line to move to. */
    canChangeQueue: boolean;
    onChangeQueue: () => void;
    /** Leaving the queue leaves the room. */
    onExit: () => void;
}

const QUEUE_TEMPLATE = 'habbo-room-ui-com/room_queue';

/** The frame's position in the layout. */
const LAYOUT_POSITION = { x: 47, y: 33 };

/** The frame's height with `change_button` under `cancel_button`. */
const CHANGE_FRAME_HEIGHT = 176;

/** The gap the port keeps under `cancel_button` for `change_button`. */
const CHANGE_ROW_HEIGHT = 34;

/**
 * Where `spectator_info` goes in the content area, since its layout place lies under the cancel
 * button and past the frame.
 */
const SPECTATOR_INFO_RECT = [ 14, 58, 200, 29 ] as const;

export const RoomQueueView = ({ position, spectator, clubQueue, canChangeQueue, onChangeQueue, onExit }: RoomQueueViewProps) => {
    const positionKey = spectator
        ? (clubQueue ? 'room.queue.spectator.position.hc' : 'room.queue.spectator.position')
        : (clubQueue ? 'room.queue.position.hc' : 'room.queue.position');
    const stacked = spectator || canChangeQueue;

    const arrange = ({ find }: TemplateWindows) => {
        if (!stacked) return;

        const content = find('cancel_button')?.parent;
        const cancel = find('cancel_button');

        if (!content || !cancel) return;

        const centre = (window: { width: number }) => Math.trunc((content.width - window.width) / 2);
        const change = canChangeQueue ? find('change_button') : undefined;

        cancel.setX(centre(cancel));
        cancel.setY(content.height - (change ? CHANGE_ROW_HEIGHT : 0) - cancel.height);

        if (change) {
            change.setX(centre(change));
            change.setY(content.height - change.height);
        }

        if (spectator) find('spectator_info')?.setRectangle(...SPECTATOR_INFO_RECT);
    };

    return (
        <TemplateWindow
            id={QUEUE_TEMPLATE}
            frame={{ id: 'room-queue', defaultPosition: LAYOUT_POSITION, rememberPosition: false, onClose: onExit }}
            height={canChangeQueue ? CHANGE_FRAME_HEIGHT : undefined}
            parameters={{ [positionKey]: { position: String(position) } }}
            bindings={{
                info_text: { caption: `\${${positionKey}}` },
                spectator_info: { visible: spectator },
                cancel_button: { onPointerTap: onExit },
                change_button: { visible: canChangeQueue, onPointerTap: onChangeQueue },
            }}
            arrange={arrange}
        />
    );
};
