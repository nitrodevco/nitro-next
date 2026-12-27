/**
 * Mounts the new user flow over everything while it runs - `HabboLandingView.onAvatarRendererReady`:
 * the flow is shown when `AuthenticationOK` suggested login action 0 or 1 and has not run yet this
 * session (`isOnboardingRequired`), and the toolbar is hidden under it (`activate`). Its bitmaps are
 * two libraries': `habbo-loader-ui`'s, which nothing else draws from, fetched when it is needed and
 * let go of once the flow is over, as the loading screen's are, and `habbo-friend-bar-com`'s, which
 * stays for the friend bar.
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
