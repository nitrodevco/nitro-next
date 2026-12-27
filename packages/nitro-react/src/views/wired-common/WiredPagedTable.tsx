/**
 * The paged table and footer of the wired menu's windows (`PagedTableView`). The window renders the
 * frame, header and filters.
 *
 * It is controlled: `onRequestPage` is called when the user asks for another page and the rate
 * limiter agrees.
 *
 * The refresh button and loading icon sit in each window's header, so the window renders them. To
 * share the limiter it calls `useWiredPageRequests` itself and passes the result as `requests`. Only
 * the transaction log ever shows the loading icon, as in Flash.
 *
 * Before the first page, no paging text shows, the field holds "1" and all four buttons are enabled.
 * Flash shows the layout's placeholder captions.
 */

import { Box, BoxLayout, ContainerButton, Icon, TextInput, ThemeText } from '#base/theme';
import { TableView, TableViewProps } from '#base/views/shared/table/TableView';

import { usePagedTableState } from './useWiredPagedTableState';
import { WiredPageRequests } from './useWiredPageRequests';
import { restrictPageInput } from './wiredPaging';

const FOOTER_HEIGHT = 60;
/** The content box (`margin_bottom` 0) runs 2px past the footer's bottom edge. */
const FOOTER_BOTTOM = 2;
const PAGINATION_TOP = 16;
const PAGINATION_HEIGHT = 30;
const BUTTONS_SIDE_INSET = 17;
const BUTTONS_LEFT_SPACING = 13;
const BUTTONS_RIGHT_SPACING = 10;
const BUTTON_WIDTH = 50;
const BUTTON_HEIGHT = 30;
/** The page text row: 4 down in `pagination`, `spacing` 2, 17 high `u_regular` texts at blend 0.7, a 21x17 bordered input. */
const PAGE_TEXT_STYLE = 'u_regular';
const PAGE_TEXT_TOP = 4;
const PAGE_TEXT_SPACING = 2;
const PAGE_TEXT_HEIGHT = 17;
const PAGE_TEXT_BLEND = 0.7;
const PAGE_INPUT_WIDTH = 21;
/** `table_view` is at x=13 of `middle`, which is at x=1 of the frame. */
const TABLE_SIDE_INSET = 14;

/** `<icon style="4">` points left, `<icon style="5">` right; both are 10x10 boxes at y=10 tinted `0x00`. */
const ARROW_LEFT = 4;
const ARROW_RIGHT = 5;

interface PageButtonProps {
    arrow: number;
    /** The x of each arrow in the 50x30 button, from the layouts. */
    arrowLefts: readonly number[];
    disabled: boolean;
    onClick: () => void;
}

/** One paging button, in the state `Util.disableSection` leaves it in. */
const PageButton = ({ arrow, arrowLefts, disabled, onClick }: PageButtonProps) => (
    <ContainerButton
        variant="3"
        disabled={disabled}
        onPointerTap={onClick}
        layout={{ width: BUTTON_WIDTH, height: BUTTON_HEIGHT, flexShrink: 0 }}
    >
        {arrowLefts.map(left => (
            <Icon
                key={left}
                variant={arrow}
                tintColor="#000000"
                alpha={disabled ? 0.5 : 1}
                layout={{ position: 'absolute', left, top: 10, width: 10, height: 10 }}
            />
        ))}
    </ContainerButton>
);

export interface WiredPagedTableProps<T extends object> extends Omit<TableViewProps<T>, 'layout'> {
    /** 1-based, and `-1` while no page has arrived. */
    currentPage: number;
    /** For the paging text and, with `pageSize`, the last page. */
    totalEntries: number;
    /** The window's page size: 50 for the room logs and the variable holders, 25 for the transactions. */
    pageSize?: number;
    /** Given by a caller instead of working it out from `totalEntries` and `pageSize`. */
    lastPage?: number;
    /**
     * A localization key whose text has `%page%` where the input goes, plus the entries token and
     * `%page_count%`.
     */
    pagingTextKey: string;
    /** Defaults to `%entries_count%`; the transactions text uses `%transaction_count%`. */
    entriesToken?: string;
    /**
     * Identifies the page data being shown (the store's page object): a new one means a new page is
     * displayed.
     */
    pageKey?: unknown;
    /** 200 ms by default. Ignored when `requests` is given. */
    requestPageRatelimit?: number;
    /** Blocks the page already in flight; on by default. Ignored when `requests` is given. */
    samePageTimeout?: boolean;
    /** See `WiredPageRequestsOptions.pageLoadedOnRequest`. Ignored when `requests` is given. */
    pageLoadedOnRequest?: boolean;
    /** The window's own `useWiredPageRequests`, when its header shares the limiter (refresh button, filters). */
    requests?: WiredPageRequests;
    /** Sends the page request. Not called when `requests` is given - that hook has its own. */
    onRequestPage?: (page: number) => void;
    /** The space between the frame's edge and the table, 14 in all three layouts. */
    tableSideInset?: number;
    /** The box that holds `middle` and `footer`: the frame's full width, from the header's end to the frame's bottom. Fills its flex parent when omitted. */
    layout?: BoxLayout;
}

export const WiredPagedTable = <T extends object>(props: WiredPagedTableProps<T>) => {
    const { currentPage, tableSideInset = TABLE_SIDE_INSET, layout, scrollResetKey, totalEntries: _totalEntries, pageSize: _pageSize, lastPage: _lastPage, pagingTextKey: _pagingTextKey, entriesToken: _entriesToken, pageKey: _pageKey, requestPageRatelimit: _ratelimit, samePageTimeout: _samePageTimeout, pageLoadedOnRequest: _pageLoadedOnRequest, requests: _requests, onRequestPage: _onRequestPage, ...tableProps } = props;
    const { requests, pagingText, inputText, setInputText, navigateToInputPage, atFirstPage, atLastPage } = usePagedTableState(props);

    return (
        <Box layout={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: 'column', ...layout }}>
            <Box layout={{ flex: 1, minHeight: 0, flexDirection: 'column', paddingLeft: tableSideInset, paddingRight: tableSideInset }}>
                <TableView
                    {...tableProps}
                    scrollResetKey={scrollResetKey ?? currentPage}
                />
            </Box>
            <Box layout={{ width: '100%', height: FOOTER_HEIGHT, flexShrink: 0, marginBottom: FOOTER_BOTTOM }}>
                <Box layout={{ position: 'absolute', left: 0, right: 0, top: PAGINATION_TOP, height: PAGINATION_HEIGHT }}>
                    <Box layout={{ position: 'absolute', left: BUTTONS_SIDE_INSET, top: 0, height: BUTTON_HEIGHT, flexDirection: 'row', gap: BUTTONS_LEFT_SPACING }}>
                        <PageButton
                            arrow={ARROW_LEFT}
                            arrowLefts={[ 18, 27 ]}
                            disabled={atFirstPage}
                            onClick={requests.requestFirstPage}
                        />
                        <PageButton
                            arrow={ARROW_LEFT}
                            arrowLefts={[ 22 ]}
                            disabled={atFirstPage}
                            onClick={requests.requestPreviousPage}
                        />
                    </Box>
                    <Box layout={{ position: 'absolute', right: BUTTONS_SIDE_INSET, top: 0, height: BUTTON_HEIGHT, flexDirection: 'row', gap: BUTTONS_RIGHT_SPACING }}>
                        <PageButton
                            arrow={ARROW_RIGHT}
                            arrowLefts={[ 23 ]}
                            disabled={atLastPage}
                            onClick={requests.requestNextPage}
                        />
                        <PageButton
                            arrow={ARROW_RIGHT}
                            arrowLefts={[ 18, 27 ]}
                            disabled={atLastPage}
                            onClick={requests.requestLastPage}
                        />
                    </Box>
                    <Box layout={{ position: 'absolute', left: 0, right: 0, top: PAGE_TEXT_TOP, height: PAGE_TEXT_HEIGHT, flexDirection: 'row', justifyContent: 'center', gap: PAGE_TEXT_SPACING }}>
                        <ThemeText
                            text={pagingText?.start ?? ''}
                            textStyle={PAGE_TEXT_STYLE}
                            alpha={PAGE_TEXT_BLEND}
                            verticalAlign="top"
                            layout={{ height: PAGE_TEXT_HEIGHT }}
                        />
                        <TextInput
                            value={inputText}
                            onChange={value => setInputText(restrictPageInput(value))}
                            onEnter={navigateToInputPage}
                            onFocusChange={(focused) => {
                                if (!focused) navigateToInputPage();
                            }}
                            textStyle={PAGE_TEXT_STYLE}
                            flashPlacement
                            border="#000000"
                            backgroundColor="#ffffff"
                            focusedBackgroundColor="#ffffff"
                            layout={{ width: PAGE_INPUT_WIDTH, height: PAGE_TEXT_HEIGHT, flexShrink: 0 }}
                        />
                        <ThemeText
                            text={pagingText?.end ?? ''}
                            textStyle={PAGE_TEXT_STYLE}
                            alpha={PAGE_TEXT_BLEND}
                            verticalAlign="top"
                            layout={{ height: PAGE_TEXT_HEIGHT }}
                        />
                    </Box>
                </Box>
            </Box>
        </Box>
    );
};
