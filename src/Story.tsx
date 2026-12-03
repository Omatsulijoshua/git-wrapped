import Classic from './designs/classic/Story';
import Rewind from './designs/rewind/Story';
import {isRewind} from './lib/design';
export default isRewind?Rewind:Classic;
