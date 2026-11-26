import '@fontsource/fraunces/300.css';
import '@fontsource/fraunces/300-italic.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '../base.css';
import './aura.css';
import { build } from '../../engine/builder.js';

build({ file: 'aura.html' });
