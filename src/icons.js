/* [INPUT]: 工作台按钮、系统分组键和双语操作文案
[OUTPUT]: lineIcon、setAction、setPlayback 和 decorateDesk
[POS]: 共用线性图标与操作状态的渲染入口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const linePaths={
  'fold-left':'M3 4H21V20H3ZM9 4V20',
  'fold-right':'M3 4H21V20H3ZM15 4V20',
  'focus-view':'M9 3H4V8M15 3H20V8M9 21H4V16M15 21H20V16M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  'search-trigger':'M16 16l5 5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
  't-pose':'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 9l9 2 9-2M12 11v4l-5 7m5-7 5 7',
  't-labels':'M3 4h9l9 9-8 8-10-10ZM7 8h1',
  't-spin':'M5 10a9 5 0 1 1-1 6m-2 3 1-5 5 1M12 2v8m0 6v6',
  't-about':'M4 3h12a3 3 0 0 1 3 3v15H6a2 2 0 0 1-2-2Zm0 16a2 2 0 0 1 2-2h13M8 7h7m-7 4h4',
  'layers-toggle':'m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  'reset-view':'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  't-full':'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  'home':'m12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5m-9 5v10M7.5 4.5l9 5V14',
  sensors:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  actuators:'M4 18l5-10 10 8M7 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  computing:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22',
  energy:'M14 2L4 14H11L10 22L20 10H13Z',
  menu:'M3 5h18M3 12h18M3 19h18',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.4',
  language:'M2 5h12M8 2v3M5 8c1 3 4 6 7 7M12 5c-1 5-5 10-10 12m10 4 5-13 5 13m-8-5h6',
  motion:'M2 12h5l3-9 4 18 3-9h5',
  factory:'M3 21V10l6-4v5l6-5v5l2-8h3l1 18ZM7 16h1m3 0h1m3 0h1',
  chain:'M9 9h6v6H9ZM2 2h5v5H2Zm15 15h5v5h-5ZM7 7l2 2m6 6 2 2M17 2h5v5h-5ZM15 9l2-2',
  path:'M8 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 0h10a3.5 3.5 0 0 1 0 7H6a3.5 3.5 0 0 0 0 7h10m6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  guide:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  cut:'M3 8l9-5 9 5v9l-9 5-9-5ZM3 8l9 5 9-5m-9 5v9M8 22l9-20',
  isolate:'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6M8 8h8v8H8z',
  assemble:'M2 12h7m-4-4 4 4-4 4m17-4h-7m4-4-4 4 4 4M12 4v16',
  explode:'M9 12H2m4-4-4 4 4 4m9-4h7m-4-4 4 4-4 4M12 4v16',
  play:'M6 4l14 8-14 8Z',
  pause:'M7 4v16M17 4v16',
  close:'M5 5l14 14M19 5 5 19',
  back:'M21 12H3m7-7-7 7 7 7',
  prev:'M15 5l-7 7 7 7',
  next:'M9 5l7 7-7 7',
  flip:'M3 8h18l-4-4m4 12H3l4 4'
};
function lineIcon(name){
  return `<svg class="line-icon" data-glyph="${name}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${linePaths[name]}"/></svg>`;
}
function setAction(button,name,label){
  if(button.firstElementChild?.dataset.glyph!==name){
    button.innerHTML=lineIcon(name);
    button.append(document.createTextNode(label));
  }else if(button.lastChild.data!==label)button.lastChild.data=label;
}
function setPlayback(button,playing,replay=false){
  if(playing)setAction(button,'pause',tr('暂停','Pause'));
  else if(replay)setAction(button,'reset-view',tr('重播','Replay'));
  else setAction(button,'play',tr('播放','Play'));
}
function decorateDesk(){
  const tools=['fold-left','fold-right','focus-view','search-trigger','t-pose','t-labels',
    't-spin','t-about','layers-toggle','reset-view','t-full','home','language','guide'];
  const nav={'catalog-toggle':'menu','spec-menu':'info',anatomy:'home','t-drive':'actuators',
    't-lab':'motion','factory-nav':'factory','chain-nav':'chain'};
  for(const id of [...tools,...Object.keys(nav)]){
    const button=$('#'+id);
    if(!button.querySelector('.line-icon'))button.insertAdjacentHTML('afterbegin',lineIcon(nav[id]||id));
  }
}
