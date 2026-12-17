/**
 * The `user_effect.selection` section of build 140's "give effect" action and "wears effect"
 * condition: the effects the box came with.
 */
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
