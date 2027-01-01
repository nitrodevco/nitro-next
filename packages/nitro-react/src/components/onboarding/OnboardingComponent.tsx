/**
 * Mounts the new user flow over everything while it runs: when `AuthenticationOK` suggested login
 * action 0 or 1 and the flow has not run yet this session (`isOnboardingRequired`). The toolbar is
 * hidden under it.
 */
import { useEffect } from 'react';

import { ONBOARDING_ACTION_NAME_CHANGE, ONBOARDING_ACTION_ROOM_SELECT, useOnboardingActions, useOnboardingStore } from '#base/context/onboarding';
import { OnboardingView } from '#base/views/onboarding/OnboardingView';

import { useOnboardingBundles } from './useOnboardingBundles';

export const OnboardingComponent = () => {
    const loginActions = useOnboardingStore(x => x.loginActions);
    const finished = useOnboardingStore(x => x.finished);
    const { startEditor } = useOnboardingActions();
    const loaded = useOnboardingBundles(!finished && (loginActions.includes(ONBOARDING_ACTION_NAME_CHANGE) || loginActions.includes(ONBOARDING_ACTION_ROOM_SELECT)));

    useEffect(() => {
        if (loaded) startEditor();
    }, [ loaded, startEditor ]);

    return loaded ? <OnboardingView /> : null;
};
