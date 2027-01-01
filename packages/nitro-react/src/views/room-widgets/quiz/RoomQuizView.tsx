/**
 * The quick question put to the whole room (`WordQuizView`, layouts `wordquiz_question` and, once
 * answered, `wordquiz_result`).
 *
 * Neither layout has the `countdown` text the clock writes to, so Flash never shows the clock, and
 * neither does this view.
 */
import { Box, TemplateWindow, TemplateWindows } from '#base/theme';

export interface RoomQuizViewProps {
    /** What the room is being asked. */
    content: string;
    /** Once answered - by us or by the clock - the bubble turns into the tally. */
    showResult: boolean;
    likes: number;
    dislikes: number;
    onLike: () => void;
    onDislike: () => void;
}

const QUESTION_TEMPLATE = 'habbo-room-ui-com/wordquiz_question_xml';
const RESULT_TEMPLATE = 'habbo-room-ui-com/wordquiz_result_xml';

/** The width the topic is measured at, and its maximum. */
const TOPIC_MAX_WIDTH = 660;
/** The topic's width past its text, and its y. */
const TOPIC_EXTRA_WIDTH = 6;
const TOPIC_Y = 3;

/** The window's y. */
const TOP = 6;

export const RoomQuizView = ({ content, showResult, likes, dislikes, onLike, onDislike }: RoomQuizViewProps) => {
    const arrange = ({ find }: TemplateWindows) => {
        const topic = find('quiz_topic');

        if (topic) {
            topic.setWidth(TOPIC_MAX_WIDTH);
            topic.setWidth(Math.min(TOPIC_MAX_WIDTH, topic.textWidth + TOPIC_EXTRA_WIDTH));
            topic.setY(TOPIC_Y);
        }
    };

    return (
        // The root container accommodates `window_bg`, so centring the window centres `window_bg`.
        <Box
            pointerTransparent
            layout={{ position: 'absolute', left: 0, top: TOP, width: '100%', flexDirection: 'row', justifyContent: 'center' }}
        >
            {showResult
                ? (
                        <TemplateWindow
                            key="result"
                            id={RESULT_TEMPLATE}
                            bindings={{
                                quiz_topic: { caption: content, setCaptionAfterBuild: true },
                                lbl_like_count: { caption: String(likes) },
                                lbl_dislike_count: { caption: String(dislikes), setCaptionAfterBuild: true },
                            }}
                            arrange={arrange}
                        />
                    )
                : (
                        <TemplateWindow
                            key="question"
                            id={QUESTION_TEMPLATE}
                            bindings={{
                                quiz_topic: { caption: content, setCaptionAfterBuild: true },
                                button_like: { onPointerTap: onLike },
                                button_dislike: { onPointerTap: onDislike },
                            }}
                            arrange={arrange}
                        />
                    )}
        </Box>
    );
};
