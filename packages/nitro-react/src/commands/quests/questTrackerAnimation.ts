/**
 * A quest tracker's movement and pictures (`QuestTracker`), one per tracker, stepped by
 * `questCommands` and read into the store for the view.
 *
 * The slide out is left out because it never shows: only cancelling starts it, and that also drops
 * the quest, so the window is gone with the first step.
 */

/** Flash runs `update` once a frame, at its 24 fps. */
export const TRACKER_FRAME_MS = 1000 / 24;

/** The `prompt_pic_<letter>` windows. */
export const TRACKER_PROMPT_FRAMES = [ 'a', 'b', 'c', 'd' ] as const;

type TrackerPromptFrame = typeof TRACKER_PROMPT_FRAMES[number];

/** The `success_pic_<n>` frames of the completed tick, one per update. */
const SUCCESS_FRAMES = [ 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 4 ];
/** Where the nudge puts the window, one per update. */
const NUDGE_OFFSETS = [ -2, -3, -2, 0, 2, 3, 2, 0, 2, 1, 0, 1 ];
const PROMPT_REPEATS = 4;
const PROMPT_REPEATS_QUEST_OPEN = 2;
const PROMPT_FRAME_MS = 200;
const PROMPT_DELAY_MS = 10000;
const PROMPT_DELAY_ON_QUEST_OPEN_MS = 0;
const NO_PROMPT_DELAY = -1;
const SLIDE_IN_SPEED = 0.01;
const COMPLETION_CLOSE_DELAY_MS = 1000;
/** The out of screen x is the layout's width and 10. */
const DEFAULT_X = 0;
const OUT_OF_SCREEN_X = 192 + 10;

export class QuestTrackerAnimation {
    /** A drag moves this too. */
    public x = OUT_OF_SCREEN_X;
    /** The `success_pic_<n>` that shows, 0 for none. */
    public successFrame = 0;
    /** The `prompt_pic_<letter>` that shows in place of the quest's picture. */
    public promptFrame: TrackerPromptFrame | undefined = undefined;

    private _status: 'none' | 'slideIn' | 'completed' | 'nudge' | 'closeWait' | 'prompt' = 'slideIn';
    private _msecsUntilPrompt = PROMPT_DELAY_ON_QUEST_OPEN_MS;
    private _promptRepeats = PROMPT_REPEATS_QUEST_OPEN;
    private _nudgeNext = false;
    private _promptIndex = 0;
    private _msecsUntilNextPromptFrame = 0;
    private _nudgeIndex = 0;
    private _successIndex = 0;
    private _remainingWait = 0;

    /** False when idle with no prompt coming. */
    public get isRunning(): boolean {
        return (this._status !== 'none') || (this._msecsUntilPrompt !== NO_PROMPT_DELAY);
    }

    /** For a tracker that shows already: its ticks go, the prompt delay runs on. */
    public onQuest(): void {
        this.successFrame = 0;
        this.setupPrompt(this._msecsUntilPrompt, PROMPT_REPEATS, false);
    }

    /** No more prompts, and the tick from its first frame. */
    public onQuestCompleted(): void {
        this.setupPrompt(NO_PROMPT_DELAY, 0, false);
        this._successIndex = 0;
        this._status = 'completed';
    }

    /**
     * `msecs` is the time since the last call, `hasPrompts` is `isQuestWithPrompts`. True once the
     * completed tick and its wait are over, where Flash asks for the next quest or hides the window.
     */
    public update(msecs: number, hasPrompts: boolean): boolean {
        switch (this._status) {
            case 'slideIn': {
                const distance = this.x - DEFAULT_X;

                if (distance > 0) {
                    this.x -= Math.max(1, Math.round(distance * msecs * SLIDE_IN_SPEED));
                } else {
                    this._status = 'none';
                    this.x = DEFAULT_X;
                }

                return false;
            }
            case 'completed':
                this.successFrame = SUCCESS_FRAMES[this._successIndex++];

                if (this._successIndex >= SUCCESS_FRAMES.length) {
                    this._status = 'closeWait';
                    this._remainingWait = COMPLETION_CLOSE_DELAY_MS;
                }

                return false;
            case 'closeWait':
                this._remainingWait -= msecs;

                if (this._remainingWait >= 0) return false;

                this._status = 'none';

                return true;
            case 'prompt':
                this.updatePrompt(msecs);

                return false;
            case 'nudge':
                if (this._nudgeIndex >= (NUDGE_OFFSETS.length - 1)) {
                    this.x = DEFAULT_X;
                    this._status = 'none';
                    this.setupPrompt(PROMPT_DELAY_MS, PROMPT_REPEATS_QUEST_OPEN, false);
                } else {
                    this.x = DEFAULT_X + NUDGE_OFFSETS[this._nudgeIndex++];
                }

                return false;
            case 'none':
                this.updateIdle(msecs, hasPrompts);

                return false;
        }
    }

    /** The four pictures in turn, as often as `setupPrompt` said, then idle until a nudge. */
    private updatePrompt(msecs: number): void {
        this._msecsUntilNextPromptFrame -= msecs;
        this.promptFrame = TRACKER_PROMPT_FRAMES[this._promptIndex];

        if (this._msecsUntilNextPromptFrame >= 0) return;

        this._msecsUntilNextPromptFrame = PROMPT_FRAME_MS;
        this._promptIndex++;

        if (this._promptIndex < TRACKER_PROMPT_FRAMES.length) return;

        this._promptIndex = 0;
        this._promptRepeats--;

        if (this._promptRepeats >= 1) return;

        this.setupPrompt(PROMPT_DELAY_MS, PROMPT_REPEATS_QUEST_OPEN, true);
        this._status = 'none';
    }

    /** The delay to the next prompt or nudge, for a quest with prompts. */
    private updateIdle(msecs: number, hasPrompts: boolean): void {
        if (this._msecsUntilPrompt === NO_PROMPT_DELAY) return;

        this._msecsUntilPrompt -= msecs;

        if (this._msecsUntilPrompt >= 0) return;

        this._msecsUntilPrompt = NO_PROMPT_DELAY;

        if (!hasPrompts) return;

        if (this._nudgeNext) {
            this._nudgeIndex = 0;
            this._status = 'nudge';

            return;
        }

        this._status = 'prompt';
        this._promptIndex = 0;
        this._msecsUntilNextPromptFrame = PROMPT_FRAME_MS;
    }

    /** Puts the quest's own picture back and sets when the next prompt comes. */
    private setupPrompt(msecsUntilPrompt: number, repeats: number, nudgeNext: boolean): void {
        this.promptFrame = undefined;
        this._msecsUntilPrompt = msecsUntilPrompt;
        this._promptRepeats = repeats;
        this._nudgeNext = nudgeNext;
    }
}
