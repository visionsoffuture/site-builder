import '@fontsource/bricolage-grotesque/400.css';
import '@fontsource/bricolage-grotesque/600.css';
import '@fontsource/bricolage-grotesque/800.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('solstice', 'web');
build({ file: 'solstice.html' });
