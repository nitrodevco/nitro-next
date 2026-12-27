import { useRoomIsSpectating } from '#base/context/room';
import { useViewportSize } from '#base/hooks';
import { RoomSpectatorModeView } from '#base/views/room-widgets/spectator/RoomSpectatorModeView';

/** The frame over a spectated room. The room view fills the client, so the frame is the viewport's size. */
export const RoomSpectatorModeWidget = () => {
    const isSpectating = useRoomIsSpectating();
    const { width, height } = useViewportSize();

    if (!isSpectating) return null;

    return (
        <RoomSpectatorModeView
            width={width}
            height={height}
        />
    );
};
