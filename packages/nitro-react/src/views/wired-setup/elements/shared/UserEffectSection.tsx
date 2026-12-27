/** The "give effect" action's and "wears effect" condition's section: the effects the box came with. */
import { userEffectOptions, type WiredTriggerable } from '#base/wired';

import { WiredDropdown } from '../../kit/WiredDropdown';
import { WiredSection } from '../../kit/WiredSection';

export interface UserEffectSectionProps {
    triggerable: WiredTriggerable;
    selected: number;
    onSelect: (selected: number) => void;
}

export const UserEffectSection = ({ triggerable, selected, onSelect }: UserEffectSectionProps) => (
    <WiredSection title="${wiredfurni.params.user_effect.selection}">
        <WiredDropdown
            options={userEffectOptions(triggerable)}
            selected={selected}
            onSelect={onSelect}
            caption="${wiredfurni.params.user_effect.selection}"
        />
    </WiredSection>
);
