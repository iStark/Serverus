window.serverusControl = ({
  L,
  $,
  esc,
  btn,
  icon,
  code,
  show,
  done,
  request,
  when,
  size,
  demo,
  pages,
  canSee,
  overview,
  act,
}) => {
  let links = [],
    seconds = 60,
    extras = [],
    cron,
    system = null,
    selected = '',
    rules = null,
    drafts = [],
    replicas
  const art = (key) =>
    `<svg class="section-art" aria-hidden="true"><use href="assets/sections.svg#${esc(key)}"></use></svg>`
  const controls = (label) =>
    `<div class="buttons"><button class="btn primary">${label}</button>${btn('close', L.cancel)}</div>`
  const toggle = (name, label, checked) =>
    `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${label}</label>`
  const monitored = () => overview().modules?.monitor
  const reports = {
    network: L.ipAddresses,
    sockets: L.connections,
    firewall: 'nftables',
    iptables: 'IPTables',
    csf: 'CSF Firewall',
    queue: 'Postfix · ' + L.mailQueue,
    exim: 'Exim · ' + L.mailQueue,
    mail: 'Postfix',
    dns: 'BIND · DNS',
    zones: 'BIND · ' + L.checkDns,
    smart: 'S.M.A.R.T.',
    cron: 'Cron',
    jobs: 'systemd · ' + L.timers,
    alerts: 'Journal · ' + L.eventLog,
    apache: 'Apache · VirtualHost',
    web: 'Nginx · nginx -t',
    mysql: 'MySQL · Processlist',
    clam: 'ClamAV',
  }
  async function load(page) {
    if (overview().scope) {
      extras = []
      links = []
      system = null
      return
    }
    if (page === 'catalog' || page === 'sections') extras = (await request('extensions')).items
    if (page === 'git') {
      const data = await request('git')
      links = data.links
      seconds = data.interval
    }
    if (page === 'host') cron = await request('cron')
    if (page === 'host' || page === 'sections') system = monitored() ? await request('host') : null
    if (page === 'zones') {
      drafts = (await request('zones')).zones
      replicas = await request('replicas')
    }
    if (page === 'web') {
      const all = overview().projects
      if (!all.some((p) => p.name === selected)) selected = all[0]?.name || ''
      rules = selected ? await request('web/' + selected) : null
      reportData = selected ? await request('reports/' + selected + '/' + reportDays) : null
    }
  }
  function sections() {
    const groups = [
      [L.management, ['accounts', 'onboarding', 'isolation', 'billing', 'services', 'settings', 'catalog']],
      [L.webGroup, ['sites', 'web', 'environments', 'files', 'git', 'apps']],
      [L.dataGroup, ['databases', 'docker', 'cloud', 'gpu', 'backups', 'nodes', 'proxmox']],
      [L.commsGroup, ['hosting', 'zones', 'addresses', 'mail', 'security', 'publisher', 'api', 'assistant']],
      [L.hostTools, ['monitor', 'host', 'log']],
    ]
    const tile = (key, text, op = 'go', name = key) =>
      `<button type="button" class="section-tile" data-action="${op}" data-name="${esc(name)}">${art(key)}<span>${esc(text)}</span></button>`
    const extensions = extras.filter((p) => p.enabled && canSee(p.runtime ? 'environments' : p.destination))
    const group = (name, links) =>
      `<section class="box section-group"><h2>${esc(name)}</h2><div class="section-grid">${links}</div></section>`
    return `<div class="section-find">${icon('search')}<input type="search" id="section-query" placeholder="${L.sectionSearch}" aria-label="${L.sectionSearch}"><kbd>Ctrl K</kbd></div>
   <div id="section-directory">${groups
     .map(([label, keys]) =>
       group(
         label,
         keys
           .filter(canSee)
           .map((k) => tile(k, pages[k][1]))
           .join('') +
           (label === L.hostTools ? tile('cron', 'CRON · ' + L.timers, 'ctl-host', 'cron') : '') +
           (label === L.hostTools && monitored()
             ? [
                 ['process', L.processes, 'processes'],
                 ['network', L.connections, 'network'],
                 ['queue', L.mailQueue, 'mail'],

                 ['firewall', L.firewall, 'firewall'],
               ]
                 .filter(
                   ([, , id]) =>
                     id === 'processes' || capabilities(id).some((key) => system?.reports.includes(key)),
                 )
                 .map(([key, text, id]) => tile(key, text, 'ctl-host', id))
                 .join('')
             : '') +
           (label === L.webGroup
             ? tile('check', L.integrity, 'go', 'web') +
               tile('tls', L.httpsRules, 'go', 'web') +
               tile('waf', 'ModSecurity', 'ctl-shortcut', 'waf') +
               tile('console', L.releaseConsole, 'ctl-shortcut', 'console') +
               tile('report', L.trafficReport, 'ctl-shortcut', 'chart')
             : '') +
           (label === L.commsGroup
             ? tile('replica', L.zoneCopies, 'go', 'zones') + tile('ftps', 'FTPS', 'ctl-ftps', 'ftps')
             : '') +
           (label === L.management ? tile('update', L.updatesNav, 'go', 'publisher') : ''),
       ),
     )
     .join('')}
   ${extensions.length ? group(L.extensionsTitle, extensions.map((p) => tile(p.destination || 'environments', p.title, 'ctl-open', p.id)).join('')) : ''}
   <p class="note" hidden id="section-none">${L.noMatches}</p></div>`
  }
  function search(text) {
    const query = text.trim().toLocaleLowerCase()
    let count = 0
    for (const group of document.querySelectorAll('.section-group')) {
      let visible = 0
      for (const button of group.querySelectorAll('.section-tile')) {
        button.hidden = !(
          button.textContent +
          ' ' +
          group.querySelector('h2').textContent +
          ' ' +
          button.dataset.name
        )
          .toLocaleLowerCase()
          .includes(query)
        if (!button.hidden) visible++
      }
      group.hidden = visible === 0
      count += visible
    }
    $('#section-none').hidden = !!count
  }
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && $('#section-query') && !$('#modal').open) {
      e.preventDefault()
      $('#section-query').focus()
    }
    if (e.key === 'Enter' && e.target.id === 'section-query')
      document.querySelector('.section-tile:not([hidden])')?.click()
  })
  function git() {
    return `<article class="box article"><h2>${L.gitLink}</h2><p>${L.gitHelp} · ${seconds} s</p>${btn('ctl-link', L.gitLink, 'plus', 'primary')}</article>
   ${links
     .map(
       (
         r,
       ) => `<article class="box article ctl-source"><h2>${esc(r.name)} <span class="pill ${r.automatic ? 'on' : ''}">${r.automatic ? L.gitAuto : L.gitManual}</span></h2>
   <p>${esc(r.source)}</p><p><b>${esc(r.branch)}</b> · ${esc(r.directory)} · <code>${esc(r.head.slice(0, 12))}</code> · ${when(r.checked)}</p>
   ${r.current !== r.revision || r.problem ? `<p class="ctl-warning">${esc(r.current !== r.revision ? L.gitConflict : r.problem)}</p>` : ''}
   <div class="buttons">${btn('ctl-sync', L.gitSync, 'refresh-cw', 'primary', r.name)}${btn(r.automatic ? 'ctl-pause' : 'ctl-resume', r.automatic ? L.disableNow : L.enableNow, '', '', r.name)}
   ${btn('file-open', L.files, 'files', '', r.name)}${btn('ctl-unlink', L.disconnect, '', '', r.name)}</div></article>`,
     )
     .join('')}`
  }
  function market() {
    return `<h2 class="ctl-title">${L.extensionsTitle}</h2><p class="muted">${L.pkgHelp}</p><div class="ctl-market">${extras
      .map((p) => {
        const op = (a, text, cls = '') => btn('ctl-' + a, text, '', cls, p.id)
        return `<article class="box"><div>${art(p.destination || 'environments')}<small>${p.priceCents ? 'USD ' + (p.priceCents / 100).toFixed(2) : L.freePackage} · v${p.version}</small></div>
       <h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>${!p.licensed ? `<small>${L.licenseError}</small>` : ''}<div class="buttons">
       ${!p.installed ? (p.licensed ? op('install', L.installApp, 'primary') : '') : (p.enabled ? op('open', L.openTool, 'primary') + op('disable', L.disableNow) : p.licensed ? op('enable', L.enableNow) : '') + (p.latest > p.version && p.licensed ? op('update', L.updatesNav) : '') + op('remove', L.delete)}</div></article>`
      })
      .join('')}</div>`
  }

  let reportData,
    reportDays = 7,
    metric = 'requests',
    terminal
  const reportMetrics = {
    requests: L.requests,
    bytes: L.traffic,
    errors: L.reportErrors,
    hits: 'HTTP 304',
    secure: 'HTTPS',
  }
  const periods = { 1: L.periodDay, 7: L.periodWeek, 30: L.periodMonth, 90: L.periodQuarter }
  function chart() {
    const { buckets, step } = reportData
    const format = (n, key = metric) => (key === 'bytes' ? size(n) : n.toLocaleString())
    const max = Math.max(1, ...buckets.map((v) => v[metric]))
    const label = (v) =>
      new Date(v.start * 1000)
        .toISOString()
        .slice(5, step === 3600 ? 16 : 10)
        .replace('T', ' ')
    const totals = Object.entries(reportMetrics)
      .map(([key, title]) => {
        const total = buckets.reduce((n, v) => n + v[key], 0)
        return `<button type="button" class="report-total" data-action="ctl-measure" data-name="${key}" aria-pressed="${key === metric}"><span>${title}</span><b>${format(total, key)}</b></button>`
      })
      .join('')
    const bars = buckets
      .map((v) => {
        const title = label(v) + ' UTC · ' + format(v[metric])
        return `<button type="button" title="${esc(title)}" aria-label="${esc(title)}"><span style="height:${(100 * v[metric]) / max}%" class="${v[metric] ? 'positive' : ''}"></span></button>`
      })
      .join('')
    return `<div class="report-heading"><h2>${L.trafficReport}</h2><div class="buttons">${Object.entries(
      periods,
    )
      .map(([key, title]) => btn('ctl-period', title, null, +key === reportDays ? 'primary' : '', key))
      .join('')}${btn('ctl-csv', 'CSV', 'download')}</div></div>
    <div class="report-totals">${totals}</div>
    <div class="report-label"><b>${reportMetrics[metric]}</b><span id="report-point" aria-live="polite">${label(buckets.at(-1))} UTC · ${format(buckets.at(-1)[metric])}</span></div>
    <div class="report-bars">${bars}</div><div class="report-dates">${[0, Math.floor(buckets.length / 2), buckets.length - 1].map((i) => '<small>' + label(buckets[i]) + '</small>').join('')}</div>
    <small>${L.reportHelp}</small>`
  }
  for (const event of ['pointerover', 'focusin', 'click'])
    document.addEventListener(event, (e) => {
      const bar = e.target.closest?.('.report-bars button')
      if (bar) $('#report-point').textContent = bar.title
    })
  function download(name, text, type = 'text/plain') {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  function wafView(r) {
    show(
      'ModSecurity · ' + selected,
      `<p>${L.wafHelp}</p>
      <form id="ctl-waf" data-revision="${r.revision}">${toggle('blocking', L.wafBlock, r.blocking)}
      <label>${L.wafExclude}<input name="exclusions" maxlength="300" placeholder="920440, 941180" value="${esc(r.exclusions.join(', '))}"></label>
      <div class="buttons"><button class="btn primary">${L.save}</button></div></form>
      <h3>Apache · #${r.revision}</h3>${code('waf-conf', r.config)}${btn('ctl-waf-file', L.downloadFile, 'download')}`,
    )
  }
  function replicaBox() {
    return `<article class="box article"><h2>${L.zoneCopies}</h2><p>${L.zoneCopyHelp}</p>
      <div class="buttons">${replicas.peers.length ? btn('ctl-join', L.zoneJoin, 'plus') : btn('go', L.connectNode, 'network', '', 'nodes')}</div>
      ${replicas.copies
        .map(
          (
            r,
          ) => `<div class="ctl-unit"><b>${esc(r.name)}</b><p>${esc(r.peer)} · SOA #${r.revision} · ${when(r.stamp)}</p>
      <div class="buttons">${btn('ctl-pull', L.gitSync, 'refresh-cw', '', r.name)}${btn('ctl-bind', 'BIND', 'files', '', r.name)}${btn('ctl-dropcopy', L.delete, 'trash-2', '', r.name)}</div></div>`,
        )
        .join('')}</article>`
  }
  async function closeTerminal() {
    if (!terminal) return
    const { site, session } = terminal
    terminal = null
    await request('terminal/' + site, { action: 'close', session }).catch(() => {})
  }
  $('#modal').addEventListener('close', () => {
    if (!$('#modal').open) closeTerminal()
  })
  async function openTerminal() {
    const result = await request('terminal/' + selected, { action: 'open', revision: rules.siteRevision })
    terminal = { ...result, site: selected }
    show(
      L.releaseConsole + ' · ' + selected + ' #' + rules.siteRevision,
      `<p>${L.consoleHelp}</p>
    <pre class="release-console" id="console-out" aria-live="polite">${esc(result.output)}</pre>
    <form id="ctl-command"><label><span id="console-prompt">/ · 100</span>
    <input autofocus name="line" autocomplete="off" spellcheck="false" maxlength="540" required placeholder="ls"></label>
    <div class="buttons"><button class="btn primary">${L.consoleRun}</button>${btn('ctl-exit', L.close, 'x')}</div></form>`,
    )
    $('#ctl-command input').focus()
  }

  function zones() {
    return (
      `<article class="box article"><h2>DNS · BIND</h2><p>${L.zoneHelp}</p><div class="buttons">${btn('ctl-zone', L.zoneNew, 'plus', 'primary')}${btn('go', 'Cloudflare', 'globe', '', 'hosting')}</div></article>` +
      replicaBox() +
      drafts
        .map(
          (z) =>
            `<article class="box article"><h2>${esc(z.name)}</h2><p>SOA #${z.revision} · ${[...new Set(z.records.map((r) => esc(r.type)))].join(' · ')}</p><div class="buttons">${btn('ctl-zone', L.openTool, 'globe', 'primary', z.name)}${btn('ctl-bind', 'BIND', 'files', '', z.name)}${btn('ctl-publish', 'Cloudflare', 'cloud', '', z.name)}${replicas.exports.includes(z.name) ? btn('ctl-revoke', L.revoke + ' · ' + L.zoneKey, 'key-round', '', z.name) : btn('ctl-grant', L.zoneGrant, 'key-round', '', z.name)}${btn('ctl-dropzone', L.delete, 'trash-2', '', z.name)}</div></article>`,
        )
        .join('')
    )
  }
  function record(r = { host: '@', type: 'A', value: '', ttl: 3600 }) {
    return `<div class="zone-row">
      <label>${L.zoneHost}<input required name="host" value="${esc(r.host)}" maxlength="253"></label>
      <label>${L.zoneType}<select name="kind">${['A', 'AAAA', 'CNAME', 'MX', 'NS', 'TXT'].map((t) => `<option ${r.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>TTL<input required name="ttl" value="${r.ttl}" type="number" min="1" max="604800"></label>
      <button type="button" class="btn" aria-label="${L.delete}" data-action="ctl-delrow">${icon('trash-2')}</button>
      <label>${L.zoneValue}<input required name="value" value="${esc(r.value)}" maxlength="2048"></label></div>`
  }
  function antivirus() {
    const a = rules.antivirus
    if (!a) return ''
    const latest = a.history[0]
    const entry = (r) =>
      `<div class="av-record ${r.count || r.scanned === null ? 'av-alert' : ''}"><b>${when(r.stamp)} · #${r.revision}</b><br>${r.scanned === null ? L.failed : L.scanned + ' · ' + r.scanned + ' · ' + L.detections + ' · ' + r.count}</div>`
    const blocked = a.blocked
      .map(
        (m, i) =>
          `<div class="av-record"><b>${esc(m.path)}</b><div class="buttons">${btn('ctl-unblock', L.avUnblock, 'rotate-ccw', '', String(i))}</div></div>`,
      )
      .join('')
    const findings = (latest?.matches || [])
      .map(
        (m, i) =>
          `<div class="av-record av-alert"><b>${esc(m.path)}</b><p>${esc(m.result)}</p>${latest.revision === rules.siteRevision && !a.blocked.some((b) => b.path === m.path && b.digest === m.digest) ? btn('ctl-block', L.avBlock, 'lock-keyhole', '', String(i)) : ''}</div>`,
      )
      .join('')
    return `<section class="box article"><h2>ClamAV</h2><p>${L.avHelp}</p>
    ${rules.scanner ? btn('ctl-scan', L.scanSite, 'shield-check') : noteMissing()}
    ${rules.scanner || a.hours ? `<form id="ctl-schedule"><label>${L.avInterval}<select name="hours">${[0, 1, 6, 24, 168].map((h) => `<option value="${h}" ${a.hours === h ? 'selected' : ''}>${h || L.pauseBackup}</option>`).join('')}</select></label><div class="buttons"><button class="btn">${L.save}</button></div></form>` : ''}
    ${a.due ? `<p>${L.schedule} · ${when(a.due)}</p>` : ''}
    ${latest ? entry(latest) : ''}${findings}${blocked ? `<h3>${L.mailQuarantine}</h3>${blocked}` : ''}
    ${a.history.length > 1 ? `<details><summary>${L.history} · ${a.history.length}</summary><div class="av-log">${a.history.map(entry).join('')}</div></details>` : ''}</section>`
  }
  const noteMissing = () => `<p>${L.unavailable}</p>`
  function web() {
    if (!rules)
      return `<article class="box article">${L.firstSite} ${btn('go', L.sites, 'globe', '', 'sites')}</article>`
    const r = rules.rules
    return `<div class="buttons app-tabs">${overview()
      .projects.map((p) => btn('ctl-site', esc(p.name), null, p.name === selected ? 'primary' : '', p.name))
      .join('')}</div>
    <section class="box site-report" id="site-report">${chart()}</section>
    <div class="buttons site-commands">${btn('ctl-console', L.releaseConsole, 'terminal')}${btn('ctl-waf', 'ModSecurity', 'shield-check')}</div>
    <div class="ctl-split"><section class="box article"><h2>${esc(selected)}</h2>
    <form id="ctl-web">${toggle('https', L.httpsRules, r.https)}${toggle('blocked', L.blockSite, r.blocked)}
      <h3>${L.webSpeed}</h3>${toggle('gzip', 'gzip', r.gzip)}
      <label>${L.webCache}<input name="cacheSeconds" type="number" min="0" max="86400" required value="${Number(r.cacheSeconds || 0)}"></label><p>${L.webSpeedHint}</p>
      <label>${L.errorPage}<input name="missing" value="${esc(r.missing)}" placeholder="404.html"></label>
      <label>${L.redirects}<textarea name="redirects" rows="3" placeholder="old.html → new.html">${esc(
        Object.entries(r.redirects)
          .map(([a, b]) => a + ' → ' + b)
          .join('\n'),
      )}</textarea></label>
      <label>${L.protectDir}<input name="directory" value="${esc(r.directory)}" placeholder="private"></label>
      <div class="rt-cols"><label>${L.username}<input name="username" value="${esc(r.username)}" autocomplete="off"></label>
      <label>${L.password}<input type="password" minlength="12" maxlength="256" autocomplete="new-password" name="password" placeholder="${rules.protected ? '••••••••••••' : ''}"></label></div>
      <p>${L.webHelp}</p><button class="btn primary">${L.save}</button>
    </form></section><div><section class="box article"><h2>${L.traffic}</h2><p>${L.requests} · ${rules.usage?.requests || 0}</p><p>${size(rules.usage?.bytes || 0)} · 404 × ${rules.usage?.errors || 0}</p><p>${L.webSaved} · ${size(rules.savings?.saved || 0)}</p><p>gzip × ${rules.savings?.compressed || 0} · HTTP 304 × ${rules.savings?.hits || 0}</p></section>${antivirus()}
    <section class="box article"><h2>${L.integrity}</h2><p>SHA-256 · ${L.version} #${rules.siteRevision}</p>
    ${rules.baseline ? (rules.changes.length ? code('ctl-diff', rules.changes.join('\n')) : `<p>${L.noChanges}</p>`) : ''}
    <div class="buttons">${btn('ctl-baseline', L.baseline, 'shield-check')}</div></section></div></div>`
  }
  const categories = [
    ['network', L.connections, 'network', ['network', 'sockets']],
    ['mail', L.mailQueue, 'queue', ['queue', 'exim', 'mail', 'clam']],
    ['timers', L.timers, 'cron', ['cron', 'jobs', 'alerts']],
    ['firewall', L.firewall, 'firewall', ['firewall', 'iptables', 'csf']],
    ['web', L.webGroup, 'web', ['web', 'apache', 'dns', 'zones']],
    ['data', L.dataGroup, 'databases', ['mysql', 'smart']],
  ]
  const capabilities = (id) => categories.find(([key]) => key === id)?.[3] || []
  const tasks = { backup: L.cronBackup, integrity: L.integrity, tls: L.tlsCheck }
  const outcomes = {
    ok: L.mxDone,
    failed: L.failed,
    soon: L.tlsSoon,
    changed: L.cronChanged,
    baseline: L.cronBaseline,
    disabled: L.moduleOff,
    running: L.running,
    interrupted: L.cronInterrupted,
  }
  function cronCard() {
    const entries = cron.jobs
      .map((j) => {
        const last = cron.history.find((h) => h.job === j.id)
        return `<article class="cron-job"><div><b>${esc(j.site)} · ${tasks[j.task]}</b>
      <div><code>${esc(j.schedule)}</code> UTC · ${j.enabled ? L.active : L.stopped}</div>
      ${last ? `<small>${esc(when(last.started))} · ${esc(outcomes[last.result])}</small>` : ''}</div>
      <div class="buttons">${btn('ctl-cron-run', L.consoleRun, 'play', '', j.id)}
      ${btn('ctl-cron-toggle', j.enabled ? L.disableNow : L.enableNow, null, '', j.id)}
      ${btn('ctl-cron-edit', L.settings, 'sliders-horizontal', '', j.id)}
      ${btn('ctl-cron-history', L.cronHistory, 'history', '', j.id)}
      ${btn('ctl-cron-remove', L.delete, 'trash-2', '', j.id)}</div></article>`
      })
      .join('')
    return `<section class="box cron-panel" id="diag-cron">
      <div class="box-title"><h2>CRON · ${L.timers}</h2>${overview().projects.length ? btn('ctl-cron-create', L.cronNew, 'plus', 'primary') : btn('go', L.createSite, 'plus', '', 'sites')}</div>
      <p>${L.cronHint}</p>${entries}</section>`
  }
  async function cronAction(op, id) {
    const job = cron.jobs.find((j) => j.id === id)
    const title = job ? esc(job.site) + ' · ' + tasks[job.task] : L.cronNew
    if (op === 'history') {
      const rows = cron.history
        .filter((h) => h.job === id)
        .map(
          (h) =>
            `<div class="ctl-unit"><span>${esc(when(h.started))} · ${h.manual ? L.consoleRun : 'CRON'}</span><b>${esc(outcomes[h.result])}</b></div>`,
        )
        .join('')
      return show(title, `<h3>${L.cronHistory}</h3>${rows || '—'}`)
    }
    if (op === 'create' || op === 'edit') {
      const options = overview()
        .projects.map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`)
        .join('')
      const kinds = Object.entries(tasks)
        .filter(([k]) => k !== 'tls' || cron.domains.length)
        .map(([k, t]) => `<option value="${k}">${t}</option>`)
        .join('')
      return show(
        title,
        `<form id="ctl-cron" data-id="${esc(job?.id || '')}" data-revision="${job?.revision || 0}">
        ${
          job
            ? ''
            : `<label>${L.localSite}<select name="site">${options}</select></label>
        <label>${L.timers}<select name="task">${kinds}</select></label>`
        }
        <label>${L.schedule} · UTC<input required maxlength="128" name="schedule" autocomplete="off" value="${esc(job?.schedule || '0 3 * * *')}"></label>
        <p>${esc(L.cronFields).replace('*/15 * * * *', '<code>*/15 * * * *</code>')}</p><p>${L.cronHint}</p>
        ${job ? toggle('enabled', L.active, job.enabled) : ''}
        ${controls(L.save)}</form>`,
      )
    }
    if (op === 'remove' && !confirm(L.delete + ' · ' + job.site + ' · ' + tasks[job.task] + '?')) return
    const base = { id, revision: job.revision }
    const result = await request(
      'cron',
      op === 'toggle'
        ? { ...base, action: 'edit', schedule: job.schedule, enabled: !job.enabled }
        : { ...base, action: op },
    )
    await done(result.result ? outcomes[result.result] : L.savedConfig)
  }
  function host() {
    if (!system) return cronCard() + btn('go', L.enableNow + ' · ' + L.monitor, 'activity', '', 'catalog')
    const s = system
    const uptime =
      s.uptime == null
        ? ''
        : Math.floor(s.uptime / 3600) + ':' + String(Math.floor(s.uptime / 60) % 60).padStart(2, '0')
    const stat = (title, value) => `<div><small>${title}</small><strong>${esc(value)}</strong></div>`
    const cards = categories
      .map(([id, text, key, keys]) => {
        const enabled = keys.filter((k) => s.reports.includes(k))
        if (!enabled.length) return ''
        return `<article class="box diag-card" id="diag-${id}"><h3>${art(key)}<span>${text}</span></h3>
        ${enabled.map((k) => `<button type="button" class="diag-link" data-action="ctl-report" data-name="${k}"><span>${esc(reports[k])}</span>${icon('chevron-right')}</button>`).join('')}</article>`
      })
      .join('')
    const units = s.units
      .map((u) => {
        const actions = s.control
          ? [
              ['start', L.start],
              ['stop', L.stop],
              ['restart', L.rtRestart],
              ['enable', L.enableNow],
              ['disable', L.disableNow],
            ]
              .map(([op, text]) => btn('ctl-unit', text, null, '', op + ' ' + u.name))
              .join('')
          : ''
        return `<div class="ctl-unit"><div class="diag-unit"><b>${esc(u.name)}</b><span class="pill ${u.active === 'active' ? 'on' : ''}">${esc(u.active || '—')}</span><small>${esc(u.startup || '—')}</small></div>
        <div class="buttons">${btn('ctl-logs', L.eventLog, 'terminal', '', u.name)}${actions}</div></div>`
      })
      .join('')
    return `<div class="diagnostics">
      <section class="box diag-overview">
        <div class="diag-heading"><span class="badge">${icon('server')}</span><div><h2>${esc(s.host || '—')}</h2><small>${esc([s.os, s.kernel].filter(Boolean).join(' · '))}</small></div></div>
        <div class="diag-stats">${stat(L.diagLoad, s.load.map((n) => n.toFixed(2)).join(' / '))}${uptime ? stat(L.uptime, uptime) : ''}${stat(L.processes, s.count)}</div>
      </section>
      ${cards ? `<div class="diag-cards">${cards}</div>` : ''}
      ${cronCard()}
      ${units ? `<section class="box"><h2>systemd</h2>${units}</section>` : ''}
      ${s.interfaces?.length ? `<section class="box"><h2>${L.traffic}</h2>${s.interfaces.map((i) => `<div class="ctl-unit"><b>${esc(i.name)}</b><span>↓ ${size(i.received)} · ↑ ${size(i.transmitted)}</span>${i.rx == null ? '' : `<span>↓ ${size(i.rx)}/s · ↑ ${size(i.tx)}/s</span>`}</div>`).join('')}</section>` : ''}
      <section id="diag-processes" class="box"><h2>${L.processes} · ${s.count}</h2><div class="ctl-process"><b>PID</b><b>${L.processes}</b><b>CPU</b><b>RAM</b>
      ${s.processes.map((p) => `<span>${p.pid}</span><b>${esc(p.name)}</b><span>${p.cpu.toFixed(1)}%</span><span>${size(p.memory)}</span>`).join('')}</div></section>
      <p class="diag-help">${icon('info')}<span>${L.systemHelp}</span></p>
    </div>`
  }
  async function action(a, n) {
    if (a.startsWith('cron-')) return cronAction(a.slice(5), n)
    if (a === 'shortcut') {
      await act('go', 'web')
      if (rules && $('#site-report')) return action(n, '')
      return
    }
    if (a === 'chart') return $('#site-report')?.scrollIntoView({ block: 'center' })
    if (a === 'period' || a === 'measure') {
      if (a === 'period') {
        reportData = await request('reports/' + selected + '/' + n)
        reportDays = Number(n)
      } else metric = n
      $('#site-report').innerHTML = chart()
      return
    }
    if (a === 'csv') {
      const keys = Object.keys(reportMetrics)
      const lines = reportData.buckets.map((b) =>
        [new Date(b.start * 1000).toISOString(), ...keys.map((k) => b[k])].join(','),
      )
      return download(
        selected + '-' + reportDays + 'd.csv',
        ['utc,' + keys.join(','), ...lines].join('\r\n') + '\r\n',
        'text/csv',
      )
    }
    if (a === 'console') return openTerminal()
    if (a === 'exit') {
      await closeTerminal()
      return $('#modal').close()
    }
    if (a === 'waf') return wafView(await request('waf/' + selected))
    if (a === 'waf-file') return download(selected + '-modsecurity.conf', $('#waf-conf').textContent)
    if (a === 'join')
      return show(
        L.zoneJoin,
        `<form id="ctl-join"><p>${L.zoneCopyHelp}</p>
      <label>${L.nodesNav}<select name="peer">${replicas.peers.map((p) => '<option>' + esc(p) + '</option>').join('')}</select></label>
      <label>${L.domain}<input required name="zone" maxlength="241" placeholder="example.org"></label>
      <label>${L.zoneKey}<input required type="password" name="token" autocomplete="off" maxlength="48"></label>${controls(L.zoneJoin)}</form>`,
      )
    if (['grant', 'revoke', 'pull', 'dropcopy'].includes(a)) {
      const z = [...drafts, ...replicas.copies].find((v) => v.name === n)
      if (
        (a === 'revoke' || a === 'dropcopy') &&
        !confirm((a === 'revoke' ? L.revoke : L.delete) + ' · ' + n + '?')
      )
        return
      const result = await request('replicas', {
        action: { pull: 'sync', dropcopy: 'remove' }[a] || a,
        name: n,
        revision: z.revision,
      })
      if (a === 'grant') {
        replicas.exports.push(n)
        show(
          L.zoneKey + ' · ' + n,
          `<p>${L.zoneNotice}</p>` + code('zone-secret', result.token) + btn('ctl-finishkey', L.close),
        )
        const b = [...document.querySelectorAll('[data-action="ctl-grant"]')].find(
          (el) => el.dataset.name === n,
        )
        if (b) {
          b.dataset.action = 'ctl-revoke'
          b.textContent = L.revoke + ' · ' + L.zoneKey
        }
        return
      }
      return done()
    }
    if (a === 'finishkey') return done()
    if (a === 'publish') {
      const revision = drafts.find((z) => z.name === n).revision
      const { posts, conflicts, digest } = await request('zones/publish', { name: n, revision })
      const content = posts
        .map((p) => [p.name, p.ttl, p.type, p.priority, p.content].filter((v) => v != null).join(' '))
        .join('\n')
      const review = conflicts.length
        ? `<p>${L.publishConflict}</p>` + code('dns-conflicts', conflicts.join('\n'))
        : !posts.length
          ? `<p>${L.publishDone}</p>`
          : `<form id="ctl-publish" data-zone="${esc(n)}" data-revision="${revision}" data-digest="${esc(digest)}">${controls(L.publishNow)}</form>`
      return show(
        'Cloudflare · ' + n,
        `<p>${L.publishHelp}</p>` +
          (demo ? `<p>${L.demoNote}</p>` : '') +
          (posts.length ? code('dns-changes', content) : '') +
          review,
      )
    }
    if (a === 'zone') {
      const z = drafts.find((z) => z.name === n)
      const records = z?.records || [{ host: '@', type: 'NS', value: '', ttl: 3600 }]
      return show(
        z?.name || L.zoneNew,
        `<form id="ctl-zone" data-revision="${z?.revision || 0}"><label>${L.domain}<input required name="domain" maxlength="241" placeholder="example.org" value="${esc(z?.name || '')}" ${z ? 'readonly' : ''}></label><p>${L.zoneHelp}</p><div id="ctl-records">${records.map(record).join('')}</div>${btn('ctl-row', L.zoneAdd, 'plus')}${controls(L.save)}</form>`,
      )
    }
    if (a === 'row') {
      $('#ctl-records').insertAdjacentHTML('beforeend', record())
      return $('#ctl-records').lastElementChild.querySelector('input').focus()
    }
    if (a === 'bind' || a === 'dropzone') {
      const z = [...drafts, ...replicas.copies].find((z) => z.name === n)
      if (a === 'bind')
        return show(
          n,
          code('ctl-export', z.bind) + btn('ctl-download', L.downloadFile, 'download', 'primary', n),
        )
      if (!confirm(L.delete + ' · ' + n + '?')) return
      await request('zones', { action: 'delete', name: n, revision: z.revision })
      return done()
    }
    if (a === 'download')
      return download(n + '.zone', [...drafts, ...replicas.copies].find((z) => z.name === n).bind)
    if (a === 'link')
      return show(
        L.gitLink,
        `<form id="ctl-link"><label>${L.projectName}<input required name="project" maxlength="48"></label><label>${L.gitSource}<input required name="source" placeholder="https://github.com/org/site.git"></label><div class="rt-cols"><label>${L.gitBranch}<input name="branch" placeholder="main"></label><label>${L.siteFolder}<input name="directory" placeholder="dist / public / build / ."></label></div>${toggle('automatic', L.gitAuto, false)}<p>${L.gitHelp}</p>${controls(L.gitLink)}</form>`,
      )
    if (['sync', 'pause', 'resume', 'unlink'].includes(a)) {
      const item = links.find((r) => r.name === n)
      const conflict = a === 'sync' && item.current !== item.revision
      if ((conflict || a === 'unlink') && !confirm(conflict ? L.gitConflict : L.disconnect + ' · ' + n + '?'))
        return
      await request('git', { action: a, name: n, revision: conflict ? item.current : undefined })
      return done()
    }
    if (a === 'open') {
      const p = extras.find((e) => e.id === n)
      if (!p.enabled) return
      const dest = p.destination || 'environments'
      if (!canSee(dest)) throw Error(L.envDisabled)
      await act('go', dest)
      if (p.runtime) return act('rt-preset', n)
      return
    }
    if (['install', 'enable', 'disable', 'remove', 'update'].includes(a)) {
      const item = extras.find((p) => p.id === n)
      if (a === 'remove' && !confirm(L.delete + ' · ' + item.title + '?')) return
      await request('extensions', { action: a, id: n, version: item.latest })
      return done()
    }
    if (a === 'site') {
      selected = n
      return done()
    }
    if (a === 'block' || a === 'unblock') {
      const av = rules.antivirus
      const enabled = a === 'block'
      const { path, digest } = enabled ? av.history[0].matches[n] : av.blocked[n]
      if (!confirm((enabled ? L.avBlock : L.avUnblock) + ' · ' + path + '?')) return
      await request(
        'web/' + selected,
        { action: 'block', path, digest, enabled, revision: rules.siteRevision },
        'PUT',
      )
      return done()
    }
    if (a === 'scan') {
      show('ClamAV', '<p>' + L.wait + '</p><progress></progress>')
      const r = await request('web/' + selected, { action: 'scan', revision: rules.siteRevision }, 'PUT')
      await done()
      return show(
        'ClamAV · ' + selected + ' #' + r.revision,
        `<p>${L.scanned} · ${r.scanned}</p><p>${L.detections} · ${r.matches.length}</p>` +
          (r.matches.length
            ? code('ctl-detections', r.matches.map((m) => m.path + ' · ' + m.result).join('\n'))
            : ''),
      )
    }
    if (a === 'baseline') {
      if (rules.baseline && !confirm(L.baseline + ' · ' + selected + '?')) return
      await request('web/' + selected, { action: 'baseline', revision: rules.siteRevision }, 'PUT')
      return done()
    }
    if (a === 'ftps') {
      await act('go', 'hosting')
      return $('#ftps')?.scrollIntoView?.({ block: 'center' })
    }
    if (a === 'host') {
      await act('go', 'host')
      return $('#diag-' + n)?.scrollIntoView?.({ block: 'center' })
    }
    if (['unit', 'report', 'logs'].includes(a)) {
      if (a === 'unit' && !confirm('systemctl ' + n + '?')) return
      const [op, name] = n.split(' ')
      const data = await request(
        'host',
        a === 'unit' ? { action: op, name, confirm: n } : { action: a, name: n },
      )
      if (a === 'unit') await done()
      return show(
        esc(reports[n] || n),
        code('ctl-report', data.text || (data.ok ? 'OK' : L.failed)) +
          (data.truncated ? '<p>… 64 KiB</p>' : ''),
      )
    }
  }
  async function submit(form) {
    const d = new FormData(form),
      v = (k) => d.get(k)?.trim() || ''
    if (form.id === 'ctl-cron') {
      const { id, revision } = form.dataset
      const schedule = v('schedule')
      if (v('task') === 'tls' && !cron.domains.includes(v('site'))) throw Error(L.cronTarget)
      await request(
        'cron',
        id
          ? { action: 'edit', id, revision: Number(revision), schedule, enabled: d.has('enabled') }
          : { action: 'create', site: v('site'), task: v('task'), schedule },
      )
      return done(L.savedConfig)
    }
    if (form.id === 'ctl-command') {
      const line = v('line'),
        box = $('#console-out'),
        input = form.elements.line
      if (!terminal) throw Error(L.consoleExpired)
      const previous = terminal
      try {
        const r = await request('terminal/' + previous.site, {
          action: 'run',
          line,
          session: previous.session,
        })
        if (terminal !== previous) return
        if (r.closed) {
          terminal = null
          return $('#modal').close()
        }
        box.textContent = (box.textContent + '\n' + previous.cwd + ' ❯ ' + line + '\n' + r.output).slice(
          -131072,
        )
        terminal.cwd = r.cwd
        $('#console-prompt').textContent = r.cwd + ' · ' + r.remaining
        $('#modal .error').textContent = ''
        box.scrollTop = box.scrollHeight
        input.value = ''
      } finally {
        input.focus()
      }
      return
    }
    if (form.id === 'ctl-waf') {
      const ids = v('exclusions') ? v('exclusions').split(/[,\s]+/) : []
      if (ids.length > 32 || new Set(ids).size !== ids.length || ids.some((x) => !/^9\d{5}$/.test(x)))
        throw Error(L.wafInvalid)
      return wafView(
        await request(
          'waf/' + selected,
          { revision: +form.dataset.revision, blocking: d.has('blocking'), exclusions: ids.map(Number) },
          'PUT',
        ),
      )
    }
    if (form.id === 'ctl-join') {
      await request('replicas', {
        action: 'join',
        name: v('zone').toLowerCase(),
        peer: v('peer'),
        token: v('token'),
      })
      return done()
    }
    if (form.id === 'ctl-publish') {
      const { zone, revision, digest } = form.dataset
      await request('zones/publish', { name: zone, revision: Number(revision), digest })
      return done(demo ? L.demoNote : L.publishDone)
    }
    if (form.id === 'ctl-zone') {
      const records = [...form.querySelectorAll('.zone-row')].map((row) => {
        const field = (name) => row.querySelector('[name="' + name + '"]').value.trim()
        return {
          host: field('host').toLowerCase(),
          type: field('kind'),
          value: field('value'),
          ttl: Number(field('ttl')),
        }
      })
      await request('zones', {
        action: 'save',
        revision: Number(form.dataset.revision),
        name: v('domain').toLowerCase(),
        records,
      })
    } else if (form.id === 'ctl-link') {
      await request('git', {
        action: 'link',
        source: v('source'),
        name: v('project'),
        branch: v('branch'),
        directory: v('directory'),
        automatic: d.has('automatic'),
      })
    } else if (form.id === 'ctl-schedule') {
      await request('web/' + selected, { action: 'schedule', hours: Number(v('hours')) }, 'PUT')
    } else if (form.id === 'ctl-web') {
      const redirects = Object.create(null)
      for (const row of v('redirects').split('\n').filter(Boolean)) {
        const pair = row.split(/→|->/).map((x) => x.trim())
        if (pair.length !== 2 || !pair[0] || !pair[1]) throw Error(L.rtInvalid)
        redirects[pair[0]] = pair[1]
      }
      await request(
        'web/' + selected,
        {
          action: 'save',
          revision: rules.revision,
          password: d.get('password') || null,
          rules: {
            gzip: d.has('gzip'),
            cacheSeconds: Number(v('cacheSeconds')),
            https: d.has('https'),
            blocked: d.has('blocked'),
            missing: v('missing'),
            redirects,
            directory: v('directory'),
            username: v('username'),
          },
        },
        'PUT',
      )
    }
    return done()
  }
  return { load, sections, market, git, web, zones, host, action, submit, search }
}
