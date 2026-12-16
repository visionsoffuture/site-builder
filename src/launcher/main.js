import '../stage/fonts.js';
import '../sites/base.css';
import './launcher.css';
import { SITES } from '../sites/registry.js';
import { photo } from '../photos/files.js';
import { build } from '../engine/builder.js';

const params = new URLSearchParams(location.search);
const v = ['reel','phone','crowd'].includes(params.get('v')) ? params.get('v') : 'web';
const mode = {web:'desktop',reel:'reel',phone:'device',crowd:'crowd'}[v];
const list = SITES.filter(s => v!=='crowd' || s.crowd);
document.body.classList.add('is-' + v);
for (const a of document.querySelectorAll('.l-tabs a')) {
  a.href = a.dataset.v === 'web' ? '/' : '/?v=' + a.dataset.v;
  if (a.dataset.v === v) { a.classList.add('is-on'); a.setAttribute('aria-current','page'); }
}
const [title,subtitle,lead] = {
  web:['Websites that','build themselves.','Desktop builds with live code, from the first grid line to the finished page.'],
  reel:['Websites for','vertical video.','The original websites, composed for a 9:16 frame. Play one build or watch the full collection.'],
  phone:['From brand','to app.','Watch each app launch, assemble and switch screens. Try the tabs and swipe between views after the build.'],
  crowd:['A canvas for','the whole team.','Follow a crew of cursors as they piece together a desktop site.'],
}[v];
document.querySelector('.l-title').innerHTML = title+' <em>'+subtitle+'</em>';
document.querySelector('.l-lead').textContent = list.length+' projects · '+lead;
const studio = (id,layout=mode) => '/studio.html?mode='+layout+'&site='+id;
const play = id => ({
  web:'/web/'+id+'.html',
  reel:'/reel.html?v=web&site='+id,
  phone:'/device.html?site='+id,
  crowd:'/crowd/'+id+'.html',
})[v];
const button = (href,text,hot=false) => '<a class="l-btn'+(hot?' l-btn--hot':'')+'" href="'+href+'" data-b="pop">'+text+'</a>';
const rec = '<i class="rec"></i>';
document.querySelector('.l-play').innerHTML = [
  button(studio(list[0].id),rec+'4K Recorder',true),
  button(play(list[0].id),'Play '+list[0].name+' →'),
  v==='phone'||v==='reel' ? button(play('all'),'Play all') : '',
  v==='phone' ? button('/reel.html?site=all','App reels · 9:16')+button('/reel.html?site=all&record','Record montage') : '',
  button('/photos.html','Photos'),
].join('');
const link = (href,text) => '<a href="'+href+'">'+text+'</a>';
document.querySelector('.l-grid').innerHTML = list.map((s,i)=>{
  const vars = '--a:'+s.bg+';--b:'+s.accent+';--c:'+s.ink+';--f:'+s.font.replaceAll('"',"'");
  const hero = photo(s.id,'hero')?.url;
  const art = (hero ? '<img loading="lazy" src="'+hero+'" alt="">' : '<b></b>')+
    '<span class="l-txt">'+s.a+'<br><i>'+s.b+'</i></span>';
  const prev = v==='phone' ? '<span class="l-handset"><span class="l-island"></span>'+art+'<span class="l-tabbar"><i></i><i></i><i></i></span></span>'
    : '<span class="l-chrome"><i></i><i></i><i></i></span>'+art;
  const actions = [
    link(play(s.id),v==='phone'?'App':v==='reel'?'9:16':'Build'),
    link(studio(s.id),rec+'Record'),
    v==='phone' ? link('/reel.html?site='+s.id,'9:16')+link(studio(s.id,'app'),rec+'App reel') : '',
    v==='web' ? link('/reel.html?v=web&site='+s.id,'9:16') : '',
    v==='reel'||v==='crowd' ? link('/web/'+s.id+'.html','Web') : '',
    link(play(s.id)+(play(s.id).includes('?')?'&':'?')+'static','Static'),
  ].join('');
  return `<article class="l-card" data-b="box" style="${vars}">
    <a class="l-prev l-prev--${v==='phone'?'phone':'web'}" href="${play(s.id)}" data-b="media">${prev}<em>${String(i+1).padStart(2,'0')}</em></a>
    <h2 data-b="type">${s.name}</h2><p>${s.kind}</p>
    <div class="l-actions" data-b="stagger">${actions}</div></article>`;
}).join('');

if (params.has('build') || params.has('record')) {
  document.documentElement.dataset.style='code';
  build({file:v==='web'?'index.html':'index.html?v='+v,speed:1.6});
}
