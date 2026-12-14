import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-serif-display/400-italic.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/dm-mono/400.css';
import '../base.css';
import './web.css';
import './photos.js';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('atlas', 'web');
build({ file: 'atlas.html' });
