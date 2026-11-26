import '@fontsource/anton/400.css';
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '@fontsource/dm-mono/400.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('volt', 'web');
build({ file: 'volt.html' });
