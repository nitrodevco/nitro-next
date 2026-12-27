/**
 * Mounts the new user flow over everything while it runs: when `AuthenticationOK` suggested login
 * action 0 or 1 and the flow has not run yet this session (`isOnboardingRequired`). The toolbar is
 * hidden under it.
 *
 * Its bitmaps are two libraries'. Nothing else draws from `habbo-loader-ui`, so it is fetched when
 * needed and unloaded once the flow is over; `habbo-friend-bar-com` stays for the friend bar.
 */
import { useEffect, useState } from 'react';

import { ONBOARDING_ACTION_NAME_CHANGE, ONBOARDING_ACTION_ROOM_SELECT, useOnboardingActions, useOnboardingStore } from '#base/context/onboarding';
import { loadTemplateBundle, unloadAssetBundle } from '#base/utils';
import { OnboardingView } from '#base/views/onboarding/OnboardingView';

const WIDGET_LIBRARY = 'habbo-loader-ui';
const FLOW_LIBRARY = 'habbo-friend-bar-com';

export const OnboardingComponent = () => {
    const loginActions = useOnboardingStore(x => x.loginActions);
    const finished = useOnboardingStore(x => x.finished);
    const { startEditor } = useOnboardingActions();
    const [ bundleLoaded, setBundleLoaded ] = useState(false);
    const required = !finished && (loginActions.includes(ONBOARDING_ACTION_NAME_CHANGE) || loginActions.includes(ONBOARDING_ACTION_ROOM_SELECT));

    useEffect(() => {
        if (!required) return;

        let cancelled = false;

        void Promise.all([ loadTemplateBundle(WIDGET_LIBRARY), loadTemplateBundle(FLOW_LIBRARY) ]).then(() => {
            if (cancelled) return;

            startEditor();
            setBundleLoaded(true);
        });

        return () => {
            cancelled = true;
        };
    }, [ required, startEditor ]);

    useEffect(() => {
        if (finished && bundleLoaded) unloadAssetBundle(WIDGET_LIBRARY);
    }, [ finished, bundleLoaded ]);

    if (!required || !bundleLoaded) return null;

    return <OnboardingView />;
};
