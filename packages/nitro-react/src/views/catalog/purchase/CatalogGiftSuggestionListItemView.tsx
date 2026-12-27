import { Region, ThemeText } from '#base/theme';

const COLOR_EVEN = '#eeeeee';
const COLOR_ODD = '#ffffff';
const COLOR_HIGHLIGHT = '#ccd1da';
/** The width of `suggestion_list_item_new`; its `name_text` is one less. */
const ROW_WIDTH = 262;

export interface CatalogGiftSuggestionListItemViewProps {
    /** The friend's name as markup, the typed part in `<b>`. */
    markup: string;
    index: number;
    highlighted: boolean;
    onHover?: () => void;
    /** None for a row that is only read, which then takes no pointer. */
    onSelect?: () => void;
    /** The row's width, unless a list stretches it. */
    width?: number;
}

/** One row of the gift window's friend suggestions. The pointer highlights it and a press takes it. */
export const CatalogGiftSuggestionListItemView = ({ markup, index, highlighted, onHover, onSelect, width = ROW_WIDTH }: CatalogGiftSuggestionListItemViewProps) => (
    <Region
        name="suggestion_list_item"
        backgroundColor={highlighted ? COLOR_HIGHLIGHT : (((index % 2) === 0) ? COLOR_EVEN : COLOR_ODD)}
        backgroundAlpha={1}
        onPointerOver={onHover}
        onPointerTap={onSelect}
        cursor={onSelect ? 'pointer' : undefined}
        layout={{ position: 'relative', width, height: 20, flexShrink: 0 }}
    >
        <ThemeText
            name="name_text"
            text={markup}
            markup
            textStyle="u_regular"
            flashFormat={{ thickness: -15, sharpness: 80 }}
            clip
            verticalAlign="top"
            layout={{ position: 'absolute', left: 0, width: width - 1, top: 0, height: 20 }}
        />
    </Region>
);
