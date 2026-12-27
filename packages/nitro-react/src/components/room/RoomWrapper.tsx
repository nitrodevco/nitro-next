/** The room's mount in `MainView`: renders `RoomContainer`, which shows the room once it is initialized. */
import { RoomContainer } from './RoomContainer';

// The first `NavigatorSettings` decides which room to open on launch (`registerNavigatorHandlers`):
// `forward.type` / `forward.id`.
export const RoomWrapper = () => <RoomContainer />;
