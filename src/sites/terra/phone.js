import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../base.css';
import './web.css';
import '../../phone/kit.css';
import './phone.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';
import { icons } from '../../phone/icons.js';

page('terra', 'phone');
icons();
build({ file: 'phone/terra.html', device: 'phone' });
