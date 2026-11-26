import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../base.css';
import './web.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';

page('noir', 'crowd');
build({ file: 'crowd/noir.html', crowd: true });
