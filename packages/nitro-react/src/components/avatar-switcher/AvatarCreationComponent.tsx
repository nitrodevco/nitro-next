/** Mounts the full-screen avatar creation over everything while the switcher is making one there. */
import { useEffect } from 'react';

import { useOnboardingActions } from '#base/context/onboarding';
import { useUserStore } from '#base/context/user';
import { AvatarCreationView } from '#base/views/avatar-switcher/AvatarCreationView';

import { useOnboardingBundles } from '../onboarding/useOnboardingBundles';

export const AvatarCreationComponent = () => {
    const loaded = useOnboardingBundles(useUserStore(x => x.avatarSwitcher.creation === 'fullScreen'));
    const { startEditor, dropEditor } = useOnboardingActions();

    useEffect(() => {
        if (!loaded) return;

        startEditor();

        return dropEditor;
    }, [ loaded, startEditor, dropEditor ]);

    return loaded ? <AvatarCreationView /> : null;
};
