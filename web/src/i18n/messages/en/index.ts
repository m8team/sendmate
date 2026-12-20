/**
 * The dashboard's English wording, and the shape every other language follows: AppMessages is this
 * object's type, so a translation that misses a string, or takes different values, doesn't compile.
 * Each area of the dashboard has its own file.
 */
import { account } from './account';
import { common } from './common';
import { data } from './data';
import { errors } from './errors';
import { inbox } from './inbox';
import { lists } from './lists';
import { onboarding } from './onboarding';
import { rack } from './rack';
import { settings } from './settings';
import { shell } from './shell';
import { signin } from './signin';

export const en = { common, errors, data, shell, signin, onboarding, rack, lists, inbox, settings, account };

export type AppMessages = typeof en;
