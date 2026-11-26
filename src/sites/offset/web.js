import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/800.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('offset', 'web');
build({ file: 'offset.html' });
