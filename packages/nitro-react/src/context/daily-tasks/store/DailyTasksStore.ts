/**
 * The daily tasks (`DailyTasksController`) and its two windows: the tasks view (`shown`) and the
 * unclaimed tasks view it opens (`unclaimedShown`). A task is kept as the packet gave it.
 */
import { DAILY_TASK_STATUS_COMPLETED, IDailyTaskInfo } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

type State = {
    tasks: IDailyTaskInfo[];
    shown: boolean;
    unclaimedShown: boolean;
    /** Tasks completed while their progress bar showed, still drawn active while the bar fills to the end. */
    completingTaskIds: number[];
};

type Actions = {
    /** The regular tasks first, the bonus ones after. */
    setTasks: (tasks: IDailyTaskInfo[]) => void;
    /** A task whose id is held already is left as it is. */
    addTasks: (tasks: IDailyTaskInfo[]) => void;
    updateTask: (taskId: number, repeats: number, status: number) => void;
    setShown: (shown: boolean) => void;
    setUnclaimedShown: (unclaimedShown: boolean) => void;
    setTaskCompleting: (taskId: number, completing: boolean) => void;
};

export type DailyTasksStore = State & Actions;

export const createDailyTasksStore = () => createStore<DailyTasksStore>()(set => ({
    tasks: [],
    shown: false,
    unclaimedShown: false,
    completingTaskIds: [],
    setTasks: tasks => set({ tasks: [ ...tasks.filter(task => !task.isBonus), ...tasks.filter(task => task.isBonus) ].filter((task, index, all) => all.findIndex(other => other.taskId === task.taskId) === index) }),
    addTasks: tasks => set(x => ({ tasks: [ ...x.tasks, ...tasks.filter((task, index) => !x.tasks.some(held => held.taskId === task.taskId) && (tasks.findIndex(other => other.taskId === task.taskId) === index)) ] })),
    updateTask: (taskId, repeats, status) => set(x => ({ tasks: x.tasks.map(task => ((task.taskId === taskId) ? { ...task, repeats, status } : task)) })),
    // A hidden window has no bars to wait for.
    setShown: shown => set(shown ? { shown } : { shown, completingTaskIds: [] }),
    setTaskCompleting: (taskId, completing) => set(x => ({ completingTaskIds: completing ? [ ...x.completingTaskIds.filter(id => id !== taskId), taskId ] : x.completingTaskIds.filter(id => id !== taskId) })),
    setUnclaimedShown: unclaimedShown => set({ unclaimedShown }),
}));

export const dailyTasksStore = createDailyTasksStore();

/** The tasks done and not claimed: the progression menu's count. */
export const getUnseenDailyTasksCount = (list: readonly IDailyTaskInfo[]) => list.filter(task => task.status === DAILY_TASK_STATUS_COMPLETED).length;
