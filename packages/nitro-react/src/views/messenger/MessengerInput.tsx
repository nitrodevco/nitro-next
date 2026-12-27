/**
 * The messenger's message field (`IlluminaInputWidget`, `illumina_input`): an input with a
 * placeholder and a submit button. Enter or the button submits, and the handler clears the field.
 *
 * Only the messenger's use of the widget is carried: `multiline`, a custom `buttonCaption` and the
 * `properties` API are not props here, as the messenger sets none.
 */
import { useState } from 'react';

import { TemplateWindow, TemplateWindows } from '#base/theme';

const TEMPLATE = 'habbo-window-manager-com/illumina_input_xml';
/** The widget's height as a single line. */
const SINGLE_LINE_HEIGHT = 28;

/** The input runs from its margin to the button, with the same margin before it. */
const arrange = ({ find }: TemplateWindows) => {
    const input = find('input');
    const submit = find('submit');

    if (!input || !submit) return;

    input.setWidth(submit.x - (input.x * 2));
};

export interface MessengerInputProps {
    width: number;
    /** The layout's placeholder, a `${key}` read with `parameters`. */
    emptyMessage: string;
    /**
     * The parameters for the messenger's texts, such as `friend_name` in
     * `messenger.window.input.default`.
     */
    parameters: Readonly<Record<string, Record<string, string>>>;
    maxChars: number;
    onSubmit: (message: string) => void;
}

export const MessengerInput = ({ width, emptyMessage, parameters, maxChars, onSubmit }: MessengerInputProps) => {
    const [ message, setMessage ] = useState('');
    const submit = () => {
        onSubmit(message);
        setMessage('');
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            width={width}
            height={SINGLE_LINE_HEIGHT}
            parameters={parameters}
            arrange={arrange}
            bindings={{
                submit: { caption: '${widgets.chatinput.say}', onPointerTap: submit },
                empty_message: { caption: emptyMessage, visible: !message.length },
                input: { caption: message, maxChars, onChange: setMessage, onEnter: submit },
            }}
        />
    );
};
