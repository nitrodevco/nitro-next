/**
 * The right-click menu of a text field, as Flash Player gave selectable `TextField`s (Cut, Copy,
 * Paste, Delete, Select All, always in English), drawn in an HTML popover at the pointer as Habbo's
 * JavaScript client does.
 *
 * The field is `TextInput`'s hidden native input. It keeps the keyboard while the menu is up, so
 * caret and selection stay; the menu reads its keys first.
 */

const MENU_CLASS = 'text-context-menu';

/** Habbo's own sheet; `.active` is its focused button. */
const MENU_STYLE = `
.${MENU_CLASS} { position: fixed; inset: auto; margin: 0; min-width: 154px; max-width: 100vw; max-height: 100vh; box-sizing: border-box; overflow: auto; padding: 3px 0; border: 1px solid #ccc; border-radius: 4px; background: #f7f7f7; color: #141414; box-shadow: 0 2px 6px #0005; }
.${MENU_CLASS} button { display: block; width: 100%; padding: 4px 14px; border: 0; background: transparent; color: inherit; font: 12px system-ui, sans-serif; text-align: start; }
.${MENU_CLASS} button:disabled { color: #767676; }
.${MENU_CLASS} button:enabled:hover, .${MENU_CLASS} button.active { background: #dce8f8; }
`;

/** On a Mac, Ctrl + left press is a right click. */
const IS_MAC = (typeof navigator !== 'undefined') && /^Mac/u.test(navigator.platform);

/** The press a `contextmenu` event comes with. */
export const isContextMenuPress = (event: { button: number; ctrlKey: boolean }): boolean => (event.button === 2) || (IS_MAC && (event.button === 0) && event.ctrlKey);

export interface TextContextMenuField {
    input: HTMLInputElement | HTMLTextAreaElement;
    password: boolean;
    /** The browser's clipboard prompt takes the window's focus. */
    focus: () => void;
}

let styleSheet: HTMLStyleElement | undefined;

const addStyleSheet = () => {
    if (styleSheet?.isConnected) return;

    styleSheet = document.createElement('style');
    styleSheet.textContent = MENU_STYLE;
    document.head.append(styleSheet);
};

/**
 * Kept inside the page; returns the close function, or `undefined` without popover support. An item
 * runs once, and only while the field still holds the same text and selection.
 */
export const openTextContextMenu = (event: MouseEvent, { input, password, focus }: TextContextMenuField): (() => void) | undefined => {
    const menu = document.createElement('div');

    if (typeof menu.showPopover !== 'function') return undefined;

    addStyleSheet();

    menu.className = MENU_CLASS;
    menu.popover = 'auto';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', 'Text editing');

    // Missing on an insecure page.
    const clipboard = navigator.clipboard as Clipboard | undefined;
    const text = input.value;
    const start = input.selectionStart ?? 0;
    const end = input.selectionEnd ?? start;
    const editable = !input.readOnly;
    const hasSelection = (end !== start);
    const copies = hasSelection && !password && !!clipboard;
    const buttons: HTMLButtonElement[] = [];
    let active = -1;

    const close = () => {
        if (menu.matches(':popover-open')) menu.hidePopover();
    };

    const isUnchanged = () => {
        const focused = document.activeElement;

        return input.isConnected && ((focused === input) || !focused || (focused === document.body)) && (input.value === text) && (input.selectionStart === start) && (input.selectionEnd === end);
    };

    // Through the browser's editing, so the length limit holds and Ctrl+Z undoes it.
    const replaceSelection = (replacement: string) => {
        if (!isUnchanged()) return;

        focus();

        if (replacement) document.execCommand('insertText', false, replacement);
        else document.execCommand('delete');
    };

    const copySelection = () => clipboard?.writeText(text.slice(start, end));

    const addItem = (label: string, enabled: boolean, run: () => Promise<void> | void) => {
        const button = document.createElement('button');

        button.type = 'button';
        button.setAttribute('role', 'menuitem');
        button.textContent = label;
        button.disabled = !enabled;
        button.tabIndex = -1;
        button.addEventListener('click', () => {
            close();

            if (!isUnchanged()) return;

            // A blocked clipboard leaves the field as is.
            void Promise.resolve(run()).catch(() => undefined);
        });

        menu.append(button);

        if (enabled) buttons.push(button);
    };

    addItem('Cut', editable && copies, async () => {
        await copySelection();
        replaceSelection('');
    });
    addItem('Copy', copies, () => copySelection());
    addItem('Paste', editable && !!clipboard, async () => {
        const pasted = await clipboard?.readText();

        if (pasted) replaceSelection(pasted);
    });
    addItem('Delete', editable && hasSelection, () => replaceSelection(''));
    addItem('Select All', text.length > 0, () => {
        focus();
        input.setSelectionRange(0, text.length);
    });

    const activate = (index: number) => {
        buttons[active]?.classList.remove('active');
        active = index;
        buttons[active]?.classList.add('active');
    };

    const onKeyDown = (key: KeyboardEvent) => {
        key.preventDefault();
        key.stopPropagation();

        switch (key.key) {
            case 'ArrowDown':
                activate((active + 1) % buttons.length);

                return;
            case 'ArrowUp':
                activate((active + buttons.length - 1) % buttons.length);

                return;
            case 'Home':
                activate(0);

                return;
            case 'End':
                activate(buttons.length - 1);

                return;
            case 'Enter':
            case ' ':
                buttons[active]?.click();

                return;
            case 'Escape':
                close();
        }
    };

    menu.addEventListener('contextmenu', menuEvent => menuEvent.preventDefault());
    // So the menu takes no focus and the press is not outside the field (`useOutsideClick`).
    menu.addEventListener('mousedown', press => press.preventDefault());
    menu.addEventListener('pointerdown', press => press.stopPropagation());
    menu.addEventListener('toggle', () => {
        if (menu.matches(':popover-open')) return;

        document.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('blur', close);
        input.removeEventListener('blur', close);
        menu.remove();
    });
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('blur', close);
    input.addEventListener('blur', close);

    document.body.append(menu);
    menu.showPopover();
    menu.style.left = `${Math.max(0, Math.min(event.clientX, document.documentElement.clientWidth - menu.offsetWidth))}px`;
    menu.style.top = `${Math.max(0, Math.min(event.clientY, document.documentElement.clientHeight - menu.offsetHeight))}px`;
    activate(0);

    return close;
};
