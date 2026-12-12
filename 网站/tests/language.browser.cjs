'use strict';
const assert = require('node:assert/strict');
const {pw, launchOptions} = require('../tools/browser-runtime.cjs');
const {pathToFileURL} = require('node:url');
const path = require('node:path');

(async () => {
  const browser = await pw.chromium.launch(launchOptions('chromium'));
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(/^https?:/, route => route.abort());
    for (const width of [375, 1280]) {
      await page.setViewportSize({width, height: 850});
      for (const route of ['index.html#works','index.html#home','index.html#about','plug.html','formlab.html']) {
        const [file, hash] = route.split('#');
        const url = pathToFileURL(path.join(__dirname, '..', file));
        url.hash = hash || '';
        await page.goto(url.href, {waitUntil:'domcontentloaded'});
        for (const [lang, label] of Object.entries({'en':'Translated by AI','ko':'AI 번역','zh-Hant':'AI 翻譯','zh-CN':''})) {
          await page.selectOption('#site-language', lang);
          await page.evaluate(() => document.querySelectorAll('details').forEach(node => node.open = true));
          const credits = await page.locator('.translation-credit:visible').allTextContents();
          const count = hash === 'works' ? 9 : hash === 'home' ? 4 : 1;
          assert.deepEqual(credits, Array(label ? count : 0).fill(label), route + lang);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
          if (lang === 'en' || lang === 'ko') {
            const text = await page.locator('body').innerText();
            assert.doesNotMatch(text.replace('简体中文','').replace('繁體中文',''), /[一-龥]/);
          }
        }
        if (hash === 'works') {
          await page.fill('#search', '空间解谜');
          await page.selectOption('#site-language', 'en');
          assert.equal(await page.inputValue('#search'), '空间解谜');
          assert.ok(await page.locator('.project-card:visible').count());
          await page.reload({waitUntil:'domcontentloaded'});
          assert.equal(await page.inputValue('#site-language'), 'en');
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log('Portfolio translations passed at 375px and 1280px.');
  } finally {
    await browser.close();
  }
})();
