/**
 * Escapes `&`, `<` and `>` so plain text shows as typed in html markup. Chat bubbles escape only `<`
 * and `>` (`escapeChatMarkup`), as `HabboFreeFlowChat.fixHtml` does.
 */
export const escapeMarkup = (text: string): string => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
