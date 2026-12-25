// Files are local to the application. No network service or browser language detection.
window.serverusI18n = (() => {
  const names = {
    en: 'English',
    zh: '简体中文',
    ru: 'Русский',
    de: 'Deutsch',
    fr: 'Français',
    pl: 'Polski',
    ja: '日本語',
  }
  const base = new URL('lang/', document.currentScript?.src || document.baseURI)
  const url = new URL(location.href)
  const requested = (url.searchParams.get('lang') || localStorage.getItem('serverus-lang') || 'en')
    .toLowerCase()
    .split('-')[0]
  const lang = Object.hasOwn(names, requested) ? requested : 'en'
  const read = async (code) => {
    const response = await fetch(new URL(code + '.json', base))
    if (!response.ok) throw Error('Language unavailable')
    const messages = await response.json()
    // All values are plain text. Some are inserted into quoted HTML attributes.
    for (const value of Object.values(messages)) {
      if (typeof value !== 'string' || /[<>"]/.test(value)) throw Error('Invalid language file')
    }
    return messages
  }
  async function init() {
    const en = await read('en')
    const extra = lang === 'en' ? en : await read(lang).catch(() => null)
    const code = extra ? lang : 'en'
    const locale = code === 'zh' ? 'zh-Hans' : code
    const L = Object.freeze({ ...en, ...extra })
    document.documentElement.lang = locale
    if (url.searchParams.has('lang')) localStorage.setItem('serverus-lang', code)
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = L[el.dataset.i18n]
    })
    for (const attr of ['alt', 'title', 'aria-label', 'content']) {
      document
        .querySelectorAll('[data-' + attr + ']')
        .forEach((el) => el.setAttribute(attr, L[el.getAttribute('data-' + attr)]))
    }
    const picker = `<label class="locale-picker" title="${L.language}">
      <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>
      <span>${code.toUpperCase()}</span>
      <select aria-label="${L.language}" data-language>
      ${Object.entries(names)
        .map(
          ([id, label]) =>
            `<option lang="${id}" value="${id}" ${code === id ? 'selected' : ''}>${label}</option>`,
        )
        .join('')}
      </select></label>`
    document.addEventListener('change', (e) => {
      if (!e.target.matches('[data-language]')) return
      const next = e.target.value
      if (!Object.hasOwn(names, next)) return
      localStorage.setItem('serverus-lang', next)
      const target = new URL(location.href)
      target.searchParams.set('lang', next)
      location.replace(target.href)
    })
    return { code, locale, L, picker }
  }
  return { ready: init() }
})()
