/**
 * Build 140's `UnknownDefaultTriggerConf_50a72b` (AVATAR_WALKS_ON_FURNI) - fires when a user walks onto
 * one of the picked furni. Int params: `[ also on each step from one tile of the furni to another ]`,
 * its one checkbox.
 */
import { flagsElement } from '../../WiredElement';
import { TriggerConfCodes } from './triggerCodes';

export const WALKS_ON_FURNI_OPTIONS = [ '${wiredfurni.params.walk_on.each_step}' ];

export const walksOnFurniTrigger = flagsElement('trigger', TriggerConfCodes.AVATAR_WALKS_ON_FURNI, WALKS_ON_FURNI_OPTIONS);
