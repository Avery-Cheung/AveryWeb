// The original text is the key. New, unlisted content stays exactly as authored.
(() => {
  'use strict';
  const languages = [
    ['zh-CN', '简体中文', 'zh_CN'],
    ['zh-Hant', '繁體中文', 'zh_TW'],
    ['en', 'English', 'en_US'],
    ['ko', '한국어', 'ko_KR']
  ];
  const messages = new Map(window.AVERY_TRANSLATIONS.map(row => [row[0], row]));
  const storageKey = 'avery-language';
  const indexOf = code => Math.max(0, languages.findIndex(([lang]) => lang === code));
  function preference() {
    try { return indexOf(localStorage.getItem(storageKey)); }
    catch { return 0; }
  }
  let current = preference();
  function t(source, params) {
    const message = messages.get(source)?.[current] ?? source;
    return params ? message.replace(/\{(\w+)\}/g, (token, key) => params[key] ?? token) : message;
  }
  // Search every language so a query still works after switching.
  function searchText(values) {
    return values.flatMap(value => messages.get(value) || [value]).join(' ').toLowerCase();
  }
  function markTranslation(heading) {
    const label = document.createElement('small');
    label.className = 'translation-credit';
    label.textContent = t('AI 翻译');
    label.hidden = current === 0;
    heading.after(label);
    return label;
  }
  window.AveryI18n = Object.freeze({t, searchText, markTranslation});

  // Capture only translated nodes in the original HTML, before the app renders.
  // Updating individual text nodes preserves links, line breaks and event handlers.
  const bindings = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const source = node.data.trim();
    if (messages.has(source)) bindings.push(() => { node.data = t(source); });
  }
  for (const attr of ['aria-label', 'placeholder', 'alt', 'content']) {
    for (const node of document.querySelectorAll('[' + attr + ']')) {
      const source = node.getAttribute(attr);
      if (messages.has(source)) bindings.push(() => node.setAttribute(attr, t(source)));
    }
  }

  for (const heading of document.querySelectorAll('.case-heading h1, #about > h2, #experience-heading')) {
    const label = markTranslation(heading);
    bindings.push(() => {
      label.hidden = current === 0;
      label.textContent = t('AI 翻译');
    });
  }

  const control = document.createElement('label');
  control.className = 'language-picker';
  const select = document.createElement('select');
  select.id = 'site-language';
  for (const [code, name] of languages) {
    const option = new Option(name, code);
    option.lang = code;
    select.add(option);
  }
  control.append(select);
  (document.querySelector('.topbar') || document.body).append(control);

  function apply(index) {
    const changed = current !== index;
    current = index;
    const [code, , locale] = languages[current];
    document.documentElement.lang = select.value = code;
    document.querySelector('meta[property="og:locale"]')?.setAttribute('content', locale);
    select.setAttribute('aria-label', t('切换语言'));
    for (const update of bindings) update();
    if (changed) window.dispatchEvent(new CustomEvent('avery:language-changed'));
  }
  apply(current);
  select.addEventListener('change', () => {
    apply(indexOf(select.value));
    try { localStorage.setItem(storageKey, select.value); } catch { /* Session only. */ }
  });
  // A page restored from the back-forward cache may have an older preference.
  window.addEventListener('pageshow', event => {
    if (event.persisted) apply(preference());
  });
})();
