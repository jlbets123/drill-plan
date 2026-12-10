import { chromium } from 'playwright';
const U='https://jlbets123.github.io/drill-plan/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox','--mute-audio'] });
for (const t of ['white','dark']) {
  const ctx = await b.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 });
  const p = await ctx.newPage(); p.on('pageerror',e=>console.log('PAGEERROR',e.message)); p.on('console',m=>{ if(['error','warning'].includes(m.type())) console.log('CONSOLE',m.type(),m.text()); });
  p.on('response',r=>{ if(r.status()>=400) console.log('HTTP',r.status(),r.url()); });
  await p.goto(U); await p.evaluate(()=>localStorage.clear());
  await p.evaluate(t=>localStorage.setItem('drillplan.theme',t),t); await p.reload(); await p.waitForTimeout(600);
  await p.screenshot({path:`/workspace/drill-plan/screenshots/logo-welcome-${t}.png`});
  await p.getByText('Skip, use defaults ›',{exact:true}).click(); await p.waitForTimeout(600);
  await p.screenshot({path:`/workspace/drill-plan/screenshots/logo-header-${t}.png`});
  console.log(t, await p.evaluate(()=>[document.querySelector('link[rel=manifest]').href, [...document.scripts].map(s=>s.src.split('/').pop()).join()]));
  if (t==='white') { // short-screen player: header hidden
    await p.setViewportSize({width:375,height:667}); await p.getByText('Start workout',{exact:true}).click(); await p.waitForTimeout(1200);
    console.log('header visible on player 375x667:', await p.evaluate(()=>getComputedStyle(document.querySelector('header')).display));
  }
  await ctx.close();
}
await b.close();
