import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/800.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../base.css';
import './web.css';
import '../../phone/kit.css';
import './phone.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';
import { icons } from '../../phone/icons.js';

page('offset', 'phone');
icons();
build({ file: 'phone/offset.html', device: 'phone' });
