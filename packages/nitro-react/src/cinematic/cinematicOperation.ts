/** Reading a cinematic operation's numbers as build 140's `UnknownClass_e7d8b8` does. */
import type { IWiredCinematicOperation } from '@nitrodevco/nitro-packets';

/** `getInt`: 0 for one the server left out. */
export const cinematicNumber = (operation: IWiredCinematicOperation, index: number): number => operation.params[index] ?? 0;

/** `getBoolean`: 1 and nothing else. */
export const cinematicFlag = (operation: IWiredCinematicOperation, index: number): boolean => cinematicNumber(operation, index) === 1;
