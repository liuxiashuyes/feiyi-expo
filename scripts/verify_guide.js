const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 414, height: 896 }, deviceScaleFactor: 2 });
  const errs = [];
  page.on('pageerror', e => errs.push('EXC: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('ERR: ' + m.text()); });

  await page.goto('http://127.0.0.1:5174/#/pages/guide/index', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2500);

  const info = await page.evaluate(() => {
    const v = document.querySelector('video');
    return {
      url: location.href,
      hasVideo: !!v,
      src: v ? v.getAttribute('src') : null,
      duration: v ? v.duration : null,
      readyState: v ? v.readyState : null,
      networkState: v ? v.networkState : null,
      error: v && v.error ? v.error.code : null,
      poster: v ? v.getAttribute('poster') : null,
      subCount: document.querySelectorAll('.sub').length,
      title: (document.querySelector('.meta-title') || {}).innerText,
      stageH: (document.querySelector('.stage') || {}).clientHeight
    };
  });
  console.log(JSON.stringify(info, null, 1));

  await page.screenshot({ path: 'E:/前端工程文件/大作业/feiyi-expo/assets/dh/verify_top.png' });

  // 播放 3 秒，检查 currentTime 推进
  await page.evaluate(async () => {
    const v = document.querySelector('video');
    v.muted = true;
    try { await v.play(); } catch (e) { return 'play-failed:' + e.message; }
  });
  await page.waitForTimeout(3200);
  const after = await page.evaluate(() => {
    const v = document.querySelector('video');
    return { t: v.currentTime, paused: v.paused, active: document.querySelectorAll('.sub.active').length };
  });
  console.log('after play:', JSON.stringify(after));

  await page.screenshot({ path: 'E:/前端工程文件/大作业/feiyi-expo/assets/dh/verify_playing.png' });

  // 点击第 6 句跳转
  await page.evaluate(() => {
    const subs = document.querySelectorAll('.sub');
    if (subs[3]) subs[3].click();
  });
  await page.waitForTimeout(1200);
  const seeked = await page.evaluate(() => document.querySelector('video').currentTime);
  console.log('after seek to line6:', seeked);

  await page.screenshot({ path: 'E:/前端工程文件/大作业/feiyi-expo/assets/dh/verify_seek.png', fullPage: true });

  console.log('errors:', errs.length ? errs : 'none');
  await browser.close();
})();
