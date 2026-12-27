/**
 * Mounts the quest trackers, one `QuestTracker` per campaign chain, each docked in the toolbar's
 * extension column after the group banner and the room event card. Both of those go over a tracker
 * whichever docks first.
 */
import { useQuestsStore } from '#base/context/quests';
import { QuestTrackerView } from '#base/views/quests/QuestTrackerView';

export const QuestTrackerComponent = () => {
    const trackers = useQuestsStore(x => x.trackers);

    return (
        <>
            { Object.entries(trackers).map(([ chainCode, tracker ]) => (
                <QuestTrackerView
                    key={chainCode}
                    chainCode={chainCode}
                    tracker={tracker}
                />
            )) }
        </>
    );
};
