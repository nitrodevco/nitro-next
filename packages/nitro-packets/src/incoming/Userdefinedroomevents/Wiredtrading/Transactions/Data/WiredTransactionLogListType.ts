// Body filled by hand: the packet sync must not replace it.
export enum WiredTransactionLogListType {
    /**
     * `_-M7`: the logs of one chest; `logListId` is the chest id and paging goes through
     * `WiredTransactionGetChestLogsComposer`.
     */
    Chest = 0,
    /**
     * `_-E2L`: the logs of the room; `logListId` is the room id and paging goes through
     * `WiredTransactionGetRoomLogsComposer`.
     */
    Room = 1,
}
