/**
 * The `code` the server sends in a `VariableDefinition` (`VariableCodes`). Four members are
 * obfuscated in Flash; their names here come from the element class that returns them and its
 * captions.
 */
export const VariableCodes = {
    /** `§_-K2C§` - `§_-51K§`, the furni variable (`wf_var_furni`). */
    FURNI_VARIABLE: 0,
    USER_VARIABLE: 1,
    GLOBAL_VARIABLE: 2,
    CONTEXT_VARIABLE: 3,
    REFERENCE_VARIABLE: 4,
    /** `§_-32N§` - `§_-Q22§`, the quest variable (`variables.quest_name`). */
    QUEST_VARIABLE: 5,
    /** `§_-b1B§` - `§_-m1q§`, the quest chain variable (`variables.quest_chain_name`). */
    QUEST_CHAIN_VARIABLE: 6,
    ECHO_VARIABLE: 7,
    /** `§_-J27§` - `§_-34§`, the daily task variable (`variables.daily_task_name`). */
    DAILY_TASK_VARIABLE: 8,
    /** `§_-S2o§`: `PointerVariable` (`wf_var_pointer`). */
    POINTER_VARIABLE: 9,
} as const;
