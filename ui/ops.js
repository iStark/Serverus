window.serverusOps = ({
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
  overview,
  size,
  demo,
  code,
  validName,
  notify,
  enabled,
  when,
}) => {
  let records = [],
    last = null,
    archives = null,
    pve = null,
    plan = null,
    error = '',
    timer,
    serial = 0
  const card = (title, body, action = '') =>
    `<section class="box host-box"><div class="box-title"><h2>${title}</h2>${action}</div>${body}</section>`
  const note = (text) => `<p class="muted">${text}</p>`
  const diskSize = (n) =>
    n >= 1073741824 ? (n / 1073741824).toLocaleString(locale, { maximumFractionDigits: 1 }) + ' GiB' : size(n)
  const pct = (x) => x.toLocaleString(locale, { maximumFractionDigits: 1 }) + '%'
  const trigger = (action, label, image, id = '') => btn('op-' + action, label, image, 'primary', id)
  const actions = (label) =>
    `<div class="buttons"><button class="btn primary">${label}</button>${btn('close', L.cancel)}</div>`
  const block = (i, title, detail, tail = '') =>
    `<div class="host-row"><span class="badge">${icon(i)}</span><div class="host-name"><b>${esc(title)}</b><small>${esc(detail)}</small></div><div class="tools">${tail}</div></div>`
  const metrics = () => `<div id="metrics">${chartPage()}</div>`
  function line(key, title, value, detail) {
    const points = records.map((m) =>
      key === 'cpu' ? m.cpu : key === 'ram' ? (100 * m.used) / Math.max(1, m.memory) : m[key],
    )
    const max = key === 'cpu' || key === 'ram' ? 100 : Math.max(1024, ...points) * 1.12
    const coords = points.map((y, i) => [
      300 - (points.length - 1 - i) * 10,
      76 - 70 * Math.max(0, Math.min(1, y / max)),
    ])
    const start = coords[0]?.[0] ?? 300
    const curve = coords.map((p) => p.join(',')).join(' ')
    return `<article class="box trend trend-${key}">
       <div><span>${icon({ cpu: 'cpu', ram: 'layers', rx: 'download', tx: 'upload' }[key])}${title}</span><b>${value}</b></div>
       <small>${detail}</small>
       <svg viewBox="0 0 300 82" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="t-${key}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient></defs>
        <path d="M0,6 H300 M0,41 H300 M0,76 H300" fill="none" stroke="var(--line)" stroke-dasharray="4 4"/>
        ${coords.length ? `<polygon points="${start},81 ${curve} 300,81" fill="url(#t-${key})"/><polyline points="${curve}" fill="none" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="298" cy="${coords.at(-1)[1]}" r="2.6" fill="currentColor"/>` : ''}
      </svg></article>`
  }
  function chartPage() {
    if (error) return card(L.monitor, note(esc(error)), btn('refresh', L.retry, 'refresh-cw'))
    if (!last) return note(L.wait)
    const m = last
    const clock = new Date(m.time * 1000).toLocaleTimeString(locale)
    const duration =
      Math.floor(m.uptime / 3600) + ':' + String(Math.floor(m.uptime / 60) % 60).padStart(2, '0')
    return (
      `<div class="sample-line"><span class="pill on">${clock}</span>${L.liveHelp}</div>
    <div class="trend-grid">
    ${line('cpu', 'CPU', m.cpu == null ? '…' : pct(m.cpu), L.cores + ' · ' + m.cores + '　' + L.uptime + ' · ' + duration)}
    ${line('ram', 'RAM', pct((100 * m.used) / Math.max(1, m.memory)), diskSize(m.used) + ' / ' + diskSize(m.memory))}
    ${line('rx', L.incoming, m.rx == null ? '…' : size(m.rx) + '/s', L.netRate + ' · RX')}
    ${line('tx', L.outgoing, m.tx == null ? '…' : size(m.tx) + '/s', L.netRate + ' · TX')}
    </div>` +
      card(
        L.disks,
        m.disks
          .map(
            (d) =>
              `<div class="host-org"><b>${esc(d.mount)}</b><progress value="${d.total - d.free}" max="${d.total}"></progress><small>${diskSize(d.total - d.free)} / ${diskSize(d.total)}</small></div>`,
          )
          .join(''),
      )
    )
  }
  async function collect(id) {
    try {
      const m = await request('metrics')
      if (id !== serial) return
      last = m
      if (demo && !records.length) records = m.history
      if (m && m.cpu !== null && records.at(-1)?.time !== m.time) records = [...records, m].slice(-31)
      error = ''
    } catch (e) {
      if (id === serial) error = e.message
    }
    if (id !== serial) return
    if ($('#metrics')) $('#metrics').innerHTML = chartPage()
    if (!error) timer = setTimeout(() => collect(id), 2000)
  }
  const presets = {
    local: ['Local', L.editionLocal, 'laptop', true, false, false, false],
    server: ['Server', L.editionServer, 'server', false, true, true, false],
    hosting: ['Hosting', L.editionHosting, 'globe', true, true, true, false],
    provider: ['Provider', L.editionProvider, 'network', false, true, true, true],
    node: ['Node', L.editionNode, 'cpu', false, false, false, false, false, false],
  }
  const modules = [
    ['environments', L.environments, L.envSwitch, 'terminal'],
    ['docker', 'Docker', L.dockerSwitch, 'container'],
    ['sharing', L.sharing, L.sharingSwitch, 'users'],
    ['mcp', L.aiModule, L.mcpSwitch, 'bot'],
    ['monitor', L.monitor, L.liveHelp, 'activity'],
    ['snapshots', L.autoBackup, L.backupPolicy, 'hard-drive'],
    ['deploy', L.deployStack, L.deployHint, 'cloud'],
    ['proxmox', 'Proxmox VE', L.vmHint, 'server'],
  ]
  const keys = ['environments', 'sharing', 'deploy', 'proxmox', 'docker', 'mcp']
  const chosen = ([, , , ...flags]) =>
    keys.every((k, n) => enabled(k) === (flags[n] ?? true)) && ['monitor', 'snapshots'].every(enabled)
  function edition() {
    return Object.values(presets).find(chosen)?.[0] || presets[overview().profile?.role]?.[0] || ''
  }
  function catalog() {
    const tiles = Object.entries(presets)
      .map(([id, [title, text, i]]) => {
        const active = chosen(presets[id])
        return `<article class="box preset ${active ? 'chosen' : ''}"><h2>${icon(i)}${title}</h2>${note(text)}${active ? `<span class="pill on">${L.active}</span>` : btn('op-edition', L.applyEdition, 'check', '', id)}</article>`
      })
      .join('')
    return `<div class="preset-grid">${tiles}</div>${note(L.editionHint)}
     <div class="addon-grid">${modules.map(([k, title, text, i]) => `<label class="box addon"><span class="badge">${icon(i)}</span><span><b>${title}</b><small>${text}</small></span><input type="checkbox" role="switch" aria-label="${title}" data-pref="${k}" ${enabled(k) ? 'checked' : ''}></label>`).join('')}</div>`
  }

  function schedule() {
    if (!enabled('snapshots')) return ''
    if (!archives) return note(esc(error))
    return (
      card(
        L.siteSchedule,
        note(L.backupPolicy) +
          (!archives.s3 ? note(L.s3Setup) : '') +
          archives.rules
            .map((r) =>
              block(
                'history',
                r.site + ' · ' + String(r.hour).padStart(2, '0') + ':00 UTC',
                (r.failed ? L.failed + ' · ' : '') +
                  (r.bucket ? 'S3 / ' + r.bucket : L.localCopy) +
                  ' · ' +
                  L.nextRun +
                  ' ' +
                  when(r.next),
                small('op-schedule', L.schedule, 'settings', r.site) +
                  small('op-pause', L.pauseBackup, 'x', r.site),
              ),
            )
            .join(''),
        home().length
          ? `<div class="buttons">${btn('op-schedule', L.schedule, 'history') + trigger('run', L.runBackup, 'plus')}</div>`
          : '',
      ) +
      (archives.history.length
        ? card(
            L.archiveHistory,
            archives.history
              .map((r) =>
                block(
                  'hard-drive',
                  r.site + ' · #' + r.revision,
                  when(r.time) +
                    ' · ' +
                    size(r.bytes) +
                    (r.bucket ? ' · ' + r.bucket + (r.uploaded ? '' : ' · ' + L.failed) : ''),
                  small('op-local', L.localCopy, 'download', r.id) +
                    (r.uploaded ? btn('op-remote', 'S3', 'download', '', r.id) : ''),
                ),
              )
              .join(''),
          )
        : '')
    )
  }
  const home = () => overview().projects
  function virtual() {
    if (error) return card('Proxmox VE', note(esc(error)), btn('refresh', L.retry, 'refresh-cw'))
    if (!pve?.configured)
      return card(
        'Proxmox VE',
        note(L.pveSetup) +
          code(
            'pve-config',
            JSON.stringify({ origin: 'https://pve.example.org:8006', token: 'user@pve!serverus=…' }, null, 2),
          ),
      )
    return card(
      L.vmList,
      note(L.vmHint) +
        pve.vms
          .map((v) =>
            block(
              'server',
              v.name + ' · ' + v.vmid,
              v.node + ' · ' + v.cores + ' vCPU · ' + diskSize(v.memory),
              v.template
                ? btn('op-clone', L.vmClone, 'copy', '', v.vmid)
                : v.status === 'running'
                  ? `<span class="pill on">${L.running}</span>` +
                    small('op-reboot', L.vmReboot, 'refresh-cw', v.vmid) +
                    small('op-shutdown', L.vmShutdown, 'square', v.vmid)
                  : v.status === 'stopped'
                    ? btn('op-start', L.start, 'play', '', v.vmid)
                    : L.vmUnknown,
            ),
          )
          .join(''),
      btn('refresh', L.refresh, 'refresh-cw'),
    )
  }
  function deploy() {
    if (!enabled('deploy')) return ''
    return card(L.deployStack, note(L.deployHint), btn('op-plan', L.planStack, 'cloud'))
  }
  const controls = { clone: L.vmClone, start: L.start, shutdown: L.vmShutdown, reboot: L.vmReboot }
  function archiveFields(site, configure) {
    const rule = archives.rules.find((r) => r.site === site)
    return `${configure ? `<label>${L.dailyUtc}<select required name="hour">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${(rule?.hour ?? 3) === i ? 'selected' : ''}>${String(i).padStart(2, '0')}:00</option>`).join('')}</select></label>` : ''}
      ${archives.s3 || rule?.bucket ? `<label>${L.bucket}<input name="bucket" autocomplete="off" maxlength="63" value="${esc(rule?.bucket || '')}"></label>` : note(L.s3Setup)}`
  }
  async function act(a, n) {
    const op = a.slice(3)
    if (op === 'edition') {
      const preset = presets[n]
      const changes = modules
        .map(([key, title]) => {
          const i = keys.indexOf(key)
          const state = i < 0 || (preset[i + 3] ?? true)
          if (state === enabled(key)) return ''
          return `<div class="edition-change"><span>${title}</span><b>${state ? L.enableNow : L.disableNow}</b></div>`
        })
        .join('')
      return show(
        L.applyEdition + ' · ' + preset[0],
        `<form id="op-edition" data-name="${n}">${note(preset[1])}${changes}${actions(L.applyEdition)}</form>`,
      )
    }
    if (op === 'schedule' || op === 'run') {
      const config = op === 'schedule',
        title = config ? L.schedule : L.runBackup
      const sites = home()
        .map((p) => `<option ${p.name === n ? 'selected' : ''}>${esc(p.name)}</option>`)
        .join('')
      show(
        title,
        `<form id="op-${op}"><label>${L.siteName}<select name="site">${sites}</select></label><div id="archive-fields"></div>${note(L.backupPolicy)}${actions(config ? L.save : title)}</form>`,
      )
      const field = $('#modal [name=site]')
      field.onchange = () => ($('#archive-fields').innerHTML = archiveFields(field.value, config))
      return field.onchange()
    }
    if (op === 'pause') {
      if (!window.confirm(L.pauseBackup + ' · ' + n + '?')) return
      await request('archives', { action: 'pause', site: n })
      return done()
    }
    if (op === 'remote' || op === 'local') {
      if (demo) return show(L.backups, note(L.demoNote))
      const data = await request('archives', { action: 'download', id: n, remote: op === 'remote' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
      link.download = data.snapshot.site + '-' + data.snapshot.revision + '.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      return
    }
    if (op === 'plan') {
      if (!enabled('docker')) throw Error(L.dockerDisabled)
      plan = await request('deploy')
      const states = {
        starting: L.deployStarting,
        ready: L.envReady,
        interrupted: L.deployInterrupted,
        failed: L.failed,
      }
      const previous = plan.last
        ? note(esc(when(plan.last.started) + ' · ' + states[plan.last.state])) +
          (plan.last.digest && plan.last.digest !== plan.digest ? note(L.deployChanged) : '')
        : ''
      return show(
        L.planStack,
        `<form id="op-apply">${note(L.deployHint)}${previous}${code('deploy-dns', plan.dns)}<details><summary>Docker Compose · ${esc(plan.project)}</summary>${code('deploy-json', JSON.stringify(plan.compose, null, 2))}</details>
       ${demo ? note(L.demoNote) : ''}${plan.linux ? actions(L.deployStack) : note(L.linuxOnly) + btn('close', L.close)}</form>`,
      )
    }
    if (Object.hasOwn(controls, op)) {
      const vm = pve.vms.find((v) => String(v.vmid) === n)
      const extra =
        op === 'clone'
          ? `<label>${L.vmId}<input name="newid" type="number" min="100" max="999999999" required></label><label>${L.orgName}<input name="name" maxlength="48" autocomplete="off" required></label>`
          : ''
      return show(
        controls[op],
        `<form id="op-vm" data-id="${vm.vmid}" data-op="${op}"><b>${esc(vm.node + ' / ' + vm.name + ' · ' + vm.vmid)}</b>${extra}${note(demo ? L.demoNote : L.vmConfirm)}${actions(controls[op])}</form>`,
      )
    }
  }
  async function submit(form) {
    const op = form.id.slice(3)
    const v = Object.fromEntries(new FormData(form))
    if (op === 'edition') await request('editions/' + form.dataset.name, {}, 'PUT')
    if (op === 'run' || op === 'schedule') {
      if (v.hour !== undefined) v.hour = Number(v.hour)
      v.bucket = (v.bucket || '').trim()
      await request('archives', { action: op, ...v })
    }
    if (op === 'apply') {
      if (!plan?.linux) throw Error(L.linuxOnly)
      await request('deploy', { digest: plan.digest })
      await done()
      return show(L.deployStack, note(demo ? L.demoNote : L.deployOk) + btn('close', L.close))
    }
    if (op === 'vm') {
      const vm = pve.vms.find((vm) => String(vm.vmid) === form.dataset.id)
      if (v.newid !== undefined) {
        if (!validName(v.name)) throw Error(L.invalidName)
        v.newid = Number(v.newid)
      }
      const result = await request('proxmox', { action: form.dataset.op, node: vm.node, vmid: vm.vmid, ...v })
      await done()
      return show('Proxmox VE', note(L.vmTask) + code('vm-task', result.task) + btn('close', L.close))
    }
    return done()
  }
  async function load(page) {
    clearTimeout(timer)
    const id = ++serial
    error = ''
    if (page === 'monitor') return collect(id)
    records = []
    last = null
    archives = null
    pve = null
    try {
      if (page === 'backups' && enabled('snapshots')) archives = await request('archives')
      if (page === 'proxmox') pve = await request('proxmox')
    } catch (e) {
      error = e.message
    }
  }
  return { edition, presets, modules, load, act, submit, catalog, metrics, schedule, virtual, deploy }
}
