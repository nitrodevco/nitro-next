/**
 * `performance.now()` for countdowns, refreshed every second, since reading the time during render
 * is impure.
 */
import { useClock } from './useClock';

export const useSecondsClock = () => useClock('monotonic', 1000);
