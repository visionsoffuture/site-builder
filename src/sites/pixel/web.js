import '@fontsource/silkscreen/400.css';
import '@fontsource/silkscreen/700.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('pixel', 'web');
build({ file: 'pixel.html' });
