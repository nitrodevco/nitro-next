/**
 * The offer to take part in a poll (`PollOfferDialog`, layout `poll_offer`). OK takes part. Cancel
 * and the close button refuse for good, which tells the server. Later only drops the offer and sends
 * nothing.
 *
 * The window grows or shrinks with the summary, which is markup. Flash does the same for the
 * headline under a wrapper name the layout does not have, so the headline never moves the window.
 */
import { TemplateWindow, TemplateWindows } from '#base/theme';

export interface RoomPollOfferViewProps {
    headline: string;
    summary: string;
    /** Take part - the poll's questions are asked for. */
    onAccept: () => void;
    /** Refuse for good: the server is told, and the poll is not offered again. */
    onDecline: () => void;
    /** Not now - the offer just goes away, and nothing is sent. */
    onLater: () => void;
}

const OFFER_TEMPLATE = 'habbo-room-ui-com/poll_offer';

const arrange = ({ root, find }: TemplateWindows) => {
    const window = root();
    const wrapper = find('poll_offer_summary_wrapper');

    if (!window || !wrapper) return;

    window.setHeight(window.height + (wrapper.scrollableRegion.height - wrapper.height));
};

export const RoomPollOfferView = ({ headline, summary, onAccept, onDecline, onLater }: RoomPollOfferViewProps) => (
    <TemplateWindow
        id={OFFER_TEMPLATE}
        frame={{ id: 'poll_offer_frame', centered: true, rememberPosition: false, onClose: onDecline }}
        bindings={{
            poll_offer_headline: { htmlText: headline },
            poll_offer_summary: { htmlText: summary },
            poll_offer_button_ok: { onPointerTap: onAccept },
            poll_offer_button_cancel: { onPointerTap: onDecline },
            poll_offer_button_later: { onPointerTap: onLater },
        }}
        arrange={arrange}
    />
);
