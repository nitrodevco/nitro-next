/** Reads a cinematic operation's numbers. */
import type { IWiredCinematicOperation } from '@nitrodevco/nitro-packets';

/** 0 for one the server left out. */
export const cinematicNumber = (operation: IWiredCinematicOperation, index: number): number => operation.params[index] ?? 0;

/** True for 1 and nothing else. */
export const cinematicFlag = (operation: IWiredCinematicOperation, index: number): boolean => cinematicNumber(operation, index) === 1;
