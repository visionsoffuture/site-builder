import '@fontsource/noto-serif-georgian/300.css';
import '@fontsource/noto-serif-georgian/500.css';
import '@fontsource/noto-serif-georgian/700.css';
import '@fontsource/noto-sans-georgian/400.css';
import '@fontsource/noto-sans-georgian/500.css';
import '@fontsource/dm-mono/400.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('qvevri', 'web');
build({ file: 'qvevri.html' });
