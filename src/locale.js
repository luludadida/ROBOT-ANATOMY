/* [INPUT]: 双语教材、工作台、界面词表和部件导览
[OUTPUT]: 文本翻译及无刷新语言切换
[POS]: 单页模块的本地化入口
[PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md */
const languageKey = 'g1-demo-language';
let zh = true;
try { zh = localStorage.getItem(languageKey) !== 'en'; } catch {}
let INFO = zh ? window.G1_INFO_ZH : window.G1_INFO;
const tr = (cn, en) => zh ? cn : en;
const dictionary = window.G1_STRINGS;
function translate(text) {
  const key = text.trim();
  if (!zh || !key) return text;
  let value = Object.hasOwn(dictionary,key) ? dictionary[key] : undefined;
  if (value === undefined) {
    value = key;
    for (const [pattern, replacement] of window.G1_PATTERNS || []) value = value.replace(pattern,replacement);
  }
  return text.replace(key, () => value);
}
// Static nodes keep their original wording when the language changes.
const original = new WeakMap();
function localize(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const node = walker.currentNode;
    if(!original.has(node)) original.set(node,node.data);
    node.data = translate(original.get(node));
  }
  for(const el of root.querySelectorAll('[title],[aria-label]')){
    for (const name of ['title','aria-label']){
      const attr = el.getAttributeNode(name);
      if(!attr) continue;
      if(!original.has(attr)) original.set(attr,attr.value);
      attr.value = translate(original.get(attr));
    }
  }
}
function localizeShell(){
  document.documentElement.lang = tr('zh-CN','en');
  document.title = "Demo · " + tr('宇树 G1 解剖实验室 · G1 Anatomy Lab','G1 Anatomy Lab · Unitree G1');
  for(const id of ['top','modes','views','credit','hint','titleblock','busy']) localize($('#'+id));
  $('#stage').setAttribute('aria-label',translate('3D model of the Unitree G1 humanoid robot'));
  $('#language').textContent=tr('EN','简中');
  $('#language').lang=tr('en','zh-CN');
  $('#language').title=tr('English','简体中文');
  labelDesk();
}
function switchLanguage(){
  zh = !zh;
  try { localStorage.setItem(languageKey,tr('zh-CN','en')); } catch {}
  INFO = zh ? window.G1_INFO_ZH : window.G1_INFO;
  localizeShell(); buildTour();
  const openGroups = [...document.querySelectorAll('.grp')].map(el=>el.open);
  $('#presets').replaceChildren(); $('#jointGroups').replaceChildren();
  buildPosePanel(); syncSliders();
  document.querySelectorAll('.grp').forEach((el,i)=>el.open=openGroups[i]);
  dimLabels.forEach(({el})=>localize(el));
  jointLabels.forEach(({el,J})=>el.textContent=jointLabel(J));
  renderLegend();
  if(!ins.hidden) select(state.sel);
  if(lab.active) renderLab();
  $('#tip').hidden=true;
}
function jointLabel(J){
  return translate((J.side ? J.side[0]+' ' : '')+INFO.joints[J.key].title.toLowerCase());
}
