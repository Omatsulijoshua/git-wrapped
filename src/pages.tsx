import * as classic from './designs/classic/pages';
import * as rewind from './designs/rewind/pages';
import {isRewind} from './lib/design';
const selected=isRewind?rewind:classic;
export const Comparison=selected.Comparison;
export const Sponsor=selected.Sponsor;
export const Guide=selected.Guide;
export const LegacyLanding=selected.LegacyLanding;
export const Utility=selected.Utility;
