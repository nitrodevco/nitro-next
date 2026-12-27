/**
 * The reception's invitation to read the Habbo Way (`HabboWayPromoWidget`), with the community goal's
 * total score under the picture: `00000000` until an answer comes.
 *
 * Not ported: the Habbo Way help window, so `go_button` does nothing.
 */
import { useSystemStore } from '#base/context/system';
import { Box, TemplateWindow } from '#base/theme';

import { hotelViewTemplateId } from './hotelViewTemplate';

const COUNTER_DIGITS = 8;

export const HotelViewHabboWayPromoWidget = () => {
    const score = useSystemStore(x => x.hotelViewCommunityGoal?.communityTotalScore ?? 0);

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={hotelViewTemplateId('habbo_way_promo')}
                bindings={{ counter_txt: { caption: String(score).padStart(COUNTER_DIGITS, '0') } }}
            />
        </Box>
    );
};
