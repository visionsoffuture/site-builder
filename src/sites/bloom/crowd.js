import '@fontsource/young-serif/400.css';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('bloom', 'crowd');
build({ file: 'crowd/bloom.html', crowd: true });
