/** The bot name field every bot action shares. */
import { WiredTextInput } from '#base/views/wired-setup/kit/WiredTextInput';

/** A bot name's maximum length. */
const BOT_NAME_MAX_CHARACTERS = 32;

export interface WiredBotNameInputProps {
    value: string;
    onChange: (value: string) => void;
}

export const WiredBotNameInput = ({ value, onChange }: WiredBotNameInputProps) => (
    <WiredTextInput
        value={value}
        onChange={onChange}
        maxCharacters={BOT_NAME_MAX_CHARACTERS}
        tooltip="${wiredfurni.tooltip.bot.name}"
    />
);
