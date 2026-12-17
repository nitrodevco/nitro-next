/**
 * The one section, with its one checkbox, of build 140's boxes about a wired UI furni's window:
 * showing it, closing it and whether it is open.
 */
import { WiredCheckboxGroup } from '../../kit/WiredCheckboxGroup';
import { WiredSection } from '../../kit/WiredSection';

export interface WiredUiOptionSectionProps {
    /** A `${key}`, as the label is. */
    title: string;
    label: string;
    /** `SectionParam.COLLAPSED`: it can be folded, and starts that way. */
    collapsed?: boolean;
    selected: boolean;
    onToggle: (selected: boolean) => void;
}

export const WiredUiOptionSection = ({ title, label, collapsed = false, selected, onToggle }: WiredUiOptionSectionProps) => (
    <WiredSection
        title={title}
        collapsible={collapsed}
        defaultCollapsed={collapsed}
    >
        <WiredCheckboxGroup
            options={[ { label, selected } ]}
            onToggle={(_, ticked) => onToggle(ticked)}
        />
    </WiredSection>
);
