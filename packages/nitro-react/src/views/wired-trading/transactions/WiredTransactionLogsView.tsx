/**
 * A chest's or the room's transaction log, on the Flash template `transaction_overview_xml`
 * (`WiredTransactionLogsView`): the list type and id with a refresh button, a paged table and the
 * paging footer.
 *
 * A page is asked for at most every 280 ms, the same page again only after 2 s. A chest log pages by
 * chest id, the room log by page alone.
 *
 * The header's `warning_text` starts hidden and nothing shows it.
 */
import type { IWiredTransactionInfo, IWiredTransactionLogList } from '@nitrodevco/nitro-packets';
import { WiredTransactionLogListType } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { openProfile, requestWiredTransactionDetails, requestWiredTransactionLogsPage } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation } from '#base/context/system';
import { WIRED_TRANSACTION_PAGE_SIZE } from '#base/context/wired-trading';
import { TemplateWindow } from '#base/theme';
import { summarizeWiredTransaction } from '#base/utils';
import { TableCell, TableColumn } from '#base/views/shared/table/TableView';
import { useWiredPagedTableTemplate } from '#base/views/wired-common/useWiredPagedTableState';
import { useWiredPageRequests } from '#base/views/wired-common/useWiredPageRequests';
import { calculateLastPage } from '#base/views/wired-common/wiredPaging';

/** This view's own, not the paged table's 200. */
const REQUEST_PAGE_RATELIMIT = 280;
export interface WiredTransactionLogsViewProps {
    logs: IWiredTransactionLogList;
    onClose: () => void;
}

export const WiredTransactionLogsView = ({ logs, onClose }: WiredTransactionLogsViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const [ loading, setLoading ] = useState(false);
    const [ loadedFor, setLoadedFor ] = useState(logs);

    // A new page is in, so the loading icon goes.
    if (loadedFor !== logs) {
        setLoadedFor(logs);
        setLoading(false);
    }

    const lastPage = calculateLastPage(logs.totalLogs, WIRED_TRANSACTION_PAGE_SIZE);
    const requests = useWiredPageRequests({
        currentPage: logs.currentPage,
        lastPage,
        pageKey: logs,
        ratelimit: REQUEST_PAGE_RATELIMIT,
        onRequestPage: (page) => {
            requestWiredTransactionLogsPage(send, logs, page);
            setLoading(true);
        },
    });

    const loc = (key: string) => t(key, key);

    const columns: TableColumn[] = [
        { id: 'type', title: loc('wiredchests.logs.col.type'), widthFactor: 0.17 },
        { id: 'timestamp', title: loc('wiredchests.logs.col.timestamp'), widthFactor: 0.15 },
        { id: 'username', title: loc('wiredchests.logs.col.username'), widthFactor: 0.14 },
        { id: 'withdraws', title: loc('wiredchests.logs.col.withdraws'), widthFactor: 0.14 },
        { id: 'deposits', title: loc('wiredchests.logs.col.deposits'), widthFactor: 0.14 },
        { id: 'chests', title: loc('wiredchests.logs.col.chests'), widthFactor: 0.12 },
        { id: 'details', title: loc('wiredchests.logs.col.details'), widthFactor: 0.14 },
    ];

    const getCell = (info: IWiredTransactionInfo, columnId: string): TableCell => {
        switch (columnId) {
            case 'type': return { text: t(`wired_transactions.type.${info.transactionType}`) };
            case 'timestamp': return { text: info.readableTimestamp };
            case 'username': return { type: 'link', text: info.userName, onLinkClick: () => openProfile(send, info.userId) };
            case 'deposits': return { text: summarizeWiredTransaction(t, info.depositFurniCount, info.depositCoinsCount) };
            case 'withdraws': return { text: summarizeWiredTransaction(t, info.withdrawFurniCount, info.withdrawCoinsCount) };
            case 'chests': return { text: String(info.chestCount) };
            case 'details': return { type: 'link', text: loc('wiredchests.logs.details_text'), onLinkClick: () => requestWiredTransactionDetails(send, info.transactionId) };
            default: return { text: '' };
        }
    };

    const isChestLog = (Number(logs.logListType) === Number(WiredTransactionLogListType.Chest));

    const paged = useWiredPagedTableTemplate({
        columns,
        rows: logs.logs,
        getRowId: info => String(info.transactionId),
        getCell,
        currentPage: logs.currentPage,
        totalEntries: logs.totalLogs,
        lastPage,
        pagingTextKey: 'wiredchests.logs.bottom_text',
        entriesToken: '%transaction_count%',
        pageKey: logs,
        requests,
        scrollResetKey: logs,
    });

    return (
        <TemplateWindow
            id="habbo-user-defined-room-events-com/transaction_overview_xml"
            frame={{ id: 'wired-transaction-logs', centered: true, rememberPosition: false, resizeDirection: 'y', onClose }}
            bindings={{
                list_type_value: { caption: loc(`wiredchests.logs.type.${logs.logListType}`) },
                id_key: { caption: loc(isChestLog ? 'wiredchests.logs.chest_id' : 'wiredchests.logs.room_id') },
                id_value: { caption: String(logs.logListId) },
                refresh_btn: { onPointerTap: requests.refresh },
                searching_icon: { visible: loading },
                table_view: { children: paged.table },
                ...paged.bindings,
            }}
        />
    );
};
