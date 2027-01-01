import { useEffect, useState } from 'react';

import { loadTemplateBundle, unloadAssetBundle } from '#base/utils';

const WIDGET_LIBRARY = 'habbo-loader-ui';
const FLOW_LIBRARY = 'habbo-friend-bar-com';

/**
 * True once the two libraries the full-screen flows draw from are loaded, while `required`. Nothing
 * else draws from `habbo-loader-ui`, so it is unloaded afterwards; `habbo-friend-bar-com` stays for
 * the friend bar.
 */
export const useOnboardingBundles = (required: boolean): boolean => {
    const [ loaded, setLoaded ] = useState(false);

    useEffect(() => {
        if (!required) return;

        let current = true;
        let arrived = false;

        void Promise.all([ loadTemplateBundle(WIDGET_LIBRARY), loadTemplateBundle(FLOW_LIBRARY) ]).then(() => {
            if (!current) return;

            arrived = true;
            setLoaded(true);
        });

        return () => {
            current = false;

            if (!arrived) return;

            setLoaded(false);
            unloadAssetBundle(WIDGET_LIBRARY);
        };
    }, [ required ]);

    return required && loaded;
};
