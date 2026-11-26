import '@fontsource/anton/400.css';
import '@fontsource/archivo/400.css';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/700.css';
import '@fontsource/dm-mono/400.css';
import '../base.css';
import './volt.css';
import { build } from '../../engine/builder.js';

build({ file: 'volt.html' });
