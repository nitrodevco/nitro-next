/**
 * The keys held down on wired's on-screen keyboard, with the mouse or on the user's own keyboard, and the
 * inputs they send - the press and repeat half of build 140's `UnknownClass_3ae1e1` with the held state of
 * its keys (`UnknownClass_133dd9`). No timer of its own: whoever owns it calls `repeat` while `isHolding`.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';

import { wiredKeyInput } from './wiredKeyboardKeys';
import { boundWiredKey, hasWiredKey } from './wiredKeyboardLayout';

/** How long a key is held before it repeats, and how often it does then. */
const FIRST_REPEAT_MS = 500;
const REPEAT_MS = 100;

type Keyboard = Pick<IWiredUi, 'keys' | 'bindWasdToArrows' | 'repeatTriggerWhenPressed'>;

interface HeldKey {
    code: number;
    byMouse: boolean;
    byKeyboard: boolean;
    nextRepeat: number;
}

export class WiredKeyPresses {
    /** In the order they went down: only the last one repeats. */
    private _held: HeldKey[] = [];

    constructor(private readonly _ui: Keyboard, private readonly _sendInput: (input: string) => void) {}

    public get isHolding(): boolean {
        return this._held.length > 0;
    }

    /** The shown keys that look pressed: the held ones, and those that stand for the same key. */
    public pressedAmong(shown: readonly number[]): number[] {
        const held = new Set(this._held.map(key => boundWiredKey(this._ui, key.code)));

        return shown.filter(code => held.has(boundWiredKey(this._ui, code)));
    }

    /** Sends the key's input unless it was held already; a key the keyboard does not answer to does nothing. */
    public press(code: number, byKeyboard: boolean, now: number): void {
        if (!hasWiredKey(this._ui, code)) return;

        const held = this._held.find(key => key.code === code);

        if (held) {
            if (byKeyboard) held.byKeyboard = true;
            else held.byMouse = true;

            return;
        }

        this._held.push({ code, byMouse: !byKeyboard, byKeyboard, nextRepeat: now + FIRST_REPEAT_MS });
        this.send(code);
    }

    public release(code: number, byKeyboard: boolean): void {
        const held = this._held.find(key => key.code === code);

        if (!held) return;

        if (byKeyboard) held.byKeyboard = false;
        else held.byMouse = false;

        if (!held.byKeyboard && !held.byMouse) this._held = this._held.filter(key => key !== held);
    }

    /** The mouse button went up, or the pointer left: every key it held. */
    public releaseMouse(): void {
        for (const { code } of [ ...this._held ]) this.release(code, false);
    }

    public releaseAll(): void {
        this._held = [];
    }

    public repeat(now: number): void {
        const last = this._held.at(-1);

        if (!this._ui.repeatTriggerWhenPressed || !last || (now < last.nextRepeat)) return;

        last.nextRepeat = now + REPEAT_MS;
        this.send(last.code);
    }

    private send(code: number): void {
        const input = wiredKeyInput(boundWiredKey(this._ui, code));

        if (input !== null) this._sendInput(input);
    }
}
