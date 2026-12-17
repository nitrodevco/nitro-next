/**
 * What takes the user's own keyboard for wired's on-screen one - the focus and key events of build 140's
 * `UnknownClass_3ae1e1`, whose `keyboard_focus` field holds the keyboard whenever no other field does.
 *
 * Here that field is an unseen element of its own: it takes the DOM focus the room chat's field holds while
 * nobody types in it, and while it has it every key is the keyboard's. T hands the focus to the chat field,
 * which gives it back once the line is sent.
 */
import type { IWiredUi } from '@nitrodevco/nitro-packets';

import { WIRED_KEY_CHAT } from './wiredKeyboardKeys';
import { wiredKeyForPress } from './wiredKeyboardLayout';
import { WiredKeyPresses } from './WiredKeyPresses';

const ENTER = 13;
const REPEAT_TICK_MS = 10;

export interface WiredKeyboardInputOptions {
    ui: Pick<IWiredUi, 'keys' | 'bindWasdToArrows' | 'repeatTriggerWhenPressed'>;
    /** The keys on screen. */
    shown: readonly number[];
    keyboardLayout: number;
    sendInput: (input: string) => void;
    /** The shown keys that look pressed have changed. */
    onPressed: (codes: number[]) => void;
    /** Moves the typing to the room's chat field, if there is one to type in. */
    focusChat: () => void;
}

/** The open keyboards, the one that last took the focus at the end: it has the keyboard when nothing else does. */
const open: WiredKeyboardInput[] = [];

export class WiredKeyboardInput {
    private readonly _presses: WiredKeyPresses;
    private _keyboardLayout: number;
    private _element: HTMLElement | null = null;
    private _repeat: ReturnType<typeof setInterval> | undefined;
    /** T is down: the chat gets the focus as it comes up. */
    private _chatKeyDown = false;
    private _askedForChat = false;
    /** The chat's field while it has the focus because T gave it. */
    private _chatField: EventTarget | null = null;

    constructor(private readonly _options: WiredKeyboardInputOptions) {
        this._keyboardLayout = _options.keyboardLayout;
        this._presses = new WiredKeyPresses(_options.ui, _options.sendInput);
    }

    private get isFocused(): boolean {
        return !!this._element && (document.activeElement === this._element);
    }

    /** Listens until the function returned is called, and takes the keyboard. */
    public attach(): () => void {
        const element = document.createElement('div');

        element.tabIndex = -1;
        Object.assign(element.style, { position: 'fixed', left: '0', top: '0', width: '1px', height: '1px', opacity: '0', outline: 'none', pointerEvents: 'none' });
        element.addEventListener('blur', this.onBlur);
        document.body.appendChild(element);
        this._element = element;

        window.addEventListener('keydown', this.onKeyDown, true);
        window.addEventListener('keyup', this.onKeyUp, true);
        window.addEventListener('pointerdown', this.onPointerDown, true);
        window.addEventListener('pointerup', this.releaseMouse);
        document.documentElement.addEventListener('mouseleave', this.releaseMouse);
        document.addEventListener('mousedown', this.keepFocusOnCanvas, true);
        document.addEventListener('focusout', this.onFocusOut);
        this.takeFocus();

        return () => {
            const index = open.indexOf(this);

            if (index >= 0) open.splice(index, 1);

            window.removeEventListener('keydown', this.onKeyDown, true);
            window.removeEventListener('keyup', this.onKeyUp, true);
            window.removeEventListener('pointerdown', this.onPointerDown, true);
            window.removeEventListener('pointerup', this.releaseMouse);
            document.documentElement.removeEventListener('mouseleave', this.releaseMouse);
            document.removeEventListener('mousedown', this.keepFocusOnCanvas, true);
            document.removeEventListener('focusout', this.onFocusOut);
            clearInterval(this._repeat);
            this._repeat = undefined;
            this._presses.releaseAll();
            this._element = null;
            element.removeEventListener('blur', this.onBlur);
            // Blurred before it goes, so the field that holds a free keyboard hears of it.
            element.blur();
            element.remove();
        };
    }

    /** `unk_fb8ed4`: the keyboard is this window's again, and whenever another field leaves it. */
    public takeFocus(): void {
        const index = open.indexOf(this);

        if (index >= 0) open.splice(index, 1);

        open.push(this);
        this.forgetChat();
        this._element?.focus({ preventScroll: true });
    }

    /** `unk_cd62ed`: the account's keyboard layout was changed. */
    public setKeyboardLayout(keyboardLayout: number): void {
        if (keyboardLayout === this._keyboardLayout) return;

        this._keyboardLayout = keyboardLayout;
        this.releaseAll();
    }

    /** A key on screen pressed with the mouse. */
    public pressKey(code: number): void {
        this.takeFocus();
        this._presses.press(code, false, performance.now());
        this.refresh();
    }

    public releaseKey(code: number): void {
        this._presses.release(code, false);
        this.refresh();
    }

    private readonly onKeyDown = (event: KeyboardEvent): void => {
        if (!this.isFocused) {
            this.releaseAll();

            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
        // The chat was asked for but could not take the focus (none is shown, or it is locked).
        this._askedForChat = false;

        if (event.keyCode === WIRED_KEY_CHAT) {
            this.releaseAll();
            this._chatKeyDown = true;

            return;
        }

        const code = wiredKeyForPress(this._options.ui, this._options.shown, event.keyCode, this._keyboardLayout);

        if (code === undefined) return;

        this._presses.press(code, true, performance.now());
        this.refresh();
    };

    private readonly onKeyUp = (event: KeyboardEvent): void => {
        const focused = this.isFocused;

        if (focused) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }

        if (event.keyCode === WIRED_KEY_CHAT) {
            const asks = this._chatKeyDown && focused;

            this._chatKeyDown = false;

            if (asks) {
                this._askedForChat = true;
                this._options.focusChat();

                return;
            }
        }

        // The line typed in the chat after a T went out: back to the keys.
        if ((event.keyCode === ENTER) && this._chatField && (document.activeElement === this._chatField)) {
            this.takeFocus();

            return;
        }

        const code = wiredKeyForPress(this._options.ui, this._options.shown, event.keyCode, this._keyboardLayout);

        if (code === undefined) return;

        this._presses.release(code, true);
        this.refresh();
    };

    /** A press in the chat's field keeps the typing there; one elsewhere takes it from the field anyway. */
    private readonly onPointerDown = (): void => this.forgetChat();

    private readonly onBlur = (event: FocusEvent): void => {
        this._chatField = this._askedForChat ? event.relatedTarget : null;
        this._askedForChat = false;
        this._chatKeyDown = false;
        this.releaseAll();
    };

    /** Another field let the keyboard go and nothing took it. */
    private readonly onFocusOut = (event: FocusEvent): void => {
        if (event.relatedTarget || (event.target === this._element)) return;

        queueMicrotask(() => {
            const active = document.activeElement;

            if ((open.at(-1) === this) && (!active || (active === document.body))) this.takeFocus();
        });
    };

    /** A press on the canvas would take the focus off the page's elements; what it hits decides instead. */
    private readonly keepFocusOnCanvas = (event: MouseEvent): void => {
        if (this.isFocused && (event.target instanceof HTMLCanvasElement)) event.preventDefault();
    };

    private readonly releaseMouse = (): void => {
        if (!this._presses.isHolding) return;

        this._presses.releaseMouse();
        this.refresh();
    };

    private forgetChat(): void {
        this._chatField = null;
        this._askedForChat = false;
        this._chatKeyDown = false;
    }

    private releaseAll(): void {
        if (!this._presses.isHolding) return;

        this._presses.releaseAll();
        this.refresh();
    }

    /** Draws the held keys, and repeats the last of them for as long as one is held. */
    private refresh(): void {
        this._options.onPressed(this._presses.pressedAmong(this._options.shown));

        if (!this._presses.isHolding) {
            clearInterval(this._repeat);
            this._repeat = undefined;
        } else if (this._options.ui.repeatTriggerWhenPressed && (this._repeat === undefined)) {
            this._repeat = setInterval(this.onRepeat, REPEAT_TICK_MS);
        }
    }

    private readonly onRepeat = (): void => {
        if (this.isFocused) this._presses.repeat(performance.now());
        else this.releaseAll();
    };
}
