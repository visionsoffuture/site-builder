import '@fontsource/inter-tight/500.css';
import '@fontsource/inter-tight/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../base.css';
import './web.css';
import '../../phone/kit.css';
import './phone.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';
import { icons } from '../../phone/icons.js';

page('lumen', 'phone');
icons();
build({ file: 'phone/lumen.html', device: 'phone' });
