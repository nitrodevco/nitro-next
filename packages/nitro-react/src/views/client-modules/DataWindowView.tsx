/**
 * Not Flash's: a plugin's window defined as data (`client-modules/templates/dataWindows.ts`), drawn
 * from its template. It opens centred. Each button its file names closes the window, opens an
 * in-client link, or shows its page and hides the other buttons' pages (tabs).
 */
import { TemplateBindings } from '@nitrodevco/nitro-theme';
import { useMemo, useState, useSyncExternalStore } from 'react';

import { dataWindowOf, subscribeDataWindows } from '#base/client-modules/templates/dataWindows';
import { openClientLink } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { TemplateWindow } from '#base/theme';

export interface DataWindowViewProps {
    templateId: string;
    close: () => void;
}

export const DataWindowView = ({ templateId, close }: DataWindowViewProps) => {
    const window = useSyncExternalStore(subscribeDataWindows, () => dataWindowOf(templateId));
    const { send } = useWebSocketContext();
    const buttons = window?.buttons;
    // The page shown: the first one named until a button is clicked.
    const pages = useMemo(() => [ ...new Set(Object.values(buttons ?? {}).flatMap(action => (action.show ? [ action.show ] : []))) ], [ buttons ]);
    const [ picked, setPicked ] = useState<string | null>(null);
    const shown = (picked && pages.includes(picked)) ? picked : (pages[0] ?? null);
    const bindings = useMemo(() => {
        const list: TemplateBindings = {};

        for (const page of pages) list[page] = { visible: page === shown };

        for (const [ name, action ] of Object.entries(buttons ?? {})) {
            // A link with the `event:` prefix, as a habbo page or notice writes it, or without.
            const link = action.link?.replace(/^event:/, '');

            list[name] = action.show
                ? { selected: action.show === shown, onPointerTap: () => setPicked(action.show!) }
                : { onPointerTap: () => (action.close ? close() : link && openClientLink(send, link)) };
        }

        return list;
    }, [ buttons, pages, shown, close, send ]);
    const frame = useMemo(() => ({ id: `data-window-${templateId}`, centered: true, onClose: close }), [ templateId, close ]);

    if (!window) return null;

    return (
        <TemplateWindow
            id={templateId}
            bindings={bindings}
            frame={frame}
        />
    );
};
