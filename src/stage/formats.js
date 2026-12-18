// 4K Screen Recorder v7.2, capture.py (55be216): PRESETS, SIZES and FPS_LIST.
// Sizes here describe output pixels. The layout viewport stays fixed at every quality.
export const presets = {
  eco: ['Eco',720,30,6500],
  daily: ['Balanced',1080,30,12000],
  light: ['Smooth HD',1080,60,15000],
  tutorial: ['4K',2160,30,30000],
  smooth: ['Smooth 4K',2160,60,50000],
};
export const modes = {
  desktop: 'Desktop web',
  reel: 'Web reel',
  app: 'App reel',
  device: 'App + code',
  crowd: 'Multiplayer',
};
export const rates = [24,30,60];
export const sizes = [720,1080,1440,2160];
export const speeds = [.75,1,1.5,2,3,4];
export function dimensions(mode,size) {
  const portrait = mode === 'app' || mode === 'reel';
  const viewport = portrait ? {width:432,height:768} : {width:1440,height:810};
  const scale = size / (portrait ? 432 : 810);
  return {viewport, scale, width:Math.round(viewport.width*scale), height:Math.round(viewport.height*scale)};
}

export function sceneURL({site,mode,speed,hud,codePosition}, render = false) {
  const params = new URLSearchParams({speed});
  if (codePosition && (mode === 'app' || mode === 'device')) params.set('codePosition',codePosition);
  if (render) params.set('render','1');
  if (!hud) params.set('hud','0');
  if (mode === 'app') params.set('player','reel');
  if (mode === 'reel') {
    params.set('format','reel');
    params.set('overview','0');
  }
  if (mode === 'device') return '/device.html?site=' + site + '&' + params;
  const dir = mode === 'crowd' ? 'crowd' : mode === 'app' ? 'phone' : 'web';
  return '/' + dir + '/' + site + '.html?' + params;
}
