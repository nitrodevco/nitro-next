/**
 * Calls `Core.purge()` on an interval, which makes the room content loader release the furni and pet
 * collections nothing has drawn with for a while (`RoomContentLoader.purge`); what is needed again
 * is downloaded again.
 *
 * Flash purged only past `softPurgeTriggerMegaBytes`, by a memory figure that counts bitmaps. A
 * browser has none (`performance.memory` is only the JavaScript heap, and a texture lives on the
 * GPU), so this runs Flash's own branch for a player without memory data: the interval doubles to
 * 120 seconds and it purges on every interval.
 */
export class PurgeTrigger {
    /** Flash's `frequencyMilliSeconds` default, doubled when there is no memory data. */
    private static FREQUENCY_MS: number = 60000 * 2;

    private static _timer: ReturnType<typeof setTimeout> | undefined = undefined;
    private static _purge: (() => void) | undefined = undefined;

    private static onInterval = (): void => {
        if (PurgeTrigger._timer === undefined) return;

        PurgeTrigger.trigger();

        PurgeTrigger._timer = setTimeout(PurgeTrigger.onInterval, PurgeTrigger.FREQUENCY_MS);
    };

    public static get isRunning(): boolean {
        return PurgeTrigger._timer !== undefined;
    }

    /** The first purge one interval from now, then one per interval. */
    public static start(purge: () => void): void {
        PurgeTrigger._purge = purge;

        if (PurgeTrigger._timer !== undefined) return;

        PurgeTrigger._timer = setTimeout(PurgeTrigger.onInterval, PurgeTrigger.FREQUENCY_MS);
    }

    public static stop(): void {
        if (PurgeTrigger._timer !== undefined) clearTimeout(PurgeTrigger._timer);

        PurgeTrigger._timer = undefined;
    }

    /** With no memory data the soft trigger is 0, so it always purges. */
    public static trigger(): void {
        PurgeTrigger._purge?.();
    }
}
