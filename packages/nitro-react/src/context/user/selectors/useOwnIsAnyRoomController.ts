import { ClientGates } from '../gates';
import { useClientGate } from './useClientGate';

export const useOwnIsAnyRoomController = () => useClientGate(ClientGates.AnyRoomController);
