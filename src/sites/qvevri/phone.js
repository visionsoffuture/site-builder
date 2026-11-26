import '@fontsource/noto-serif-georgian/300.css';
import '@fontsource/noto-serif-georgian/500.css';
import '@fontsource/noto-serif-georgian/700.css';
import '@fontsource/noto-sans-georgian/400.css';
import '@fontsource/noto-sans-georgian/500.css';
import '@fontsource/dm-mono/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../base.css';
import './web.css';
import '../../phone/kit.css';
import './phone.css';
import { build } from '../../engine/builder.js';
import { page } from '../page.js';
import { icons } from '../../phone/icons.js';

page('qvevri', 'phone');
icons();
build({ file: 'phone/qvevri.html', device: 'phone' });
