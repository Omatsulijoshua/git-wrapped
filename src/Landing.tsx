import Classic from './designs/classic/Landing';
import Rewind from './designs/rewind/Landing';
import {isRewind} from './lib/design';
export default isRewind?Rewind:Classic;
