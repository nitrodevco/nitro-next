/**
 * Not in Flash. Adds what a plugin's data windows bring (module windows, me menu entries, toolbar
 * icons) and the link that opens one, `window/<plugin key>/<name>`. Registered under the plugin's
 * key, as a module's are, so the extension inspector lists them by owner.
 */
import { getDataWindows, loadDataWindowFiles, subscribeDataWindows } from '#base/client-modules/templates/dataWindows';
import { clientModulesStore } from '#base/context/client-modules';

/** To take away before adding the next. */
let added: { windows: string[]; meMenu: string[]; toolbar: string[] } = { windows: [], meMenu: [], toolbar: [] };

/** False when there is none. */
export const openDataWindow = (id: string) => {
    const window = getDataWindows().get(id);

    if (!window) return false;

    clientModulesStore.getState().openWindow(window.templateId);

    return true;
};

const sync = () => {
    const store = clientModulesStore.getState();
    const windows = [ ...getDataWindows().values() ];
    const keep = new Set(windows.map(window => window.templateId));

    added.windows.filter(key => !keep.has(key)).forEach(key => store.removeWindow(key));
    added.meMenu.forEach(key => store.removeMeMenuItem(key));
    added.toolbar.forEach(key => store.removeToolbarItem(key));
    added = { windows: [], meMenu: [], toolbar: [] };

    for (const window of windows) {
        const key = window.templateId;
        const open = () => store.openWindow(key);

        store.addWindow({ moduleKey: window.owner, key, template: key });
        added.windows.push(key);

        window.entries.forEach((entry, index) => {
            const entryKey = `${key}-entry${index}`;

            if (entry.where === 'memenu') {
                store.addMeMenuItem({ moduleKey: window.owner, key: entryKey, caption: entry.caption ?? window.title, onClick: open });
                added.meMenu.push(entryKey);
            } else if (entry.icon) {
                store.addToolbarItem({ moduleKey: window.owner, key: entryKey, icon: entry.icon, tooltip: entry.tooltip ?? window.title, onClick: open });
                added.toolbar.push(entryKey);
            }
        });
    }
};

let subscribed = false;

/** The preview host's drafts are added and removed the same way as they change. */
export const loadDataWindows = async (value: unknown) => {
    if (!subscribed) {
        subscribed = true;
        subscribeDataWindows(sync);
    }

    await loadDataWindowFiles(value);
};
