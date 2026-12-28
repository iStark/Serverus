window.serverusRuntime = ({
  L,
  $,
  esc,
  btn,
  small,
  show,
  done,
  request,
  refresh,
  code,
  get,
  demo,
  editor,
}) => {
  const labels = {
    php83: 'PHP 8.3',
    php84: 'PHP 8.4',
    php85: 'PHP 8.5',
    nginx: 'Nginx',
    apache: 'Apache',
    node: 'Node.js',
    docker: 'Docker',
    mysql: 'MySQL',
    mariadb: 'MariaDB',
    postgres: 'PostgreSQL',
    redis: 'Redis',
    memcached: 'Memcached',
  }
  const check = (name, text, on, value = 'on') =>
    `<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${on ? 'checked' : ''}>${esc(text)}</label>`
  function options(c = {}, create = false) {
    return `<div class="rt-cols"><label>${L.rtEngine}<select name="engine"><option value="native">${L.rtNative}</option><option value="docker" ${c.engine === 'docker' ? 'selected' : ''}>Docker</option></select></label>
  <div id="rt-php"><label>${L.rtVersionLabel}<select name="php"><option value="">${L.rtDefault}</option>${['8.3', '8.4', '8.5'].map((v) => `<option ${v === c.php ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div></div>
  <details id="rt-tuning"><summary>${L.rtExtensions} · php.ini</summary>
  <div class="rt-checks">${get()
    .extensions.map((e) => check('extensions', e, c.extensions?.includes(e), e))
    .join('')}</div>
  <div class="rt-cols"><label>${L.rtMemory}<input required name="memory" type="number" min="16" max="4096" value="${Number(c.memoryMb ?? 128)}"></label>
  <label>${L.rtUpload}<input required name="upload" type="number" min="1" max="512" value="${Number(c.uploadMb ?? 16)}"></label></div>
  <div class="rt-cols"><label>${L.rtSeconds}<input required name="executionSeconds" type="number" min="1" max="600" value="${Number(c.executionSeconds ?? 30)}"></label>
  <label>${L.rtCacheMb}<input required name="opcacheMb" type="number" min="32" max="256" value="${Number(c.opcacheMb ?? 64)}"></label></div>
  <div class="rt-checks">${check('opcache', 'OPcache', c.opcache)}${check('displayErrors', L.rtErrors, c.displayErrors)}</div></details>
  ${create ? `<details><summary>${L.rtServices}</summary><div class="rt-checks">${['mysql', 'mariadb', 'postgres', 'redis', 'memcached'].map((e) => check('services', labels[e], c.services?.includes(e), e)).join('')}</div><small>${L.rtCacheHelp}</small></details>` : ''}
  ${check('autostart', L.rtAuto, c.autostart)}`
  }
  function toggle(php) {
    for (const id of ['#rt-php', '#rt-tuning']) {
      $(id).hidden = !php
      $(id)
        .querySelectorAll('input,select')
        .forEach((el) => (el.disabled = !php))
    }
  }
  function settings(form) {
    const d = new FormData(form)
    return {
      engine: d.get('engine'),
      php: d.get('php') || null,
      extensions: d.getAll('extensions'),
      memoryMb: Number(d.get('memory') || 128),
      uploadMb: Number(d.get('upload') || 16),
      opcache: d.has('opcache'),
      opcacheMb: Number(d.get('opcacheMb') || 64),
      executionSeconds: Number(d.get('executionSeconds') || 30),
      displayErrors: d.has('displayErrors'),
      autostart: d.has('autostart'),
    }
  }
  function catalog() {
    const { native, images, presets = [] } = get().catalog
    const list = (items, engine) =>
      items
        .map(
          (t) =>
            `<div class="dev-plan"><b>${esc(labels[t.tool] || t.tool)}</b><small>${esc(t.image || t.version || '')}</small>${t.ready ? L.envReady : t.image || t.commands || t.download ? btn('rt-package', L.installApp, 'download', '', engine + '-' + t.tool) : L.firstUnavailable}</div>`,
        )
        .join('')
    show(
      L.rtManager,
      `${presets.length ? `<h3>${L.rtPresets}</h3>${presets.map((p) => btn('rt-preset', esc(p.title), 'plus', '', p.id)).join('')}` : ''}<h3>${L.rtNative}</h3>${list(native, 'native')}<h3>${L.rtImages}</h3>${list(images, 'docker')}`,
    )
  }
  async function act(a, n) {
    if (a === 'rt-catalog') return catalog()
    if (a === 'rt-preset') {
      const p = get().catalog.presets.find((x) => x.id === n)
      return editor(p.runtime, { ...p.config, services: p.services })
    }
    if (a === 'rt-package' || a === 'rt-install') {
      const [engine, tool] = n.split('-')
      const item = get().catalog[engine === 'docker' ? 'images' : 'native'].find((i) => i.tool === tool)
      if (a === 'rt-package')
        return show(
          labels[tool],
          `${code('rt-source', item.commands?.join('\n') || item.source || item.image)}
    <p>${item.commands ? L.firstConsent : demo ? L.envDemo : L.envTrust}</p><div class="buttons">${btn('rt-install', L.installApp, 'download', 'primary', n)}${btn('rt-catalog', L.cancel)}</div>`,
        )
      show(labels[tool], `<progress class="dev-progress"></progress><p>${L.wait}</p>`)
      await request('runtime/install', { tool, engine })
      await refresh()
      return catalog()
    }
    const row = get().servers.find((s) => s.name === n)
    const base = 'environments/' + n + '/'
    if (a === 'rt-edit') {
      show(
        esc(n),
        `<form id="rt-form" data-name="${esc(n)}" data-revision="${esc(row.revision)}">${options(row.config)}
   ${row.credentials ? `<p>${L.rtCreds}</p>${code('rt-file', row.credentials)}` : ''}
   <div class="buttons"><button class="btn primary">${L.save}</button>${row.backup ? btn('rt-restore', L.rtBackup, 'refresh-cw', '', n) : btn('close', L.cancel)}</div></form>`,
      )
      toggle(row.runtime.includes('php'))
      return
    }
    if (a === 'rt-logs') {
      show(esc(n) + ' · ' + L.rtLogs, code('rt-text', '…'))
      const pre = $('#rt-text')
      async function read() {
        if (!pre.isConnected || !$('#modal').open) return
        try {
          const { text } = await request(base + 'logs')
          const bottom = pre.scrollHeight - pre.clientHeight - pre.scrollTop < 12
          if (pre.textContent !== text) pre.textContent = text
          if (bottom) pre.scrollTop = pre.scrollHeight
          setTimeout(read, 2000)
        } catch (e) {
          pre.textContent = e.message
        }
      }
      return read()
    }
    if (a === 'rt-cert') {
      const { pem, url } = await request(base + 'certificate')
      const link = `<a class="btn primary" download="${esc(n)}.pem" href="data:application/x-pem-file,${encodeURIComponent(pem)}">${L.certificate}</a>`
      return show('HTTPS · ' + esc(n), `<p>${L.rtTls}</p>${code('rt-url', url)}${link}`)
    }
    if (['rt-restart', 'rt-restore'].includes(a)) {
      await request(base + a.slice(3), {})
      return done()
    }
  }
  async function submit(form) {
    await request(
      'environments/' + form.dataset.name + '/config',
      { revision: form.dataset.revision, config: settings(form) },
      'PUT',
    )
    await done()
  }
  function actions(r) {
    return (
      small('rt-edit', L.settings, 'sliders-horizontal', r.name) +
      small('rt-logs', L.rtLogs, 'terminal', r.name) +
      (r.running ? small('rt-restart', L.rtRestart, 'refresh-cw', r.name) : '')
    )
  }
  function detail(r) {
    return [
      r.config?.php,
      r.config?.opcache ? 'OPcache' : '',
      r.config?.engine === 'docker' ? 'Docker' : '',
      ...(r.services || []).map((id) => labels[id]),
      r.config?.autostart ? L.rtAuto : '',
    ]
      .filter(Boolean)
      .map(esc)
      .join(' · ')
  }
  return { options, toggle, settings, act, actions, detail, submit }
}
