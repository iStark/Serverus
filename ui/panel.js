window.serverusI18n.ready.then(({ L, locale, code: languageCode, picker }) => {
  const $ = (s) => document.querySelector(s)
  const demo = document.documentElement.dataset.mode === 'demo'
  const portal = document.documentElement.dataset.mode === 'portal'
  if (demo) window.demoStrings = L
  const shell = $('#shell'),
    modal = $('#modal')
  const params = new URLSearchParams(location.hash.slice(1))
  const access = params.get(portal ? 'invite' : 'access')
  if (access && !demo) {
    sessionStorage.setItem('serverus-access', access)
    history.replaceState(null, '', location.pathname)
  }
  window.addEventListener('hashchange', () => {
    if (!demo && location.hash.startsWith(portal ? '#invite=' : '#access=')) location.reload()
  })
  const onWindows = /Windows/.test(navigator.userAgent)
  let overview,
    current =
      new URLSearchParams(location.search).get('page') || sessionStorage.getItem('serverus-page') || 'home',
    containers,
    environments,
    dockerError = '',
    busy = false
  let stopEditor
  const pages = {
    isolation: ['shield-check', L.isolation],
    addresses: ['network', L.ipPool],
    sections: ['layout-dashboard', L.sections],
    zones: ['network', L.zonesTitle],
    git: ['network', L.gitTitle],
    host: ['server', L.hostTools],
    web: ['globe', L.webRules],
    apps: ['blocks', L.appsNav],
    onboarding: ['users', L.portalNav],
    mail: ['send', L.mailNav],
    publisher: ['shield-check', L.licenseNav],
    home: ['layout-dashboard', L.overview],
    sites: ['globe', L.sites],
    files: ['files', L.files],
    databases: ['database', L.databases],
    accounts: ['users', L.accounts],
    billing: ['wallet', L.billingNav],
    hosting: ['globe', L.domains],
    backups: ['hard-drive', L.backups],
    cloud: ['cloud', L.cloudNav],
    gpu: ['cpu', L.gpuNav],
    security: ['shield-check', L.securityNav],
    services: ['credit-card', L.servicesNav],
    assistant: ['sparkles', L.aiNav],
    catalog: ['puzzle', L.moduleStore],
    monitor: ['activity', L.monitor],
    proxmox: ['server', 'Proxmox VE'],
    nodes: ['network', L.nodesNav],
    environments: ['terminal', L.environments],
    docker: ['container', 'Docker'],
    log: ['history', L.eventLog],
    api: ['code-xml', L.apiAndMcp],
    settings: ['sliders-horizontal', L.settings],
  }
  const actions = {
    create: L.created,
    update: L.updated,
    start: L.started,
    stop: L.halted,
    rollback: L.rolledBack,
    delete: L.deleted,
  }
  const enabled = (k) => !!overview.modules?.[k]
  const esc = (s) =>
    String(s ?? '').replace(
      /[<>"'&]/g,
      (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[c],
    )
  const icon = (i) => `<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${i}"/></svg>`
  const logo = `<a class="brand" href="${demo ? '../' : './'}"><img src="assets/logo.svg" alt="">Serverus</a>`
  const btn = (a, t, i, cls = '', name = '') =>
    `<button type="button" class="btn ${cls}" data-action="${a}" data-name="${esc(name)}">${i ? icon(i) : ''}${t}</button>`
  const small = (a, t, i, name = '') =>
    `<button type="button" title="${t}" aria-label="${t}" class="square" data-action="${a}" data-name="${esc(name)}">${icon(i)}</button>`
  const nav = (key, label) =>
    `<button type="button" data-action="go" data-name="${key}" class="${key === current ? 'selected' : ''}" ${key === current ? 'aria-current="page"' : ''} title="${esc(pages[key][1])}">${icon(pages[key][0])}<span>${label || pages[key][1]}</span></button>`
  const when = (stamp) =>
    new Date(stamp * 1000).toLocaleString(locale, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  const size = (n) =>
    n >= 1048576
      ? (n / 1048576).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB'
      : n >= 1024
        ? Math.ceil(n / 1024) + ' KB'
        : n + ' B'
  const status = (on) => `<span class="pill ${on ? 'on' : ''}">${on ? L.running : L.stopped}</span>`
  const code = (id, text) =>
    `<div class="snippet"><pre id="${id}">${esc(text)}</pre>${small('copy', L.copy, 'copy', id)}</div>`
  const project = (n) => overview.projects.find((p) => p.name === n)
  const canSee = (key) =>
    (key === 'cloud' && !overview.scope) ||
    (key === 'security' && (!overview.scope || overview.identity)) ||
    (['gpu', 'services'].includes(key) && (!overview.scope || overview.buyer)) ||
    ['home', 'sites', 'files', 'log'].includes(key) ||
    (!overview.scope &&
      (['sections', 'git', 'host', 'web', 'zones', 'isolation', 'addresses'].includes(key) ||
        key === 'assistant' ||
        key === 'settings' ||
        key === 'api' ||
        [
          'apps',
          'onboarding',
          'mail',
          'publisher',
          'catalog',
          'nodes',
          'accounts',
          'billing',
          'hosting',
          'backups',
        ].includes(key) ||
        enabled(key === 'databases' ? 'docker' : key)))
  document.documentElement.dataset.theme = localStorage.getItem('serverus-theme') || 'light'

  function notify(text) {
    document.querySelectorAll('.toast').forEach((t) => t.remove())
    const el = document.createElement('div')
    el.className = 'toast'
    el.role = 'status'
    el.textContent = text
    ;(modal.open ? modal : document.body).append(el)
    setTimeout(() => el.remove(), 3600)
  }
  function show(title, contents) {
    modal.innerHTML =
      small('close', L.close, 'x').replace('square', 'square close') +
      `<h2 id="modal-title">${esc(title)}</h2>${contents}<p class="error" role="alert"></p>`
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
  }
  function fail(err) {
    if (modal.open) modal.querySelector('.error').textContent = err.message
    else notify(err.message)
  }
  function publicLogin() {
    shell.innerHTML = `<div class="signin box">${logo}${picker}<h1>${L.clientArea}</h1>${workspace.signin()}<div class="buttons">${btn('biz-register', L.register, 'plus')}</div></div>`
  }
  async function request(path, body, method) {
    if (demo) return simulate(path, body)
    const headers = {
      'X-Serverus-Lang': languageCode,
      Authorization: 'Bearer ' + (sessionStorage.getItem('serverus-access') || ''),
    }
    if (body) headers['Content-Type'] = 'application/json'
    const res = await fetch('/api/v1/' + path, {
      method: method || (body ? 'POST' : 'GET'),
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
    if (res.status === 401 && path !== 'signin') {
      sessionStorage.removeItem('serverus-access')
      modal.close()
      if (portal) publicLogin()
      else
        shell.innerHTML = `<div class="signin box">${logo}${picker}<h1>${L.loginTitle}</h1>${workspace.signin()}<details><summary>${L.privateLink}</summary><p>${L.ownerLink}</p>${code('login', onWindows ? '.\\serverus.exe login' : './serverus login')}<p>${L.requestLink}</p></details></div>`
      throw Error(L.loginTitle)
    }
    const text = await res.text()
    let data
    try {
      data = JSON.parse(text)
    } catch {
      throw Error(text || L.noResponse)
    }
    if (!res.ok) throw Error(data.error || L.failed)
    return data
  }
  const commercial = window.serverusCommercial({
    L,
    locale,
    btn,
    small,
    icon,
    esc,
    show,
    done,
    request,
    size,
    demo,
    code,
    when,
    enabled,
    onWindows,
  })
  const workspace = window.serverusWorkspace({
    L,
    btn,
    small,
    icon,
    esc,
    show,
    done,
    request,
    overview: () => overview,
    size,
    demo,
    code,
    status,
    onWindows,
    validName,
  })
  const services = window.serverusServices({
    L,
    locale,
    btn,
    icon,
    esc,
    show,
    done,
    request,
    overview: () => overview,
    size,
    demo,
    code,
    validName,
    notify,
    when,
  })
  const ops = window.serverusOps({
    L,
    $,
    locale,
    btn,
    small,
    icon,
    esc,
    show,
    done,
    request,
    overview: () => overview,
    size,
    demo,
    code,
    validName,
    notify,
    enabled,
    when,
  })
  const hosted = window.serverusHosting({
    L,
    when,
    locale,
    btn,
    small,
    icon,
    esc,
    show,
    done,
    request,
    overview: () => overview,
    size,
    demo,
    code,
    validName,
    notify,
  })
  const canEdit = () => overview.identity?.role !== 'viewer'
  const canControl = () => !overview.identity || overview.identity.role === 'operator'
  const features = window.serverusFeatures({
    L,
    $,
    btn,
    small,
    icon,
    esc,
    code,
    show,
    done,
    request,
    update: refresh,
    canEdit,
    render,
    status,
    size,
    validName,
    demo,
    notify,
    overview: () => overview,
  })
  let mcpTransport
  const wizard = window.serverusFirstRun({
    L,
    $,
    esc,
    icon,
    code,
    btn,
    size,
    request,
    show,
    modal,
    picker,
    demo,
    validName,
    ops,
    overview: () => overview,
    refresh,
    go: (page) => act('go', page),
  })
  async function refresh() {
    overview = await request('overview')
    if (!Object.hasOwn(pages, current) || !canSee(current)) current = 'home'
    if (current === 'api' && enabled('mcp')) mcpTransport = (await request('first-run')).transport
    if (current === 'environments') environments = await request('environments')
    if (portal)
      for (const p of overview.projects) {
        p.url = ''
        p.httpsUrl = ''
      }
    await control.load(current)
    await commercial.load(current)
    await workspace.load(current)
    await services.load(current)
    await ops.load(current)
    await features.load(current)
    await hosted.load(current)
    if (current === 'docker' || current === 'databases') {
      containers = null
      dockerError = ''
      render()
      try {
        containers = await request('containers')
      } catch (e) {
        dockerError = e.message
      }
    }
    render()
  }
  function siteTable(items) {
    if (!items.length)
      return `<div class="empty">${icon('globe')}<h3>${L.firstSite}</h3><p>${L.firstSiteText}</p>${btn('create', L.createSite, 'plus', 'primary')}</div>`
    return `<div class="site-list">${items
      .map(
        (p) => `<div class="row">
    <button class="identity" data-action="detail" data-name="${esc(p.name)}"><span class="badge">${icon('globe')}</span>
    <span><b>${esc(p.name)}</b><small>${demo || portal ? L.localSite : esc(p.url)}</small></span></button>
    ${status(p.running)}<span class="size">${size(p.bytes)}</span><time>${when(p.created)}</time>
    ${small('detail', L.manageSite + ' ' + esc(p.name), 'chevron-right', p.name)}
  </div>`,
      )
      .join('')}</div>`
  }
  function events(count) {
    const events = overview.events.slice(0, count)
    return events.length
      ? events
          .map(
            (
              e,
            ) => `<div class="event">${icon({ create: 'plus', update: 'upload', start: 'play', stop: 'square', delete: 'trash-2', rollback: 'rotate-ccw' }[e.action] || 'sliders-horizontal')}
    <span>${esc(actions[e.action] || [L[e.action.split(' · ')[0]] || e.action.split(' · ')[0], ...e.action.split(' · ').slice(1)].join(' · '))} <b>${esc(e.name)}</b></span><time>${when(e.time)}</time></div>`,
          )
          .join('')
      : `<p class="note">${L.historyEmpty}</p>`
  }
  function heading(t, page) {
    return `<div class="box-title"><h2>${t}</h2>${page ? `<button class="inline" data-action="go" data-name="${page}">${L.all} ${icon('arrow-right')}</button>` : ''}</div>`
  }
  function home() {
    const sites = overview.projects
    const stats = [
      [L.siteCount, sites.length, 1],
      [L.active, sites.filter((p) => p.running).length, 0],
      [L.siteSize, size(sites.reduce((n, p) => n + p.bytes, 0)), 2],
    ]
    return `<div class="stats">${stats.map(([label, value, img]) => `<article><div><span>${label}</span><b>${value}</b></div><img src="assets/solution-${img}.webp" alt=""></article>`).join('')}</div>
    ${hosted.clientQuota()}<div class="box">${heading(L.mySites, 'sites')}${siteTable(sites.slice(0, 5))}</div>
    <div class="lower ${enabled('mcp') ? '' : 'single'}"><div class="box">${heading(L.recent, 'log')}${events(4)}</div>
    ${enabled('mcp') ? `<article class="assistant">${icon('sparkles')}<h2>${L.connectAI}</h2><p>${L.connectAIText}</p>${btn('go', L.configure, 'arrow-up-right', 'white', 'api')}</article>` : ''}</div>`
  }
  function sitesPage() {
    return `<div class="box">${heading(L.sites + ' · ' + overview.projects.length)}
    <label class="search">${icon('search')}<input id="query" type="search" placeholder="${L.searchName}" aria-label="${L.searchSite}"></label>
    <div id="results">${siteTable(overview.projects)}</div></div>`
  }
  function dockerPage() {
    if (dockerError)
      return `<div class="box empty">${icon('container')}<h3>${L.dockerOffline}</h3><p>${L.dockerOfflineHelp}</p>${btn('refresh', L.retry, 'refresh-cw')}
    <a class="inline" href="https://docs.docker.com/get-docker/" target="_blank" rel="noopener noreferrer">${L.getDocker} ${icon('external-link')}</a>
    <details><summary>${L.dockerResponse}</summary><pre>${esc(dockerError)}</pre></details></div>${current === 'databases' ? features.sqlQueue() : ''}`
    if (!containers) return `<div class="box note">${L.dockerConnecting}</div>`
    if (current === 'databases') return features.databases(containers)
    const web = containers.filter(
      (c) => !['postgres', 'mysql', 'mariadb', 'redis'].includes(c.image.split(':')[0]),
    )
    return `<div class="box">${heading(L.containers)}
    ${
      web.length
        ? web
            .map(
              (
                c,
              ) => `<div class="docker-row"><div><b>${esc(c.name)}</b><small>${esc(c.image)} · ${esc(c.ports || L.noPorts)}</small></div>
      ${status(c.running)}<div class="tools">${c.running ? small('docker-stop', L.stop, 'square', c.id) : small('docker-start', L.start, 'play', c.id) + small('docker-confirm', L.delete, 'trash-2', c.id)}</div></div>`,
            )
            .join('')
        : `<p class="note">${L.noContainers}</p>`
    }
    </div><p class="muted">${L.containerScope}</p>`
  }

  const runtimeManager = window.serverusRuntime({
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
    get: () => environments,
    demo,
    editor: envEditor,
  })
  const stacks = {
    node: 'Node.js',
    php83: 'PHP 8.3',
    php84: 'PHP 8.4',
    php85: 'PHP 8.5',
    php: 'PHP',
    'nginx-php': 'Nginx + PHP',
    'apache-php': 'Apache + PHP',
    nginx: 'Nginx',
    apache: 'Apache',
  }
  function environmentsPage() {
    const { servers, tools } = environments
    return `<section class="runtime-grid">${[...tools, { tool: 'node', ready: environments.node }]
      .map(
        ({ tool, version, ready, download }) => `
      <button class="runtime-card" data-action="env-new" data-name="${esc(tool)}">
        <span class="runtime-icon">${icon({ php: 'file-code', node: 'terminal', nginx: 'server', apache: 'layers' }[tool])}</span>
        <span class="runtime-info"><b>${stacks[tool]}</b>${version ? `<span>${esc(version)}</span>` : ''}</span>
        ${icon('plus')}<small>${ready ? L.envReady : download ? L.onDemand : L.unavailable}</small>
      </button>`,
      )
      .join('')}</section>
      <section class="box dev-list">${heading(L.envList)}
      ${
        servers.length
          ? servers
              .map(
                (row) => `<div class="dev-row">
      <div class="dev-name"><b>${esc(row.name)}</b><small>${esc(stacks[row.runtime])} ${runtimeManager.detail(row)}</small></div>
      ${status(row.running)}
      <div class="dev-address">${row.running && !demo ? `<a href="${esc(row.url)}" class="inline" rel="noopener noreferrer" target="_blank">${esc(row.url)} ${icon('external-link')}</a>${row.httpsUrl ? `<a class="inline" rel="noopener noreferrer" target="_blank" href="${esc(row.httpsUrl)}">${esc(row.httpsUrl)} ${icon('external-link')}</a>` : ''}` : `<small>${demo ? L.demo : esc(row.path)}</small>`}</div>
      <div class="tools">${small('file-open', L.files, 'file-code', 'dev:' + row.name)}${runtimeManager.actions(row)}${row.httpsUrl && !demo ? small('rt-cert', L.certificate, 'shield-check', row.name) : ''}${!demo ? small('env-folder', L.folderOpen, 'folder-open', row.name) : ''}
      ${row.running || row.activeServices ? btn('env-stop', L.stop, 'square', '', row.name) : btn('env-start', L.start, 'play', '', row.name) + small('env-confirm', L.archive, 'box', row.name)}</div>
      </div>`,
              )
              .join('')
          : `<div class="empty">${icon('terminal')}<h3>${L.emptyEnv}</h3>
      <p>${L.envHelp}</p>${btn('env-new', L.newEnv, 'plus', 'primary')}</div>`
      }
      </section>
      <section class="box article dev-info"><h2>${L.existingFolder}</h2>
      <p>${L.envHelp}</p>${code('dev-command', (onWindows ? '.\\serverus.exe' : './serverus') + ' dev ./public --runtime nginx-php')}
      <p>${demo ? L.envDemo : L.envTrust}</p></section>`
  }
  function envEditor(stack, preset = {}) {
    show(
      L.newEnv,
      `<form id="env-form">
      <label>${L.projectName}<input required maxlength="48" autocomplete="off" name="project" placeholder="my-app"></label>
      <label>${L.envRuntime}<select name="runtime">${Object.entries(stacks)
        .filter(([k]) => !/^php\d/.test(k))
        .map(
          ([id, title]) =>
            `<option value="${id}" ${id === stack ? 'selected' : ''}>${title}${id === 'php' ? ' · ' + L.envDev : id.includes('-') || id === 'node' ? '' : ' · ' + L.envStatic}</option>`,
        )
        .join('')}</select></label>
      ${runtimeManager.options(preset, true)}<div id="env-plan"></div><p>${L.envSample}</p><p>${demo ? L.envDemo : L.envTrust}</p>
      <div class="buttons"><button class="btn primary">${L.createStart}</button>${btn('close', L.cancel)}</div></form>`,
    )
    envPlan()
  }
  function envPlan() {
    const form = $('#env-form')
    const needed = form.elements.runtime.value.split('-')
    runtimeManager.toggle(needed.includes('php'))
    const { engine, php } = runtimeManager.settings(form)
    const deps =
      engine === 'docker'
        ? []
        : needed
            .map((k) =>
              k === 'node'
                ? { tool: 'node', ready: environments.node }
                : k === 'php' && php
                  ? environments.phpVersions.find((t) => t.tool === 'php' + php.replace('.', ''))
                  : environments.tools.find((t) => t.tool === k),
            )
            .filter(Boolean)
    const missing = deps.some((t) => !t.ready && !t.download)
    $('#env-plan').innerHTML =
      deps
        .map(
          (t) =>
            `<div class="dev-plan"><b>${stacks[t.tool]} ${esc(t.version || '')}</b><span>${t.ready ? L.envReady : t.download ? L.onDemand : L.unavailable}</span>${t.download && t.source ? `<small>${esc(new URL(t.source).hostname)} · ${size(t.bytes)}</small>` : ''}</div>`,
        )
        .join('') +
      (missing
        ? `<p>${L.runtimeMissing}</p>`
        : !demo && deps.some((t) => t.download)
          ? `<p>${L.envDownload}</p>`
          : '')
    form.querySelector('button:not([type])').disabled = missing
  }
  async function envStart(name) {
    show(
      name,
      `<p role="status">${demo ? L.envDemo : L.preparingEnv}</p><progress class="dev-progress"></progress>`,
    )
    try {
      await request('environments/' + name + '/start', {})
      await done()
    } catch (error) {
      await refresh()
      show(
        name,
        `<p>${esc(error.message)}</p><div class="buttons">${btn('env-start', L.retry, 'refresh-cw', 'primary', name)}${btn('close', L.close)}</div>`,
      )
    }
  }

  function apiPage() {
    const mcpBlock = `<div class="box article"><h2>${L.assistantSetup}</h2>
    <p>${L.assistantSetupText}</p>
    <label>${L.projectName}<input id="mcp-name" value="${esc(overview.profile?.project || overview.projects[0]?.name || 'studio')}" required maxlength="48"></label>
    <label class="check"><input type="checkbox" id="allow">${L.allowUpdate}</label>
    ${enabled('environments') ? `<label class="check"><input type="checkbox" id="allow-runtime">${L.rtAllow}</label>` : ''}
    ${code('config', '')}
    <p>${L.toolHelp}</p><p>${L.mcpExtra}</p></div>`
    return (
      (enabled('mcp') ? mcpBlock : '') +
      `<div class="box article"><h2>${L.cli}</h2><p>${L.cliHelp}</p>${code('cli', 'serverus up ./dist --name studio')}</div>
    <div class="box article"><h2>REST API</h2><p>${L.apiCall}</p>${code('api', 'GET ' + (demo ? 'http://127.0.0.1:8787' : location.origin) + '/api/v1/overview\nAuthorization: Bearer <session>')}
    <p>${L.tokenInfo}</p></div>`
    )
  }
  function config() {
    const name = $('#mcp-name').value
    const args = ['mcp', '--project', name]
    if ($('#allow').checked) args.push('--allow-update')
    if ($('#allow-runtime')?.checked) args.push('--allow-runtime')
    $('#config').textContent = validName(name)
      ? JSON.stringify({ mcpServers: { serverus: { ...mcpTransport, args } } }, null, 2)
      : L.slugHelp
  }
  function settings() {
    return `<div class="box article"><h2>${L.firstRun}</h2><p>${L.firstIntro}</p>${btn('first-open', L.firstRun, 'sliders-horizontal')}</div>
    <div class="box article"><h2>${L.modules}</h2>
    <p>${L.moduleHelp}</p>${btn('go', L.moduleStore, 'puzzle', 'primary', 'catalog')}
    ${[
      ['environments', L.environments, L.envSwitch],
      ['docker', 'Docker', L.dockerSwitch],
      ['sharing', L.sharing, L.sharingSwitch],
      ['mcp', L.aiModule, L.mcpSwitch],
    ]
      .map(
        ([k, title, note]) =>
          `<label class="check"><input type="checkbox" data-pref="${k}" ${enabled(k) ? 'checked' : ''}><span>${title}<small>${note}</small></span></label>`,
      )
      .join('')}</div>
    <div class="box article"><h2>Serverus ${ops.edition()} ${esc(overview.version)}</h2><p>${demo ? L.demoInfo : L.localInfo}</p>
    ${demo ? btn('reset', L.resetDemo, 'rotate-ccw') : btn('logout', L.signOutPanel, 'log-out')}</div>`
  }
  const control = window.serverusControl({
    L,
    $,
    esc,
    btn,
    small,
    icon,
    code,
    show,
    done,
    request,
    refresh,
    when,
    size,
    demo,
    pages,
    canSee,
    overview: () => overview,
    act,
  })
  function render() {
    stopEditor?.()
    stopEditor = null
    sessionStorage.setItem('serverus-page', current)
    const client = !!overview.scope
    const member = overview.identity
    const title = client && current === 'home' ? L.myHosting : pages[current][1]
    document.title = title + ' — Serverus' + (demo ? ' · ' + L.demo : '')
    const navTop = $('aside nav')?.scrollTop || 0
    shell.innerHTML = `<aside>${logo}
    <div class="node">${icon('monitor')}<div><b>${client ? L.mini : 'Serverus ' + ops.edition()}</b><small>${client ? esc(member ? member.org + ' / ' + member.username : overview.scope) : esc({ windows: 'Windows', linux: 'Linux', macos: 'macOS' }[overview.os] || overview.os)}</small></div><span></span></div>
    <nav>${nav('home')}${!client ? nav('sections') : ''}${canSee('monitor') ? nav('monitor') : ''}${nav('sites')}${nav('files')}${!client ? nav('git') : ''}${canSee('cloud') ? nav('cloud') : ''}${canSee('gpu') ? nav('gpu') : ''}${canSee('environments') ? nav('environments') : ''}${canSee('docker') ? nav('databases') + nav('docker') : ''}${canSee('nodes') ? nav('nodes') : ''}${nav('log')}
      ${!client ? `<h4>${L.management}</h4>${nav('accounts')}${nav('onboarding')}${nav('billing')}${nav('services')}${canSee('proxmox') ? nav('proxmox') : ''}${nav('hosting')}${nav('isolation')}${nav('addresses')}${nav('zones')}${nav('backups')}${nav('apps')}${nav('mail')}${nav('catalog')}${nav('assistant')}${nav('api')}${nav('host', L.diagNav)}${nav('settings')}` : canSee('services') ? nav('services') : ''}${canSee('security') ? nav('security') : ''}</nav>
    <div class="aside-foot">${demo && !client && document.documentElement.hasAttribute('data-provider') ? `<a href="../provider/">${icon('network')} ${L.providerDemo}</a>` : ''}${demo ? `<a href="../">${icon('arrow-left')} ${L.backToSite}</a>` : btn('logout', L.logout, 'log-out')}<small>Serverus v${esc(overview.version)}</small></div>
    </aside>
    <div class="workspace">
      <header><div class="mobile">${small('menu', L.menu, 'menu')}${logo}</div>
      <span class="breadcrumb">${client ? L.clientArea : L.workspace} ${icon('chevron-right')} <b>${title}</b></span>
      <div class="tools">${picker}${demo ? `<a href="../" class="demo">${L.demo}</a>` : ''}
      ${small('theme', L.theme, document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}
      ${small('refresh', L.refresh, 'refresh-cw')}
      <span class="avatar" title="${client ? L.client : L.owner}">${client ? L.client.slice(0, 1) : L.owner.slice(0, 1)}</span></div></header>
      <main>
        ${
          demo
            ? `<div class="demo-note">${client ? L.asClient : L.demoNote}
          ${client ? btn('owner', L.ownerView) : enabled('sharing') && overview.projects.length ? btn('client', L.clientView, null, '', overview.projects[0].name) : ''}</div>`
            : ''
        }
        ${member ? `<div class="demo-note">${esc(member.org)} / ${esc(member.username)} · ${L[member.role]} · ${esc(member.site)}</div>` : ''}<div class="title"><h1>${title}</h1>
          ${current === 'environments' ? btn('rt-catalog', L.rtManager, 'blocks') + btn('env-new', L.newEnv, 'plus', 'primary') : current === 'home' || current === 'sites' ? (client ? (canEdit() ? btn('update', L.updateSite, 'upload', 'primary', overview.scope) : '') : btn('create', L.createSite, 'plus', 'primary')) : current === 'docker' && containers ? btn('docker-create', L.newContainer, 'plus', 'primary') : ''}
        </div>
        ${{ isolation: hosted.isolation, addresses: hosted.addresses, sections: control.sections, git: control.git, host: control.host, web: control.web, zones: control.zones, apps: commercial.render, mail: commercial.render, onboarding: commercial.render, publisher: commercial.render, cloud: workspace.cloud, gpu: workspace.gpu, security: workspace.security, services: services.services, assistant: services.assistant, catalog: () => '<div class="buttons app-tabs">' + btn('go', L.appsNav, 'blocks', '', 'apps') + btn('go', L.licenseNav, 'shield-check', '', 'publisher') + '</div>' + control.market() + ops.catalog(), monitor: ops.metrics, proxmox: ops.virtual, accounts: hosted.accounts, billing: hosted.billing, hosting: () => hosted.hosting() + services.dns() + ops.deploy(), backups: () => hosted.backups() + ops.schedule(), home, files: features.files, nodes: () => services.nodes() + features.nodes(), databases: dockerPage, sites: sitesPage, environments: environmentsPage, log: () => `<div class="box">${heading(L.history)}${events(50)}</div>`, docker: () => dockerPage() + services.setup(), api: apiPage, settings }[current]()}
      </main>
    </div><button class="shade" data-action="menu" aria-label="${L.closeMenu}"></button>`
    const menu = $('aside nav')
    menu.scrollTop = navTop
    const active = menu.querySelector('.selected')
    if (
      active &&
      (active.offsetTop < navTop || active.offsetTop + active.offsetHeight > navTop + menu.clientHeight)
    )
      menu.scrollTop = active.offsetTop - (menu.clientHeight - active.offsetHeight) / 2
    if (current === 'api' && enabled('mcp')) config()
    if (current === 'files' && $('#source-code') && window.serverusCode && window.ResizeObserver)
      stopEditor = window.serverusCode($('#source-code'), $('.file-head b').textContent, L, () =>
        $('[data-action=fx-save]')?.click(),
      )
  }

  function validName(n) {
    return /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(n)
  }
  function editor(name) {
    const example = `<!doctype html>\n<html lang="${locale}">\n<meta charset="utf-8">\n<title>${L.sampleTitle}</title>\n<body style="padding:10%;font:24px system-ui;background:#ecfaf2;color:#123e2c">\n<h1>${L.sampleHeading}</h1>\n<p>${L.sampleText}</p>\n</body></html>`
    show(
      name ? L.updateSite : L.createSite,
      `<form id="site-form" data-name="${esc(name)}">
    <label>${L.siteName}<input required maxlength="48" autocomplete="off" placeholder="my-site" name="site" value="${esc(name)}" ${name ? 'readonly' : ''}></label>
    <label>${L.source}<select id="source"><option value="html">${L.htmlPage}</option><option value="folder">${L.siteFolder}</option></select></label>
    <label id="html-area">index.html<textarea name="html" rows="7" spellcheck="false">${esc(example)}</textarea></label>
    <label id="folder-area" hidden>${L.rootFolder}<input name="folder" type="file" webkitdirectory multiple><small>${L.folderHint}</small></label>
    ${name ? `<p>${L.replaceInfo}</p>` : ''}
    ${demo ? `<p>${L.demoFiles}</p>` : ''}
    <div class="buttons"><button class="btn primary">${name ? L.updateSite : L.createSite}</button>${btn('close', L.cancel)}</div></form>`,
    )
  }
  function detail(n) {
    const p = project(n)
    if (!p) throw Error(L.siteMissing)
    const toggle = p.running ? btn('stop', L.stop, 'square', '', n) : btn('start', L.start, 'play', '', n)
    show(
      n,
      `<div class="info">${status(p.running)}<p>${L.version} #${p.revision} · ${when(p.created)}</p>
    <p>${L.files} — ${p.files} · ${size(p.bytes)}</p>
    ${portal ? `` : demo ? `<p>${L.noUrl}</p>` : p.running ? `<a class="inline" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.url)} ${icon('external-link')}</a>` : ''}</div>
    ${p.httpsUrl && !demo ? `<div class="site-tls">${p.running ? `<a class="inline" href="${esc(p.httpsUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.httpsUrl)} ${icon('lock-keyhole')}</a>` : ''}<p>${L.localTls}</p>${btn('fx-cert', L.certificate, 'download', '', n)}</div>` : ''}
    <div class="buttons">${canEdit() ? btn('update', L.updateSite, 'upload', 'primary', n) : ''}${btn('file-open', L.files, 'files', '', n)}${canControl() ? toggle : ''}
    ${canControl() && p.rollback ? btn('rollback', L.rollback, 'rotate-ccw', '', n) : ''}</div>
    ${
      overview.scope
        ? ''
        : `<div class="buttons split">${enabled('sharing') ? (demo ? btn('client', L.clientView, 'users', '', n) : btn('share', L.share, 'users', '', n)) : ''}
    ${btn('confirm', L.delete, 'trash-2', 'danger', n)}</div>`
    }`,
    )
  }
  function share(n) {
    show(
      L.share,
      `<p><b>${esc(n)}</b> · ${L.clientRights}</p><p>${L.linkExpiry}</p>
    <div id="share-link"></div><div class="buttons">${btn('issue', L.issue, 'key-round', 'primary', n)}${btn('revoke', L.revoke, 'lock-keyhole', '', n)}</div>`,
    )
  }
  function dockerEditor() {
    show(
      L.newContainer,
      `<form id="docker-form">
    <label>${L.containerName}<input maxlength="48" name="container" required placeholder="web-test"></label>
    <label>${L.image}<select name="image"><option value="nginx:stable-alpine">Nginx · stable-alpine</option><option value="httpd:2.4-alpine">Apache · 2.4-alpine</option></select></label>
    <p>${L.containerLimits}</p>
    <p>${demo ? L.dockerSim : L.dockerPull}</p>
    <div class="buttons"><button class="btn primary">${L.create}</button>${btn('close', L.cancel)}</div></form>`,
    )
  }
  async function pack(form) {
    const files = Object.create(null)
    let bytes = 0,
      count = 0
    async function add(path, blob) {
      bytes += blob.size
      if (++count > 1000 || bytes > 16 * 1024 * 1024) throw Error(L.maxUpload)
      if (demo) {
        files[path] = ''
        return
      }
      const data = new Uint8Array(await blob.arrayBuffer())
      let raw = ''
      for (let i = 0; i < data.length; i += 16384) raw += String.fromCharCode(...data.subarray(i, i + 16384))
      files[path] = btoa(raw)
    }
    if ($('#source').value === 'html') {
      const html = form.elements.html.value
      if (!html.trim()) throw Error(L.emptyHtml)
      await add('index.html', new Blob([html]))
    } else {
      for (const f of form.elements.folder.files) {
        const parts = f.webkitRelativePath.split('/').slice(1)
        if (parts.some((p) => p.startsWith('.') || p === 'node_modules' || p === 'target')) continue
        await add(parts.join('/'), f)
      }
    }
    if (!Object.hasOwn(files, 'index.html')) throw Error(L.indexRequired)
    const replace = !!form.dataset.name
    return demo ? { count, bytes, replace } : { files, replace }
  }
  async function done(message) {
    modal.close()
    await refresh()
    if (message) notify(message)
  }
  document.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (busy) return
    busy = true
    const form = e.target
    const formId = form.getAttribute('id') || ''
    const submit = form.querySelector('button:not([type])')
    const text = submit.textContent
    submit.disabled = true
    submit.textContent = L.wait
    try {
      if (formId.startsWith('ctl-')) return await control.submit(form)
      if (formId === 'rt-form') return await runtimeManager.submit(form)
      if (formId.startsWith('biz-')) return await commercial.submit(form)
      if (formId.startsWith('ws-')) return await workspace.submit(form)
      if (formId.startsWith('svc-')) return await services.submit(form)
      if (formId.startsWith('op-')) return await ops.submit(form)
      if (formId.startsWith('hc-')) return await hosted.submit(form)
      if (formId.startsWith('fx-')) return await features.submit(form)
      if (formId === 'site-form') {
        const name = form.dataset.name || form.elements.site.value.trim()
        if (!validName(name)) throw Error(L.invalidName)
        const data = await pack(form)
        await request('projects/' + name, data, 'PUT')
        await done(data.replace ? L.updated : L.created)
        detail(name)
      } else if (formId === 'env-form') {
        const name = form.elements.project.value.trim()
        if (!validName(name)) throw Error(L.invalidName)
        await request('environments', {
          name,
          runtime: form.elements.runtime.value,
          config: runtimeManager.settings(form),
          services: new FormData(form).getAll('services'),
        })
        await envStart(name)
      } else if (formId === 'docker-form') {
        const name = form.elements.container.value.trim()
        if (!validName(name)) throw Error(L.invalidSlug)
        await request('containers', { name, image: form.elements.image.value })
        await done(L.containerCreated)
      }
    } catch (e) {
      fail(e)
    } finally {
      busy = false
      submit.disabled = false
      submit.textContent = text
    }
  })
  document.addEventListener('input', (e) => {
    const el = e.target
    if (el.id === 'section-query') control.search(el.value)
    if (el.id === 'file-project') features.choose(el.value).catch(fail)
    if (el.form?.id === 'env-form' && ['runtime', 'php', 'engine'].includes(el.name)) envPlan()
    if (el.id === 'query') {
      const filtered = overview.projects.filter((p) => p.name.includes(el.value.trim().toLowerCase()))
      $('#results').innerHTML = filtered.length ? siteTable(filtered) : `<p class="note">${L.noMatches}</p>`
    }
    if (el.id === 'allow-runtime' || el.id === 'allow' || el.id === 'mcp-name') config()
    if (el.id === 'source') {
      $('#html-area').hidden = el.value !== 'html'
      $('#folder-area').hidden = el.value === 'html'
    }
    if (el.dataset.pref) {
      el.disabled = true
      request('modules/' + el.dataset.pref, { enabled: el.checked }, 'PUT')
        .then(refresh)
        .catch((e) => {
          el.checked = !el.checked
          el.disabled = false
          fail(e)
        })
    }
  })
  async function act(a, n, target) {
    if (a.startsWith('ctl-')) return control.action(a.slice(4), n)
    if (a.startsWith('rt-')) return runtimeManager.act(a, n)
    if (a.startsWith('first-')) return wizard.act(a.slice(6), n)
    if (a.startsWith('biz-')) return commercial.act(a, n, target)
    if (a.startsWith('ws-')) return workspace.act(a, n)
    if (a.startsWith('svc-')) return services.act(a, n)
    if (a.startsWith('op-')) return ops.act(a, n)
    if (a.startsWith('hc-')) return hosted.act(a, n)
    if (a.startsWith('fx-')) return features.act(a, n)
    if (a === 'file-open') {
      features.select(n)
      modal.close()
      return act('go', 'files')
    }
    if (['go', 'refresh', 'theme', 'client', 'owner', 'logout'].includes(a) && !features.discard()) return
    switch (a) {
      case 'menu':
        return shell.classList.toggle('expanded')
      case 'go':
        if (!canSee(n)) return
        current = n
        if (new URLSearchParams(location.search).has('page')) {
          const target = new URL(location.href)
          target.searchParams.set('page', n)
          history.replaceState(null, '', target)
        }
        shell.classList.remove('expanded')
        window.scrollTo(0, 0)
        return refresh()
      case 'theme': {
        const k = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
        document.documentElement.dataset.theme = k
        localStorage.setItem('serverus-theme', k)
        return render()
      }
      case 'refresh':
        return refresh()
      case 'copy': {
        const el = document.getElementById(n)
        try {
          await navigator.clipboard.writeText(el.textContent)
          notify(L.copied)
        } catch {
          window.getSelection().selectAllChildren(el)
          notify(L.selected)
        }
        return
      }
      case 'logout':
        if (!demo) await request('security', { action: 'logout' }).catch(() => {})
        sessionStorage.removeItem('serverus-access')
        location.reload()
        return
      case 'close':
        if ($('#db-info') || $('#pair-code') || $('#member-url')) modal.replaceChildren()
        return modal.close()
      case 'create':
        return editor('')
      case 'update':
        return editor(n)
      case 'detail':
        return detail(n)
      case 'share':
        return share(n)
      case 'issue': {
        const result = await request('projects/' + n + '/share', {})
        $('#share-link').innerHTML = code('clientUrl', result.url)
        return
      }
      case 'confirm':
        return show(
          L.deleteSiteQuestion,
          `<p><b>${esc(n)}</b> · ${L.deleteWarning}</p><div class="buttons">${btn('delete', L.deleteSite, 'trash-2', 'danger', n)}${btn('close', L.cancel)}</div>`,
        )
      case 'start':
      case 'stop':
      case 'rollback':
      case 'delete':
      case 'revoke':
        await request('projects/' + n + '/' + a, {})
        return done(actions[a] || L.revoked)
      case 'env-new':
        return envEditor(n || 'php')
      case 'env-start':
        return envStart(n)
      case 'env-folder':
        return request('environments/' + n + '/folder', {})
      case 'env-confirm':
        return show(
          L.archiveEnv,
          `<p>${esc(n)} · ${L.archiveNote}</p><div class="buttons">${btn('env-archive', L.archive, 'box', 'primary', n)}${btn('close', L.cancel)}</div>`,
        )
      case 'env-archive':
      case 'env-stop':
        await request('environments/' + n + '/' + a.slice(4), {})
        return done()
      case 'docker-create':
        return dockerEditor()
      case 'docker-confirm':
        return show(
          L.deleteContainerQuestion,
          `<p>${L.containerLoss}</p><div class="buttons">${btn('docker-delete', L.delete, 'trash-2', 'danger', n)}${btn('close', L.cancel)}</div>`,
        )
      case 'docker-start':
      case 'docker-stop':
      case 'docker-delete':
        await request('containers/' + n + '/' + a.slice(7), {})
        return done(L.containersUpdated)
    }
    if (!demo) return
    if (a === 'reset') resetDemo()
    if (a === 'client') sessionStorage.setItem('client', n)
    if (a === 'owner') sessionStorage.removeItem('client')
    current = 'home'
    return done()
  }
  document.addEventListener('click', async (e) => {
    const target = e.target.closest('[data-action]')
    if (!target || busy) return
    busy = true
    target.disabled = true
    try {
      if (target.dataset.action === 'fx-sql-less') {
        if ($('#sql-columns').children.length > 1) target.closest('.sql-column')?.remove()
        return
      }
      if (target.dataset.action === 'ctl-delrow') {
        target.closest('.zone-row')?.remove()
        return
      }
      await act(target.dataset.action, target.dataset.name, target)
    } catch (e) {
      fail(e)
    } finally {
      busy = false
      target.disabled = false
    }
  })
  modal.addEventListener('cancel', (e) => {
    if (busy) e.preventDefault()
  })
  modal.addEventListener('close', () => {
    if (!modal.open) modal.replaceChildren()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') shell.classList.remove('expanded')
  })
  if (portal && sessionStorage.getItem('serverus-access')?.startsWith('svuser-')) {
    shell.innerHTML = `<div class="signin box">${logo}${picker}<h1>${L.twoFactor}</h1><p>${L.authHelp}</p>${btn('ws-begin', L.configure, 'key-round', 'primary')}${btn('logout', L.cancel)}</div>`
    workspace.act('ws-begin').catch(fail)
    return
  }
  refresh()
    .then(() => {
      if (!portal && !overview.scope && (overview.profile?.pending || (demo && location.hash === '#setup')))
        return wizard.act('open')
    })
    .catch((e) => {
      if ($('.loading'))
        shell.innerHTML = `<div class="signin box">${logo}${picker}<p>${L.offline}</p>${btn('refresh', L.refresh, 'refresh-cw')}</div>`
      if (!$('#ws-signin')) fail(e)
    })
})
