import type { AppMessages } from '../en';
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

export const messages: AppMessages = { common, errors, data, shell, signin, onboarding, rack, lists, inbox, settings, account };
