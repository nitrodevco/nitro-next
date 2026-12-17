import type { GetGroupsOverviewComposerType, GroupsOverviewMessageType, IGroupOverviewEntry } from '@nitrodevco/nitro-packets';

/** Groups a page of the window shows. */
export const GROUPS_OVERVIEW_PAGE_SIZE = 20;
/** Groups one request asks for, and how many of the window's pages that is. */
const CHUNK_SIZE = 100;
const PAGES_PER_CHUNK = CHUNK_SIZE / GROUPS_OVERVIEW_PAGE_SIZE;
/** A chunk older than this is shown and asked for again. */
const STALE_AFTER_MS = 60000;
/** Chunks kept; over it, the one farthest from the page shown goes. */
const MAX_CHUNKS = 3;

/** `Math.max(1, ceil(total / 20))`: an empty list still has its one page. */
export const groupsOverviewPageCount = (totalEntries: number) => Math.max(1, Math.ceil(totalEntries / GROUPS_OVERVIEW_PAGE_SIZE));

/** Who a page is for: its entries, the page they are (the last one when the list got shorter) and how many there are in all. */
export interface GroupsOverviewPageListener {
    onData: (entries: IGroupOverviewEntry[], pageIndex: number, totalEntries: number) => void;
    onError: (resultCode: number) => void;
}

interface Chunk {
    entries: readonly IGroupOverviewEntry[];
    receivedAt: number;
}

/**
 * Build 140's `UnknownClass_b27045`, the pages behind the groups window: asked for a hundred groups
 * at a time, kept while the category and the search stay the same, the next hundred asked for a page
 * before it is needed. A page it holds is handed over at once - and asked for again when it is old.
 */
export class GroupsOverviewPages {
    private _listener: GroupsOverviewPageListener | undefined;
    private _category = -1;
    private _query = '';
    private _page = 0;
    /** -1 until an answer says. */
    private _totalEntries = -1;
    private _lastRequestId = 0;
    private readonly _chunks = new Map<number, Chunk>();
    /** The chunk each unanswered request is for, and those chunks. */
    private readonly _requests = new Map<number, number>();
    private readonly _requested = new Set<number>();

    constructor(private readonly _fetch: (request: GetGroupsOverviewComposerType) => void, private readonly _now: () => number = () => performance.now()) { }

    public requestPage(category: number, query: string, page: number, listener: GroupsOverviewPageListener): void {
        if ((category !== this._category) || (query !== this._query)) {
            this.invalidate();
            this._category = category;
            this._query = query;
        }

        this._page = Math.max(0, page);
        this._listener = listener;

        const index = this.currentChunk;
        const chunk = this._chunks.get(index);

        if (chunk) this.deliver(chunk);
        if (!chunk || this.isStale(chunk)) this.fetchChunk(index);

        this.fetchAhead();
    }

    /** An answer: only one that was asked for, and for what is shown now. */
    public onResult(result: GroupsOverviewMessageType): void {
        const requested = this._requests.get(result.requestId);

        if (requested === undefined) return;

        this._requests.delete(result.requestId);
        this._requested.delete(requested);

        if ((result.category !== this._category) || (result.normalizedQuery.toLowerCase() !== this._query.toLowerCase())) return;

        if (result.resultCode !== 0) {
            if (requested === this.currentChunk) this._listener?.onError(result.resultCode);

            return;
        }

        if (result.pageSize !== CHUNK_SIZE) return;

        // A list that grew or shrank has moved its other entries too.
        if (this._totalEntries !== result.totalEntries) this._chunks.clear();

        this._totalEntries = result.totalEntries;

        const chunk: Chunk = { entries: result.entries, receivedAt: this._now() };

        this._chunks.set(result.pageIndex, chunk);
        this._page = Math.min(this._page, groupsOverviewPageCount(result.totalEntries) - 1);

        if (result.pageIndex === this.currentChunk) this.deliver(chunk);
        else if (!this._chunks.has(this.currentChunk)) this.fetchChunk(this.currentChunk);

        this.dropFarthest();
        this.fetchAhead();
    }

    /** Forgets every page, and every answer still on its way. */
    public invalidate(): void {
        this._chunks.clear();
        this._requests.clear();
        this._requested.clear();
        this._totalEntries = -1;
        this._listener = undefined;
    }

    private get currentChunk(): number {
        return Math.trunc(this._page / PAGES_PER_CHUNK);
    }

    private deliver(chunk: Chunk): void {
        const start = (this._page % PAGES_PER_CHUNK) * GROUPS_OVERVIEW_PAGE_SIZE;

        this._listener?.onData(chunk.entries.slice(start, start + GROUPS_OVERVIEW_PAGE_SIZE), this._page, this._totalEntries);
    }

    private fetchChunk(index: number): void {
        if (this._requested.has(index) || ((this._totalEntries >= 0) && (index > 0) && ((index * CHUNK_SIZE) >= this._totalEntries))) return;

        const requestId = ++this._lastRequestId;

        this._requests.set(requestId, index);
        this._requested.add(index);
        this._fetch({ requestId, category: this._category, pageIndex: index, pageSize: CHUNK_SIZE, query: this._query });
    }

    private fetchAhead(): void {
        const next = this.currentChunk + 1;

        if ((((next * PAGES_PER_CHUNK) - 1 - this._page) > 1) || (this._totalEntries < 0) || ((next * CHUNK_SIZE) >= this._totalEntries)) return;

        const chunk = this._chunks.get(next);

        if (!chunk || this.isStale(chunk)) this.fetchChunk(next);
    }

    private isStale(chunk: Chunk): boolean {
        return (this._now() - chunk.receivedAt) > STALE_AFTER_MS;
    }

    private dropFarthest(): void {
        if (this._chunks.size <= MAX_CHUNKS) return;

        let farthest = -1;
        let farthestDistance = -1;

        for (const index of this._chunks.keys()) {
            const distance = Math.abs(index - this.currentChunk);

            if (distance > farthestDistance) {
                farthestDistance = distance;
                farthest = index;
            }
        }

        this._chunks.delete(farthest);
    }
}
