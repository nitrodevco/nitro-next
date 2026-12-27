/** The reception's note on Habbo's moderation (`HabboModerationPromoWidget`), all of it layout texts. */
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

import { hotelViewTemplateId, positionAfterAndStretch } from './hotelViewTemplate';

/** The title line runs on from the title. */
const arrange = (windows: TemplateWindows) => positionAfterAndStretch(windows, 'title_txt', 'hdr_line');

export const HotelViewModerationPromoWidget = () => (
    <Box layout={{ flexShrink: 0 }}>
        <TemplateWindow
            id={hotelViewTemplateId('habbo_moderation_promo')}
            arrange={arrange}
        />
    </Box>
);
