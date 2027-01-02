// [INPUT]: Playwright 离线页面与点击操作
// [OUTPUT]: 姿态面板互斥、首页行走标注位置和关节跟踪断言
// [POS]: check.cjs 的整机导览回归
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const assert=require('node:assert/strict');
module.exports=async function checkTour(page,click){
  await click('#t-pose');
  assert(await page.isVisible('#pose') && !await page.isVisible('#catalog'));
  await click('#presets button:last-child');
  await click('#home');
  assert(await page.isVisible('#catalog') && !await page.isVisible('#pose'));
  await page.waitForSelector('#tour button:visible');
  const result=await page.evaluate(async()=>{
    const labels=[...document.querySelectorAll('#tour button')];
    const knee=document.querySelector('#tour g:last-child .dot');
    const positions=new Set(),tips=new Set();
    const start=performance.now();
    // One full cycle at 0.85 Hz, including changes of support leg.
    do{
      await new Promise(requestAnimationFrame);
      positions.add(labels.map(el=>{
        const {x,y}=el.getBoundingClientRect();
        return [x,y];
      }).join());
      tips.add(knee.getAttribute('cy'));
    }while(performance.now()-start<1300);
    return {labels:labels.length,positions:positions.size,tips:tips.size};
  });
  assert.equal(result.labels,5);
  assert.equal(result.positions,1,'Walking must leave every label stationary');
  assert(result.tips>2,'The knee marker must still follow the gait');
  await page.reload();
  await page.waitForFunction(()=>window.__g1);
  return result;
};
