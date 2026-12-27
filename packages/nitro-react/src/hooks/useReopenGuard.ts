/**
 * A popup that closes on any press outside it closes on the press that starts a tap on its own
 * button, and the tap would open it again. The popup calls `markClosed`; the button asks
 * `justClosed` and leaves it shut within 250ms.
 */
import { useMemo, useRef } from 'react';

const REOPEN_GUARD_MS = 250;

export const useReopenGuard = () => {
    const closedAt = useRef(0);

    return useMemo(() => ({
        markClosed: () => {
            closedAt.current = Date.now();
        },
        justClosed: () => (Date.now() - closedAt.current) < REOPEN_GUARD_MS,
    }), []);
};
