import '@fontsource/shippori-mincho/500.css';
import '@fontsource/shippori-mincho/600.css';
import '@fontsource/shippori-mincho/800.css';
import '@fontsource/dm-mono/400.css';
import '../base.css';
import './koyo.css';
import { build } from '../../engine/builder.js';

build({ file: 'koyo.html' });
