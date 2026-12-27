/**
 * The reception's invitation to the talent track (`HabboTalentsPromoWidget`).
 *
 * Not ported: the talent track window. `go_button` sends the request, but nothing opens on the answer
 * (see `talentTrackCommands`).
 */
import { currentTalentTrack, requestTalentTrack } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

import { hotelViewTemplateId, positionAfterAndStretch } from './hotelViewTemplate';

/** The title line runs on from the title. */
const arrange = (windows: TemplateWindows) => positionAfterAndStretch(windows, 'title_txt', 'hdr_line');

export const HotelViewTalentsPromoWidget = () => {
    const { send } = useWebSocketContext();

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={hotelViewTemplateId('habbo_talents_promo')}
                bindings={{ go_button: { onPointerTap: () => requestTalentTrack(send, currentTalentTrack()) } }}
                arrange={arrange}
            />
        </Box>
    );
};
