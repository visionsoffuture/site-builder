// Every site in the collection. The launcher, the playlist reel and the title cards read from here.
// To add a site: create <id>.html + src/sites/<id>/ and add one line below.
export const SITES = [
  { id: 'noir', style: 'ink', crowd: true, name: 'Maison Noir', kind: 'Luxury perfume house', bg: '#100e0c', accent: '#c9a96b', ink: '#efe8db', font: '"Cormorant Garamond", serif', a: 'The scent', b: 'of midnight' },
  { id: 'lumen', style: 'code', crowd: true, name: 'Lumen', kind: 'AI analytics SaaS', bg: '#07080d', accent: '#8b7bff', ink: '#eceef4', font: '"Inter Tight", Inter, sans-serif', a: 'Analytics that', b: 'thinks ahead.' },
  { id: 'terra', style: 'classic', name: 'Terra', kind: 'Architecture studio', bg: '#efe9df', accent: '#b4532f', ink: '#1e1b17', font: '"Instrument Serif", serif', a: 'We build', b: 'quiet places.' },
  { id: 'koyo', style: 'ink', name: 'Kōyō Tea', kind: 'Japanese tea house', bg: '#f3eee3', accent: '#c8402f', ink: '#1b1a17', font: '"Shippori Mincho", serif', a: 'Slow tea for', b: 'quiet mornings.' },
  { id: 'volt', style: 'glitch', name: 'VOLT', kind: 'Electric hypercar', bg: '#0a0a0a', accent: '#ff4d1a', ink: '#f2f2f2', font: 'Anton, Impact, sans-serif', a: 'ZERO', b: 'HESITATION' },
  { id: 'offset', style: 'stack', crowd: true, name: 'OFFSET®', kind: 'Brutalist creative agency', bg: '#f4f4f0', accent: '#2b44ff', ink: '#0a0a0a', font: 'Unbounded, sans-serif', a: 'WE MAKE BRANDS', b: 'LOUDER' },
  { id: 'nova', style: 'devtools', name: 'Nova', kind: 'Fintech app', bg: '#f6f7fb', accent: '#3d5afe', ink: '#0d1324', font: '"Plus Jakarta Sans", sans-serif', a: 'Money that', b: 'moves with you.' },
  { id: 'solstice', style: 'stack', crowd: true, name: 'Solstice', kind: 'Music festival', bg: '#1a0b2e', accent: '#ff6b35', ink: '#fff4e6', font: '"Bricolage Grotesque", sans-serif', a: 'SOLSTICE', b: 'FESTIVAL ’27' },
  { id: 'aura', style: 'classic', name: 'aura', kind: 'Clean skincare', bg: '#f4ede6', accent: '#b98b73', ink: '#2a2420', font: 'Fraunces, serif', a: 'Skin,', b: 'but softer.' },
  { id: 'qvevri', style: 'devtools', name: 'ქვევრი', kind: 'ქართული ღვინის მარანი', bg: '#2b0a10', accent: '#c9a24d', ink: '#f5ecdf', font: '"Noto Serif Georgian", serif', a: '8000 წლის', b: 'ტრადიცია' },
  { id: 'atlas', style: 'blueprint', name: 'Atlas', kind: 'Slow travel journeys', bg: '#f2ede4', accent: '#1f5f5b', ink: '#14201f', font: '"DM Serif Display", serif', a: 'Go slow.', b: 'Go far.' },
  { id: 'pixel', style: 'glitch', name: 'PIXELFORGE', kind: 'Indie game studio', bg: '#0b0420', accent: '#ff2ec4', ink: '#e9f8ff', font: 'Silkscreen, monospace', a: 'PRESS START', b: 'TO PLAY' },
  { id: 'bloom', style: 'stack', crowd: true, name: 'Bloom & Co.', kind: 'Florist & flower studio', bg: '#fbf1ea', accent: '#e0577a', ink: '#3a1f2b', font: '"Young Serif", serif', a: 'Flowers that', b: 'say it better.' },
  { id: 'forma', style: 'classic', name: 'FORMA', kind: 'Scandinavian furniture', bg: '#efeae2', accent: '#b8865b', ink: '#1d1c1a', font: 'Manrope, sans-serif', a: 'Made to', b: 'outlast trends.' },
  { id: 'pulse', style: 'code', name: 'Pulse', kind: 'Fitness tracking app', bg: '#08090b', accent: '#c6ff3d', ink: '#f1f3f5', font: 'Sora, sans-serif', a: 'Move', b: 'every day.' },
];
