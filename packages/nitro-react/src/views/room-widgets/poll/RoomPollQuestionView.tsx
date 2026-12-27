/**
 * One question of a poll (`PollContentDialog`, layout `poll_question`). As in Flash, there is one
 * question per window and each answer is sent as it is given, so a poll abandoned halfway still
 * counts what was answered. The window grows with its content.
 *
 * Unlike Flash, Close and Cancel give up the poll at once, and the frame is centred when it opens,
 * not again after each question's resize.
 *
 * Not ported: the `poll_cancel_confirm` window.
 */
import { IPollQuestion, PollQuestionType } from '@nitrodevco/nitro-packets';

import { useTranslation } from '#base/context/system';
import { findTemplateChild, Template, TemplateItem, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

export interface RoomPollQuestionViewProps {
    headline: string;
    question: IPollQuestion;
    /** Which question of how many, for the counter in the footer. */
    number: number;
    count: number;
    /** The choice values ticked so far, or the single line typed for a text question. */
    selected: string[];
    text: string;
    onToggleChoice: (value: string) => void;
    onChangeText: (text: string) => void;
    onSubmit: () => void;
    onCancel: () => void;
}

const QUESTION_TEMPLATE = 'habbo-room-ui-com/poll_question';
const RADIO_TEMPLATE = 'habbo-room-ui-com/poll_answer_radiobutton_input';
const CHECKBOX_TEMPLATE = 'habbo-room-ui-com/poll_answer_checkbox_input';
const TEXT_TEMPLATE = 'habbo-room-ui-com/poll_answer_text_input';

const arrange = ({ root, find }: TemplateWindows) => {
    const window = root();
    const wrapper = find('poll_content_wrapper');

    if (!window || !wrapper) return;

    window.setHeight(window.height + (wrapper.scrollableRegion.height - wrapper.height));
};

export const RoomPollQuestionView = ({
    headline,
    question,
    number,
    count,
    selected,
    text,
    onToggleChoice,
    onChangeText,
    onSubmit,
    onCancel,
}: RoomPollQuestionViewProps) => {
    const t = useTranslation();
    const radioTemplate = useTemplate(RADIO_TEMPLATE);
    const checkboxTemplate = useTemplate(CHECKBOX_TEMPLATE);
    const textTemplate = useTemplate(TEXT_TEMPLATE);

    if (!radioTemplate || !checkboxTemplate || !textTemplate) return null;

    const isText = (question.questionType === PollQuestionType.TextLine) || (question.questionType === PollQuestionType.TextArea);
    const isSingle = question.questionType === PollQuestionType.SingleChoice;

    /** One `poll_answer_entity` per choice, with its radio button or checkbox. */
    const selectionInput = (template: Template, selectable: string): TemplateItem => {
        const entity = findTemplateChild(template.elements, 'poll_answer_entity');

        return {
            key: `${question.questionId}`,
            from: template,
            bindings: {
                poll_answer_itemlist: {
                    items: entity
                        ? question.questionChoices.map(choice => ({
                                key: choice.value,
                                from: entity,
                                bindings: {
                                    poll_answer_entity_text: { caption: choice.choiceText },
                                    [selectable]: { selected: selected.includes(choice.value), onPointerTap: () => onToggleChoice(choice.value) },
                                },
                            }))
                        : [],
                },
            },
        };
    };

    let answer: TemplateItem;

    if (isText) answer = { key: `${question.questionId}`, from: textTemplate, bindings: { poll_answer_input: { caption: text, onChange: onChangeText } } };
    else if (isSingle) answer = selectionInput(radioTemplate, 'poll_answer_entity_radiobutton');
    else answer = selectionInput(checkboxTemplate, 'poll_answer_checkbox');

    return (
        <TemplateWindow
            id={QUESTION_TEMPLATE}
            frame={{ id: 'poll_question_frame', centered: true, rememberPosition: false, onClose: onCancel }}
            bindings={{
                poll_question_headline: { caption: headline },
                poll_question_text: { caption: question.questionText },
                poll_question_number: { caption: t('poll_question_number', '', { number: String(number), count: String(count) }) },
                poll_question_answer_container: { added: [ answer ] },
                poll_question_cancel: { onPointerTap: onCancel },
                poll_question_button_ok: { onPointerTap: onSubmit },
            }}
            arrange={arrange}
        />
    );
};
