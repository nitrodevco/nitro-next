/** A room network the hotel promotes (`RoomHopperNetworkWidget`); its button takes the user into it. */
import { goToRoomNetwork } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { hotelViewProperty, useConfigData } from '#base/context/system';
import { Box, TemplateWindow } from '#base/theme';

import { hotelViewTemplateId } from './hotelViewTemplate';

export const HotelViewRoomHopperNetworkWidget = () => {
    const { send } = useWebSocketContext();
    const config = useConfigData();
    const networkId = parseInt(hotelViewProperty(config, 'landing.view.roomhopper.network.id'), 10);

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id={hotelViewTemplateId('room_hopper_network')}
                bindings={{
                    bitmap: { asset: hotelViewProperty(config, 'landing.view.roomhopper.image.uri') },
                    button: { onPointerTap: () => goToRoomNetwork(send, Number.isNaN(networkId) ? 0 : networkId, false) },
                }}
            />
        </Box>
    );
};
