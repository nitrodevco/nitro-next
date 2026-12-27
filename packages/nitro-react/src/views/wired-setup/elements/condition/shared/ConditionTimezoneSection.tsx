/** The time zone section of the time and date conditions, hidden while there is only one zone to choose. */
import { isTimezoneSectionVisible, TimezoneConditionForm } from '#base/wired';

import { WiredDropdown } from '../../../kit/WiredDropdown';
import { WiredSection } from '../../../kit/WiredSection';

export interface ConditionTimezoneSectionProps {
    form: TimezoneConditionForm;
    onSelect: (timezoneId: number) => void;
}

export const ConditionTimezoneSection = ({ form, onSelect }: ConditionTimezoneSectionProps) => (
    <WiredSection
        title="${wiredfurni.params.time.timezone_selection}"
        visible={isTimezoneSectionVisible(form)}
    >
        <WiredDropdown
            options={form.timezones.map((timezone, id) => ({ id, label: timezone }))}
            selected={form.timezoneId}
            onSelect={onSelect}
            caption="${wiredfurni.tooltip.timezone}"
        />
    </WiredSection>
);
