/** The user type radio two boxes share: habbo, pet and bot. */
import { WiredRadioGroup, WiredRadioOption } from '../../kit/WiredRadioGroup';
import { WiredSection } from '../../kit/WiredSection';

/** The radio's ids, in order. */
const USER_TYPE_OPTIONS: WiredRadioOption[] = [ 1, 2, 4 ].map(id => ({ id, label: `\${wiredfurni.params.usertype.${id}}` }));

export interface UserTypeSectionProps {
    selected: number;
    onSelect: (userType: number) => void;
}

export const UserTypeSection = ({ selected, onSelect }: UserTypeSectionProps) => (
    <WiredSection title="${wiredfurni.params.usertype}">
        <WiredRadioGroup
            options={USER_TYPE_OPTIONS}
            selected={selected}
            onSelect={onSelect}
        />
    </WiredSection>
);
