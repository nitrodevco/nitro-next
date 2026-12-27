import { IRoomObjectEventHandler } from './IRoomObjectEventHandler';

/** A logic that carries state over from the logic it replaces on the same object. */
export interface IRoomObjectEventHandlerStateTransfer {
    transferStateFrom(handler: IRoomObjectEventHandler): void;
}
