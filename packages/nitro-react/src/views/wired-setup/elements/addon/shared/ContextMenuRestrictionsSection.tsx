/**
 * Who a context menu button is for (build 140's `UnknownWiredUIPreset_458af3`): floor and wall furni,
 * or for a users' button which users, pets and bots.
 */
import { CONTEXT_MENU_PET_RESTRICTIONS, CONTEXT_MENU_USER_RESTRICTIONS, type ContextMenuAddonForm, isContextMenuForUsers, type WiredElementViewProps } from '#base/wired';

import { WiredCheckboxGroup } from '../../../kit/WiredCheckboxGroup';
import { WiredDropdown } from '../../../kit/WiredDropdown';
import { WiredSection } from '../../../kit/WiredSection';

const USER_OPTIONS = CONTEXT_MENU_USER_RESTRICTIONS.map(({ id, key }) => ({ id, label: `\${wiredfurni.context_menu.restrictions.user.${key}}` }));
const PET_OPTIONS = CONTEXT_MENU_PET_RESTRICTIONS.map(({ id, key }) => ({ id, label: `\${wiredfurni.context_menu.restrictions.pet.${key}}` }));

type RestrictionFlag = 'floorFurni' | 'wallFurni' | 'users' | 'pets' | 'bots';

const FURNI_FLAGS: RestrictionFlag[] = [ 'floorFurni', 'wallFurni' ];
const USER_FLAGS: RestrictionFlag[] = [ 'users', 'pets', 'bots' ];

export const ContextMenuRestrictionsSection = ({ form, setForm }: Pick<WiredElementViewProps<ContextMenuAddonForm>, 'form' | 'setForm'>) => {
    const forUsers = isContextMenuForUsers(form);
    const flags = forUsers ? USER_FLAGS : FURNI_FLAGS;

    const options = forUsers
        ? [
                {
                    label: '${wiredfurni.context_menu.restrictions.user}',
                    selected: form.users,
                    extra: (
                        <WiredDropdown
                            options={USER_OPTIONS}
                            selected={form.userRestriction}
                            onSelect={userRestriction => setForm({ userRestriction })}
                        />
                    ),
                },
                {
                    label: '${wiredfurni.context_menu.restrictions.pet}',
                    selected: form.pets,
                    extra: (
                        <WiredDropdown
                            options={PET_OPTIONS}
                            selected={form.petRestriction}
                            onSelect={petRestriction => setForm({ petRestriction })}
                        />
                    ),
                },
                { label: '${wiredfurni.context_menu.restrictions.bot}', selected: form.bots },
            ]
        : [
                { label: '${wiredfurni.context_menu.restrictions.floor}', selected: form.floorFurni },
                { label: '${wiredfurni.context_menu.restrictions.wall}', selected: form.wallFurni },
            ];

    return (
        <WiredSection title={forUsers ? '${wiredfurni.context_menu.restrictions.users}' : '${wiredfurni.context_menu.restrictions.furni}'}>
            <WiredCheckboxGroup
                options={options}
                onToggle={(index, selected) => setForm({ [flags[index]]: selected })}
            />
        </WiredSection>
    );
};
