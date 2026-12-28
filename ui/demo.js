// Demo adapter. Files stay on the device and are never executed here.
const demoKey = 'serverus-demo-v1'
function seed() {
  const time = Math.floor(Date.now() / 1000)
  const projects = ['studio', 'green-shop', 'docs', 'portfolio'].map((name, i) => ({
    name,
    running: i !== 2,
    files: [14, 86, 42, 19][i],
    bytes: [2483200, 9514700, 372000, 5748200][i],
    revision: 10 - i,
    created: time - 1823 - i * i * 34560,
    rollback: i === 0,
  }))
  return {
    projects,
    events: projects.map(({ name, created }, i) => ({
      name,
      time: created,
      action: i === 0 ? 'update' : 'create',
    })),
    os: 'windows',
    version: '0.22.0',
    scope: null,
    containers: [
      {
        id: 'demo-shop-db',
        name: 'shop-db',
        image: 'mariadb:11.4',
        running: true,
        ports: '127.0.0.1:3309 → 3306/tcp',
        catalog: [
          { name: 'app', bytes: 196608, uid: '', users: [] },
          {
            name: 'orders',
            bytes: 7823360,
            uid: 'example',
            columns: [
              { table: 'orders', name: 'id', kind: 'bigint', nullable: 'NO' },
              { table: 'orders', name: 'amount', kind: 'decimal(18,4)', nullable: 'NO' },
              { table: 'orders', name: 'comment', kind: 'text', nullable: 'YES' },
            ],
            users: [{ login: 'sv_reports_demo', level: 'read' }],
          },
        ],
      },
      {
        id: 'nginx-demo',
        name: 'local-gateway',
        image: 'nginx:stable-alpine',
        running: true,
        ports: '127.0.0.1:8001 → 80/tcp',
      },
    ],
  }
}
function resetDemo() {
  localStorage.removeItem(demoKey)
  sessionStorage.removeItem('client')
}
function simulate(path, body) {
  const db = JSON.parse(localStorage.getItem(demoKey) || 'null') || seed()
  const scope = sessionStorage.getItem('client')
  const [area, name, action] = path.split('/')
  const save = () => localStorage.setItem(demoKey, JSON.stringify(db))
  db.modules ??= { docker: true, sharing: true, mcp: true }
  db.version = '0.22.0'
  db.modules.environments ??= true
  db.dev ??= [{ name: 'studio-dev', runtime: 'nginx-php', running: true }]

  const L = window.demoStrings
  if (
    scope &&
    [
      'git',
      'workspace',
      'extensions',
      'web',
      'host',
      'zones',
      'replicas',
      'terminal',
      'reports',
      'waf',
    ].includes(area)
  )
    throw Error(L.ownerOnly)
  if (area === 'reports') {
    const hourly = action === '1',
      count = hourly ? 24 : +action,
      step = hourly ? 3600 : 86400
    const site = db.projects.find((s) => s.name === name)
    const now = Math.floor(Date.now() / 1000 / step)
    const buckets = Array.from({ length: count }, (_, i) => {
      const t = now - count + 1 + i
      const requests = Math.round(
        (hourly ? 32 : 760) * (1.3 + Math.sin(t * 0.72 + site.files) * 0.45 + Math.cos(t * 2.35) * 0.31),
      )
      return {
        start: t * step,
        requests,
        bytes: requests * (4028 + (t % 17) * 260),
        errors: Math.floor((requests * (t % 7)) / 220),
        hits: Math.floor(requests * 0.18),
        secure: Math.floor(requests * 0.86),
      }
    })
    return { site: name, step, buckets }
  }
  if (area === 'waf') {
    const site = db.projects.find((s) => s.name === name)
    const p = (site.waf ??= { blocking: false, exclusions: [], revision: 0 })
    if (body) {
      if (body.revision !== p.revision) throw Error(L.staleRevision)
      Object.assign(p, body, { revision: p.revision + 1 })
      save()
    }
    return {
      ...p,
      config:
        'SecRuleEngine ' +
        (p.blocking ? 'On' : 'DetectionOnly') +
        '\n' +
        p.exclusions.map((id) => 'SecRuleRemoveById ' + id + '\n').join(''),
    }
  }
  if (area === 'terminal') {
    const dbKey = 'demo-console-' + name
    const info = simulate('files/' + name, { action: 'list' })
    const help = 'help  pwd  ls  cd  cat  wc  exit'
    if (body.action === 'open') {
      const state = {
        session: 'demo-' + Date.now(),
        remaining: 100,
        cwd: '/',
        revision: info.revision,
        expires: Date.now() + 600000,
      }
      sessionStorage.setItem(dbKey, JSON.stringify(state))
      return { ...state, output: help }
    }
    const s = JSON.parse(sessionStorage.getItem(dbKey) || 'null')
    if (
      !s ||
      s.session !== body.session ||
      s.remaining === 0 ||
      s.revision !== info.revision ||
      Date.now() > s.expires
    )
      throw Error(L.consoleExpired)
    if (body.action === 'close' || body.line === 'exit') {
      sessionStorage.removeItem(dbKey)
      return { closed: true }
    }
    const [verb, ...tail] = body.line.split(' '),
      arg = tail.join(' ').trim()
    let path = (arg.startsWith('/') ? arg : s.cwd + '/' + arg).replace(/^\/+/, '').replace(/\/$/, '')
    if (verb === 'cd' && !arg) path = ''
    if (verb === 'cd' && arg === '..') path = s.cwd.split('/').slice(1, -1).join('/')
    const prefix = path ? path + '/' : ''
    let output
    if (verb === 'help') output = help
    if (verb === 'pwd') output = s.cwd
    if (verb === 'cd' || verb === 'ls') {
      const names = info.files
        .filter((r) => r.path.startsWith(prefix))
        .map((r) => r.path.slice(prefix.length).replace(/\/.*/, '/'))
      if (names.length) {
        output = verb === 'cd' ? '' : [...new Set(names)].sort().join('\n')
        if (verb === 'cd') s.cwd = '/' + path
      }
    }
    if (['cat', 'wc'].includes(verb) && info.files.some((f) => f.path === path)) {
      const data = simulate('files/' + name, { action: 'read', path }).content
      output = verb === 'cat' ? data : data.split('\n').length - 1 + '  ' + new Blob([data]).size + ' B'
    }
    if (output === undefined) throw Error(L.consoleBad)
    s.remaining--
    sessionStorage.setItem(dbKey, JSON.stringify(s))
    return { ...s, output }
  }
  if (area === 'replicas') {
    const r = (db.replicas ??= { exports: [], copies: [] })
    if (!body) return { ...r, peers: (db.peers || [{ name: 'node-01' }]).map((p) => p.name) }
    const { action, name, peer } = body
    const row = r.copies.find((c) => c.name === name)
    if (action === 'grant') r.exports.push(name)
    if (action === 'revoke') r.exports = r.exports.filter((n) => n !== name)
    if (action === 'remove') r.copies = r.copies.filter((c) => c !== row)
    if (action === 'join' || action === 'sync') {
      if (
        !/^[a-z0-9.-]+\.[a-z]+$/.test(name) ||
        db.zones?.some((z) => z.name === name) ||
        (row && action === 'join')
      )
        throw Error(L.zoneInvalid)
      const revision = (row?.revision || 0) + 1
      const next = {
        name,
        peer: peer || row.peer,
        revision,
        stamp: Math.floor(Date.now() / 1000),
        bind: `$ORIGIN ${name}.\n$TTL 3600\n@ IN SOA ns1.example.org. hostmaster.${name}. ( ${revision} 3600 900 1209600 300 )\n@ IN NS ns1.example.org.\n`,
      }
      if (row) Object.assign(row, next)
      else r.copies.push(next)
    }
    save()
    return action === 'grant' ? { token: 'demo-zone-key' } : { ok: true }
  }
  if (area === 'cron') {
    if (scope) throw Error(L.ownerOnly)
    const domains = (db.domains || [{ site: 'studio' }]).map((d) => d.site)
    const state = (db.cron ??= { jobs: [], history: [] })
    state.jobs = state.jobs.filter(
      (j) => db.projects.some((p) => p.name === j.site) && (j.task !== 'tls' || domains.includes(j.site)),
    )
    const { action, id, revision, schedule, site, task } = body || {}
    const job = state.jobs.find((j) => j.id === id)
    if (action && action !== 'create' && (!job || job.revision !== revision)) throw Error(L.staleRevision)
    if (['create', 'edit'].includes(action)) {
      const fields = schedule.split(/\s+/)
      if (
        fields.length !== 5 ||
        fields.some((s, i) =>
          s.split(',').some((part) => {
            const m = part.match(/^(\*|[0-9]{1,2})(?:-([0-9]{1,2}))?(?:\/([0-9]{1,2}))?$/)
            if (!m) return true
            const min = [0, 0, 1, 1, 0][i],
              max = [59, 23, 31, 12, 7][i],
              star = m[1] === '*'
            return (
              (star && !!m[2]) ||
              (!star && (+m[1] < min || +m[1] > max)) ||
              (m[2] && (+m[2] < +m[1] || +m[2] > max)) ||
              (m[3] && ((!star && !m[2]) || +m[3] < 1 || +m[3] > max - min + 1))
            )
          }),
        )
      )
        throw Error(L.cronInvalid)
    }
    if (action === 'create') {
      if (
        !['backup', 'tls', 'integrity'].includes(task) ||
        state.jobs.length >= 128 ||
        (task === 'tls' && !domains.includes(site))
      )
        throw Error(L.cronTarget)
      state.jobs.push({ id: String(Date.now()), site, task, schedule, revision: 1, enabled: true })
    }
    if (action === 'edit') Object.assign(job, { schedule, enabled: body.enabled, revision: revision + 1 })
    if (action === 'run') {
      state.history.unshift({ job: id, started: Math.floor(Date.now() / 1000), manual: true, result: 'ok' })
      let count = 0
      state.history = state.history.filter((h) => h.job !== id || ++count <= 20)
    }
    if (action === 'remove') state.jobs = state.jobs.filter((j) => j !== job)
    state.history = state.history.filter((h) => state.jobs.some((j) => j.id === h.job))
    save()
    return action === 'run' ? { result: 'ok' } : { ...state, domains }
  }
  if (area === 'tls') {
    if (scope) throw Error(L.ownerOnly)
    const domain = db.domains.find((d) => d.site === body.site)
    if (!domain) throw Error(L.badDomain)
    const checked = Math.floor(Date.now() / 1000)
    if (body.action === 'disable') domain.tls.daily = false
    else domain.tls = { checked, daily: body.daily, status: 'soon', expires: checked + 21 * 86400 }
    save()
    return domain.tls
  }
  if (path === 'zones/publish') {
    const z = db.zones.find((z) => z.name === body.name)
    if (z?.revision !== body.revision) throw Error(L.staleRevision)
    const digest = 'demo-' + z.revision
    const posts = z.published
      ? []
      : z.records
          .filter((r) => r.type !== 'NS')
          .map((r) => ({
            name: r.host === '@' ? z.name : r.host + '.' + z.name,
            type: r.type,
            content: r.value,
            ttl: r.ttl,
          }))
    if (body.digest === digest) {
      z.published = true
      save()
    }
    return { posts, digest, conflicts: [], applied: !!body.digest }
  }
  if (area === 'zones') {
    const zones = (db.zones ??= [])
    if (!body) return { zones }
    const { name, action, records, revision } = body
    if (db.replicas?.copies.some((c) => c.name === name)) throw Error(L.zoneInvalid)
    if (action === 'delete' && db.replicas)
      db.replicas.exports = db.replicas.exports.filter((n) => n !== name)
    const prev = zones.find((x) => x.name === name)
    if ((prev?.revision || 0) !== revision) throw Error(L.staleRevision)
    const ns = records?.find((r) => r.host === '@' && r.type === 'NS')
    if (action === 'save' && (!ns || !/^[a-z0-9.-]+\.[a-z]+$/.test(name))) throw Error(L.zoneInvalid)
    db.zones = zones.filter((x) => x.name !== name)
    if (action === 'save') {
      const dot = (s) => s.replace(/\.$/, '') + '.'
      const bind =
        `$ORIGIN ${name}.\n$TTL 3600\n@ IN SOA ${dot(ns.value)} hostmaster.${name}. ( ${revision + 1} 3600 900 1209600 300 )\n` +
        records
          .map(
            (r) =>
              `${r.host} ${r.ttl} IN ${r.type} ${r.type === 'TXT' ? JSON.stringify(r.value) : ['NS', 'CNAME', 'MX'].includes(r.type) ? dot(r.value) : r.value}\n`,
          )
          .join('')
      db.zones.push({ name, records, revision: revision + 1, bind })
    }
    save()
    return { ok: true }
  }
  const packages = (db.packages ??= [
    { id: 'core-web', title: 'Nginx · PHP 8.4', runtime: 'nginx-php', config: { php: '8.4' }, services: [] },
    {
      id: 'core-shop',
      title: 'Apache · PHP 8.3 · MySQL',
      runtime: 'apache-php',
      config: { php: '8.3' },
      services: ['mysql'],
    },
    { id: 'core-node', title: 'Node.js · Redis', runtime: 'node', config: {}, services: ['redis'] },
  ])
  if (area === 'databases' && action === 'phpmyadmin' && !scope) return { ok: true }
  if (area === 'extensions') {
    if (body) {
      const p = packages.find((x) => x.id === body.id)
      if (!p) throw Error(L.unknownModule)
      p.installed = body.action !== 'remove'
      p.enabled = !['disable', 'remove'].includes(body.action)
      save()
    }
    return {
      items: packages.map((p, i) => ({
        ...p,
        licensed: true,
        version: 1,
        latest: 1,
        description: [L.pkgWeb, L.pkgShop, L.pkgNode][i],
      })),
    }
  }
  if (area === 'workspace') {
    const server = db.dev.find((s) => s.name === name)
    if (!server) throw Error(L.missingProject)
    const path =
      server.runtime === 'node' ? 'server.cjs' : server.runtime.includes('php') ? 'index.php' : 'index.html'
    let content =
      server.demoContent ??
      (path === 'server.cjs'
        ? "console.log('Serverus')"
        : path === 'index.php'
          ? '<?php echo PHP_VERSION;'
          : '<h1>Serverus</h1>')
    if (body.action === 'list') return { files: [{ path, bytes: content.length }] }
    if (body.action === 'write') {
      server.demoContent = content = body.content
      save()
    }
    return { path, content, revision: String(content.length) }
  }
  if (area === 'git') {
    const links = (db.gitLinks ??= [])
    if (!body) return { links, interval: 60 }
    const item = links.find((r) => r.name === body.name)
    if (body.action === 'link') {
      if (db.projects.some((p) => p.name === body.name) || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(body.name))
        throw Error(L.invalidName)
      const now = Math.floor(Date.now() / 1000)
      db.projects.push({ name: body.name, revision: 1, created: now, running: true, bytes: 2052, files: 1 })
      links.push({
        ...body,
        branch: body.branch || 'main',
        directory: body.directory || 'public',
        revision: 1,
        current: 1,
        head: '3af6aa12810b',
        checked: now,
      })
    } else if (body.action === 'unlink') db.gitLinks = links.filter((x) => x !== item)
    else if (body.action === 'sync') {
      item.checked = Math.floor(Date.now() / 1000)
      item.revision = item.current
    } else item.automatic = body.action === 'resume'
    save()
    return { ok: true }
  }
  if (area === 'web') {
    const site = db.projects.find((s) => s.name === name)
    const r = (site.ruleset ??= {
      revision: 0,
      siteRevision: site.revision,
      baseline: false,
      changes: [],
      rules: { directory: '', username: '', missing: '', redirects: {} },
    })
    r.scanner = true
    r.savings = { saved: 124742811, compressed: 75054, hits: 28732 }
    r.usage = { requests: 182101, bytes: 1137862111, errors: 2139 }
    const av = (r.antivirus ??= { hours: 0, due: 0, history: [], blocked: [] })
    const stamp = Math.floor(Date.now() / 1000)
    if (body?.action === 'schedule') {
      av.hours = body.hours
      av.due = body.hours ? stamp + body.hours * 3600 : 0
    }
    if (body?.action === 'scan') {
      const matches = [{ path: 'sample.txt', digest: 'demo', result: 'ClamAV · ' + L.demo }]
      const scan = {
        matches,
        stamp,
        count: 1,
        scanned: site.files,
        revision: site.revision,
        scheduled: false,
      }
      av.history.unshift(scan)
      av.history = av.history.slice(0, 20)
      save()
      return scan
    }
    if (body?.action === 'block') {
      av.blocked = av.blocked.filter((b) => b.path !== body.path)
      if (body.enabled) av.blocked.push({ path: body.path, digest: body.digest })
    }
    if (body?.action === 'save') {
      r.rules = body.rules
      r.revision++
      r.protected = !!r.rules.directory
    }
    if (body?.action === 'baseline') r.baseline = true
    save()
    return r
  }
  if (area === 'host') {
    if (body) return { text: L.demo + ' · ' + body.name, ok: true }
    return {
      os: 'Linux',
      host: 'demo-01',
      interfaces: [{ name: 'eth0', received: 349182718, transmitted: 5192336456, rx: 512000, tx: 1123456 }],
      kernel: '6.8',
      uptime: 102120,
      load: [0.43, 0.28, 0.11],
      count: 3,
      control: false,
      reports: [
        'network',
        'sockets',
        'firewall',
        'queue',
        'dns',
        'jobs',
        'cron',
        'apache',
        'web',
        'alerts',
        'mysql',
      ],
      units: ['nginx', 'postfix', 'mysql'].map((name) => ({ name, active: 'active', startup: 'enabled' })),
      processes: ['nginx', 'php-fpm', 'mysqld'].map((name, i) => ({
        name,
        pid: 100 + i,
        memory: 50000000 * (i + 1),
        cpu: 8 - i,
      })),
    }
  }
  for (const key of ['monitor', 'proxmox', 'deploy', 'snapshots']) db.modules[key] ??= true
  if (['metrics', 'proxmox', 'archives', 'editions', 'deploy'].includes(area) && scope)
    throw Error(L.ownerOnly)
  if (scope && ['publisher', 'apps', 'onboarding'].includes(area)) throw Error(L.ownerOnly)
  if (area === 'publisher')
    return {
      instance: 'demo-eu-01',
      edition: 'provider',
      expires: Math.floor(Date.now() / 1000) + 86400 * 120,
      target: 'windows-x86_64',
      version: db.version,
      updates: true,
    }
  if (area === 'apps') {
    const rows = (db.cms ??= [
      { name: 'studio-blog', project: 'serverus-a1234', kind: 'wordpress', state: 'running', port: 18712 },
    ])
    if (!body)
      return {
        instances: rows,
        customers: simulate('accounts')
          .sites.filter((c) => !rows.some((r) => r.site === c.site))
          .map(({ site, org }) => ({ site, org })),
      }
    const instance = rows.find((i) => i.name === body.name)
    if (body.action === 'install') {
      if (!/^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(body.name)) throw Error(L.invalidName)
      if (instance) throw Error(L.duplicateProject)
      if (body.customer && rows.some((r) => r.site === body.customer.site)) throw Error(L.cmsAssigned)
      rows.push({
        ...body,
        ...body.customer,
        project: 'serverus-' + body.name,
        state: 'running',
        port: 18713 + rows.length,
      })
    } else if (body.action === 'remove') db.cms = rows.filter((i) => i !== instance)
    else instance.state = body.action === 'stop' ? 'stopped' : 'running'
    save()
    return { ok: true }
  }
  if (area === 'ftps') {
    if (scope) throw Error(L.ownerOnly)
    const ft = (db.ftps ??= { address: '127.0.0.1', server: null, accounts: [] })
    ft.enabled = db.modules.sharing
    if (!body) return ft
    const { action, port, username, site, write, days, id } = body
    if (!ft.enabled && ['start', 'create'].includes(action)) throw Error(L.sharingDisabled)
    if (action === 'start') {
      if (port >= 40000 && port <= 40031) throw Error(L.ftAddress)
      ft.server = { port, fingerprint: 'f17c2de8'.repeat(8) }
    }
    if (action === 'stop') ft.server = null
    if (action === 'revoke') ft.accounts = ft.accounts.filter((a) => a.id !== id)
    if (action === 'create') {
      if (ft.accounts.some((a) => a.username === username)) throw Error(L.ftInvalid)
      const entry = {
        id: String(Date.now()),
        site,
        username,
        write: write ? 1 : 0,
        expires: Math.floor(Date.now() / 1000) + 86400 * days,
        last: null,
      }
      ft.accounts.push(entry)
      save()
      return { ...entry, password: 'demo-only' }
    }
    save()
    return { ok: true }
  }
  if (area === 'mail') {
    const boxes = (db.mailboxes ??= [
      {
        domain: 'studio.example.org',
        user: 'team',
        active: true,
        bytes: 1024 ** 3,
        used: 32521405,
        messages: 142,
      },
    ])
    const forwards = (db.forwards ??= [])
    const host = 'mail.studio.example.org'
    const addr = body?.email
    const box = boxes.find((m) => m.user + '@' + m.domain === addr)
    const groups = (db.mailGroups ??= { links: [], lists: [], pending: [] })
    const members = db.accounts?.members || [
      { username: 'anna', site: 'studio' },
      { username: 'alex', site: 'green-shop' },
    ]
    const time = Math.floor(Date.now() / 1000)
    if (name === 'subscriptions') {
      const subscriptions = []
      for (const link of groups.links.filter(
        (l) => scope && members.some((m) => m.username === l.username && m.site === scope),
      )) {
        for (const a of groups.lists) {
          const live = forwards.find((r) => r.active && r.id === a.alias)
          if (!live) continue
          const email = link.email
          const pending = groups.pending.some((p) => p.alias === a.alias && p.email === email)
          subscriptions.push({ ...a, email, pending, subscribed: live.targets.includes(email) })
        }
      }
      if (!body) return { subscriptions }
      const item = subscriptions.find((s) => s.email === addr && s.alias === body.alias)
      if (!item) throw Error(L.projectDenied)
      if (body.action === 'join' && !item.pending && !item.subscribed)
        groups.pending.push({
          ...item,
          username: groups.links.find((l) => l.email === addr).username,
          id: String(Date.now()),
          created: time,
        })
      if (body.action === 'cancel')
        groups.pending = groups.pending.filter((r) => r.alias !== item.alias || r.email !== addr)
      if (body.action === 'leave') {
        const a = forwards.find((r) => r.id === item.alias)
        if (a.targets.length === 1) throw Error(L.mxLast)
        a.targets = a.targets.filter((t) => t !== addr)
      }
      save()
      return { ok: true }
    }
    if (scope) throw Error(L.ownerOnly)
    if (name === 'lists') {
      if (!body) return { ...groups, members }
      const { username, alias, address, id } = body
      switch (body.action) {
        case 'assign':
          groups.links.push({ username, email: addr })
          break
        case 'unassign':
          groups.links = groups.links.filter((l) => l.email !== addr)
          groups.pending = groups.pending.filter((p) => p.email !== addr)
          break
        case 'publish':
          groups.lists.push({ alias, address })
          break
        case 'hide':
          groups.lists = groups.lists.filter((l) => l.alias !== alias)
          groups.pending = groups.pending.filter((p) => p.alias !== alias)
          break
        case 'approve':
        case 'reject': {
          const r = groups.pending.find((p) => p.id === id)
          if (body.action === 'approve') forwards.find((a) => a.id === r.alias).targets.push(r.email)
          groups.pending = groups.pending.filter((p) => p.id !== id)
          break
        }
      }
      save()
      return { ok: true }
    }
    if (name === 'host') {
      const server = (db.mailHost ??= { host, tag: '2026-12a', supported: true, copies: [], job: null })
      if (!body) return server
      const { task, digest } = body
      const copy = server.copies.find((c) => c.id === task.id)
      if (!digest) return { supported: true, tag: server.tag, digest: 'demo', sha256: copy?.sha256 }
      const result = {}
      if (task.action === 'check' || task.action === 'restartav')
        result.checks = (
          task.action === 'check' ? ['Postfix', 'Dovecot', 'Rspamd', 'ClamAV'] : ['ClamAV']
        ).map((name) => ({ name, ok: true }))
      if (task.action === 'backup') {
        server.copies.unshift({
          email: task.email,
          id: String(Date.now()),
          host,
          bytes: 10240,
          sha256: 'demo',
          time,
        })
        let count = 0
        server.copies = server.copies.filter((c) => c.email !== task.email || ++count <= 7)
      }
      if (task.action === 'restore') result.folder = copy.folder = 'Serverus-' + task.id
      server.job = { id: String(Date.now()), task, state: 'done', time, result }
      save()
      return server.job
    }
    if (name === 'tools') {
      const entries = (db.queue ??= [
        {
          id: 'D2E41C005',
          state: 'deferred',
          sender: 'news@example.org',
          recipients: ['team@studio.example.org'],
          bytes: 45811,
          arrival: Math.floor(Date.now() / 1000) - 480,
          revision: 'demo',
        },
      ])
      switch (body.action) {
        case 'quarantine': {
          const entries = (db.held ??= [false, true].map((virus, i) => ({
            id: i + 1,
            sender: 'updates@example.org',
            subject: virus ? 'sample.zip' : 'Newsletter',
            recipient: 'team@studio.example.org',
            created: Math.floor(Date.now() / 1000) - 300,
            virus,
            revision: 'demo',
          })))
          save()
          return {
            entries,
            services: ['clamd', 'rspamd', 'postfix', 'dovecot'].map((s) => ({
              name: s + '-mailcow',
              running: true,
            })),
          }
        }
        case 'review': {
          const item = db.held.find((e) => e.id === body.id)
          if (!item || item.revision !== body.revision) throw Error(L.mailChanged)
          if (item.virus && body.command === 'release') throw Error(L.mailVirus)
          db.held = db.held.filter((e) => e !== item)
          break
        }
        case 'reputation': {
          const address = '192.0.2.10'
          const history = (db.checks ??= [])
          if (body.check) {
            history.unshift({ address, result: 'clear', stamp: Math.floor(Date.now() / 1000) })
            save()
          }
          return { address, history, next: 0 }
        }
        case 'traffic':
          return { incoming: 37, outgoing: 14, rejected: 4, marked: 8, deferred: 2 }
        case 'probe':
          return { host, checks: [587, 465, 993].map((port) => ({ port, ok: true })) }
        case 'queue':
          return { entries }
        case 'message': {
          const entry = entries.find((e) => e.id === body.id && e.revision === body.revision)
          if (!entry) throw Error(L.mailChanged)
          if (['delete', 'deliver'].includes(body.command)) db.queue = entries.filter((e) => e !== entry)
          else {
            entry.state = body.command === 'hold' ? 'hold' : 'deferred'
            entry.revision += '1'
          }
          break
        }
        case 'verify': {
          const { records, dkim } = simulate('mail/tools', { action: 'dns', domain: body.domain })
          const checks = records.map((r, i) => ({
            kind: ['MX', 'SPF', 'DMARC', 'DKIM'][i],
            name: (r.host === '@' ? '' : r.host + '.') + body.domain,
            expected: r.value,
            actual: i === 2 ? [] : [r.value],
            state: i === 2 ? 'missing' : 'match',
          }))
          return { checks, dkim, resolver: 'dns.google' }
        }
        case 'dns': {
          const records = [
            ['@', 'MX', '10 ' + host],
            ['@', 'TXT', 'v=spf1 mx ~all'],
            ['_dmarc', 'TXT', 'v=DMARC1; p=none'],
          ]
          if (db.dkim) records.push(['dkim._domainkey', 'TXT', 'v=DKIM1; k=rsa; p=DEMO'])
          return {
            records: records.map(([host, type, value]) => ({ host, type, value, ttl: 3600 })),
            dkim: !!db.dkim,
          }
        }
        case 'dkim':
          db.dkim = true
          break
        case 'inspect':
          return {
            score: box.score || [5, 15],
            filter: box.filter || { rules: [], enabled: false, blocked: false, revision: 'demo' },
          }
        case 'spam':
          box.score = [body.junk, body.reject]
          break
        case 'filter':
          if ((box.filter?.revision || 'demo') !== body.revision) throw Error(L.mailChanged)
          box.filter = {
            rules: body.rules,
            enabled: body.enabled,
            blocked: false,
            revision: body.revision + '1',
          }
          break
        default:
          throw Error(L.mailError)
      }
      save()
      return { ok: true }
    }
    for (const b of boxes) b.protocols ??= { smtp: true, imap: true, pop3: false, sieve: true }
    if (!body) return { host, domains: ['studio.example.org'], mailboxes: boxes, forwards }
    if (
      (body.action === 'unlink' && groups.lists.some((l) => l.alias === body.id)) ||
      (body.action === 'remove' && groups.links.some((l) => l.email === body.confirm))
    )
      throw Error(L.mxBound)
    if (['retarget', 'unlink'].includes(body.action)) {
      const a = forwards.find((r) => r.id === body.id)
      if (body.action === 'unlink') db.forwards = forwards.filter((r) => r !== a)
      else a.targets = body.targets
      save()
      return { ok: true }
    }
    if (['toggle', 'forward'].includes(body.action)) {
      const address = body.user + '@' + body.domain
      const found = forwards.find((r) => r.address === address)
      if (body.action === 'toggle') found.active = body.enabled
      else {
        if (found || boxes.some((m) => m.user + '@' + m.domain === address)) throw Error(L.mailError)
        forwards.push({ address, id: Date.now(), targets: body.targets, active: true })
      }
      save()
      return { ok: true }
    }
    const item = boxes.find((m) => m.user === body.user && m.domain === body.domain)
    if (body.action === 'protocol') item.protocols[body.protocol] = body.enabled
    else if (body.action === 'quota') item.bytes = body.mib * 1048576
    else if (body.action === 'reset') return { email: item.user + '@' + item.domain, password: 'demo-only' }
    else if (body.action === 'remove') {
      if (item.active || forwards.some((a) => a.targets.includes(body.confirm)))
        throw Error(L.mailDisabledFirst)
      db.mailboxes = boxes.filter((m) => m !== item)
    } else if (body.action === 'enable') item.active = body.enabled
    else {
      if (item) throw Error(L.mailError)
      boxes.push({ domain: body.domain, user: body.user, active: true, bytes: body.mib * 1048576, used: 0 })
    }
    save()
    return { email: body.user + '@' + body.domain, password: 'demo-only' }
  }
  if (area === 'registration') {
    const d = db.portal
    const plans = (
      db.accounts?.plans || [
        { name: 'start', mib: 32, cents: 900 },
        { name: 'business', mib: 160, cents: 2900 },
      ]
    ).filter((p) => d?.published.includes(p.name))
    if (!body) return { plans }
    if (!d.requests.some((r) => r.email === 'demo@example.org')) {
      d.requests.push({
        id: Date.now(),
        plan: body.plan,
        email: 'demo@example.org',
        created: Math.floor(Date.now() / 1000),
      })
      save()
    }
    return { ok: true }
  }
  if (area === 'onboarding') {
    const d = (db.portal ??= {
      published: ['start'],
      requests: [
        { email: 'alex@example.org', plan: 'start', id: 1, created: Math.floor(Date.now() / 1000) - 2700 },
      ],
      sites: [{ site: 'docs', org: 'green-labs', plan: 'start' }],
    })
    if (!body) {
      save()
      return {
        ...d,
        plans: db.accounts?.plans.map((p) => p.name) || ['start', 'business'],
        url: 'https://clients.example.org/',
        caddy: 'clients.example.org {\n    reverse_proxy 127.0.0.1:8788\n}',
      }
    }
    if (body.action === 'publish')
      d.published = body.enabled ? [...d.published, body.plan] : d.published.filter((p) => p !== body.plan)
    else d.requests = d.requests.filter((r) => r.id !== body.id)
    save()
    return { url: 'https://clients.example.org/#invite=demo-only' }
  }
  if (area === 'security') return { login: 'demo-owner' }
  if (area === 'cloud') {
    if (scope) throw Error(L.ownerOnly)
    const cloud = (db.cloud ??= {
      online: true,
      drive: null,
      objects: [
        {
          bucket: 'studio-assets',
          paths: ['brand/logo.svg', 'brand/cover.webp', 'index.html', 'main.css', 'readme.txt'],
        },
        { bucket: 'daily-backups', paths: ['studio.tar.gz'] },
        { bucket: 'media', paths: [] },
      ],
    })
    const { action: op, bucket, prefix = '', path: key } = body || {}
    if (!op)
      return {
        endpoint: cloud.online ? 'http://127.0.0.1:19000' : null,
        drive: cloud.drive,
        buckets: cloud.online ? cloud.objects.map((o) => ({ name: o.bucket })) : [],
      }
    const current = cloud.objects.find((o) => o.bucket === bucket)
    const demoData = btoa(unescape(encodeURIComponent(L.demoNote)))
    switch (op) {
      case 'start':
        cloud.online = true
        break
      case 'stop':
        cloud.online = false
        break
      case 'mount':
        cloud.drive = { bucket, mount: 'Z:\\' }
        break
      case 'unmount':
        cloud.drive = null
        break
      case 'bucket':
        if (!/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/.test(bucket)) throw Error(L.invalidName)
        if (current) throw Error(L.fileExists)
        cloud.objects.push({ bucket, paths: [] })
        break
      case 'remove':
        if (current.paths.length || cloud.drive?.bucket === bucket) throw Error(L.driveBusy)
        cloud.objects = cloud.objects.filter((o) => o !== current)
        break
      case 'upload':
        if (current.paths.includes(key)) throw Error(L.fileExists)
        current.paths.push(key)
        break
      case 'download':
        return { data: demoData }
      case 'delete':
        current.paths = current.paths.filter((p) => p !== key)
        break
      case 'list': {
        const items = new Map(),
          base = prefix ? prefix + '/' : ''
        for (const p of current.paths.filter((p) => p.startsWith(base))) {
          const [name, child] = p.slice(base.length).split('/')
          items.set(name, { name, folder: !!child, bytes: atob(demoData).length })
        }
        return { items: [...items.values()] }
      }
    }
    save()
    return { ok: true }
  }
  if (area === 'gpu') {
    const cards = (db.gpus ??= [
      {
        uuid: 'GPU-DEMO-001',
        name: 'NVIDIA L40S',
        memory: 46068,
        used: 19820,
        load: 61,
        temperature: 57,
        org: 'north-studio',
        job: 'running',
      },
      {
        uuid: 'GPU-DEMO-002',
        name: 'NVIDIA A100',
        memory: 81920,
        used: 0,
        load: 0,
        temperature: 30,
        org: null,
        job: null,
      },
    ])
    const customer =
      db.accounts?.sites.find((s) => s.site === scope)?.org ||
      (scope === 'studio' ? 'north-studio' : 'green-labs')
    const devices = scope ? cards.filter((c) => c.org === customer) : cards
    const organizations = db.accounts?.orgs.filter((o) => o.active).map((o) => o.name) || [
      'north-studio',
      'green-labs',
    ]
    if (!body)
      return {
        available: true,
        engine: true,
        workload: 'inference',
        devices,
        organizations: scope ? [] : organizations,
      }
    const d = devices.find((c) => c.uuid === body.uuid)
    if (!d || (scope && ['assign', 'release'].includes(body.action))) throw Error(L.projectDenied)
    if (body.action === 'assign') d.org = body.org
    if (body.action === 'release') d.org = null
    if (body.action === 'clear') d.job = null
    if (body.action === 'run' || body.action === 'stop') {
      const running = body.action === 'run'
      Object.assign(d, {
        job: running ? 'running' : 'exited',
        used: running ? 19820 : 0,
        load: running ? 61 : 0,
        temperature: running ? 57 : 30,
      })
    }
    save()
    return { ok: true }
  }
  if (area === 'assistant') return { answer: L.demoNote + ' ' + L.aiNote }
  if (area === 'fleet') {
    const { peers } = simulate('nodes')
    return {
      nodes: peers.map((p) => ({
        name: p.name,
        online: true,
        version: db.version,
        sites: p.sites.length,
        metrics: { cpu: 34, memory: 8 * 2 ** 30, used: 3 * 2 ** 30 },
      })),
    }
  }
  if (area === 'cloudflare') {
    const d = db.domains?.find((d) => d.site === body.site) || {
      domain: 'studio.example.org',
      address: '192.0.2.1',
    }
    const previous = db.dns?.[body.site] || '192.0.2.44'
    if (body.digest) {
      db.dns ??= {}
      db.dns[body.site] = d.address
      save()
    }
    return { domain: d.domain, address: d.address, digest: 'demo', previous }
  }
  if (area === 'payments') return { status: 'tested', live: false }
  if (area === 'commerce') {
    const now = Math.floor(Date.now() / 1000)
    const s = (db.services ??= {
      offers: ['Nano', 'Start', 'Pro'].map((name, i) => ({
        name: name.toLowerCase(),
        node: 'edge-01',
        template: 900 + i,
        cores: 2 ** i,
        memory: 2 ** (30 + i),
        cents: [500, 1200, 2400][i],
        enabled: 1,
      })),
      orders: [
        {
          id: 1,
          org: 'north-studio',
          offer: 'start',
          cents: 1200,
          state: 'ready',
          created: now - 7200,
          paid: now - 7100,
          name: 'studio-app',
          vmid: 101,
        },
        {
          id: 2,
          org: 'green-labs',
          offer: 'pro',
          cents: 2400,
          state: 'pending',
          created: now - 500,
          name: 'green-shop',
        },
      ],
    })
    const row = s.orders.find((r) => r.id === body?.id)
    const action = body?.action
    if (action === 'grant') db.buyerAllowed = body.enabled
    if (action === 'toggle') s.offers.find((o) => o.name === body.name).enabled = Number(body.enabled)
    if (action === 'offer') {
      if (s.offers.some((o) => o.name === body.name)) throw Error(L.orderError)
      s.offers.push({ ...body, cores: 2, memory: 4 * 2 ** 30, enabled: 1 })
    }
    if (action === 'order') {
      const id = s.orders.length + 1,
        o = s.offers.find((o) => o.name === body.offer)
      s.orders.unshift({
        id,
        org: 'green-labs',
        offer: o.name,
        cents: o.cents,
        state: 'pending',
        created: now,
        name: 'sv-demo-' + id,
      })
    }
    if (action === 'cancel') row.state = 'canceled'
    if (action === 'paid') Object.assign(row, { paid: now, state: 'ready', vmid: 200 + row.id })
    save()
    const invoices = db.accounts?.invoices || [
      { id: 2, period: new Date().toISOString().slice(0, 7), org: 'green-labs', cents: 900 },
    ]
    return {
      orders: s.orders.filter((r) => !scope || r.org === 'green-labs'),
      offers: s.offers.filter((o) => !scope || o.enabled),
      users: scope ? [] : [{ org: 'green-labs', username: 'alex', granted: db.buyerAllowed !== false }],
      invoices: invoices.filter((b) => !scope || b.org === 'green-labs'),
      checkouts: [],
      stripe: true,
      proxmox: db.modules.proxmox,
    }
  }
  if (area === 'metrics') {
    const point = (time) => {
      const i = time / 2
      const wave = (a, b) => 0.62 + 0.18 * Math.sin(i * a) + 0.13 * Math.cos(i * b) + 0.06 * Math.sin(i * 9.1)
      return {
        time,
        cores: 8,
        uptime: 340211,
        cpu: 58 * wave(0.35, 2.1),
        memory: 16 * 2 ** 30,
        used: 2 ** 30 * (7 + 3 * wave(0.7, 1.31)),
        rx: 15300000 * wave(0.8, 2.51),
        tx: 10700000 * wave(1.7, 0.58),
        disks: [
          { mount: 'C:', total: 480 * 2 ** 30, free: 183 * 2 ** 30 },
          { mount: 'D:', total: 960 * 2 ** 30, free: 628 * 2 ** 30 },
        ],
      }
    }
    const now = Math.floor(Date.now() / 2000) * 2
    return { ...point(now), history: Array.from({ length: 31 }, (_, i) => point(now - (30 - i) * 2)) }
  }
  db.profile ??= { pending: false, role: null, project: null, revision: 0 }
  const roleFlags = (name) => ({
    environments: ['local', 'hosting'].includes(name),
    docker: name !== 'node',
    sharing: !['local', 'node'].includes(name),
    mcp: name !== 'node',
    monitor: true,
    snapshots: true,
    deploy: !['local', 'node'].includes(name),
    proxmox: name === 'provider',
  })
  if (area === 'first-run') {
    if (scope) throw Error(L.ownerOnly)
    const transport = { command: 'serverus' }
    const components = ['php', 'nginx', 'apache', 'docker'].map((tool) => ({
      tool,
      ready: tool === 'docker' || db.packages?.includes(tool),
      download: true,
    }))
    if (!body)
      return {
        profile: db.profile,
        transport,
        components,
        roles: ['local', 'server', 'hosting', 'provider', 'node'].map((id) => ({
          id,
          available: true,
          modules: roleFlags(id),
        })),
      }
    if (body.revision !== db.profile.revision) throw Error(L.firstChanged)
    if (body.action === 'skip') return { profile: db.profile }
    db.profile = { pending: false, role: body.role, project: body.project, revision: db.profile.revision + 1 }
    db.modules = { ...roleFlags(body.role), mcp: !!body.project }
    db.packages = [...new Set([...(db.packages || []), ...body.install])]
    if (!db.modules.environments) db.dev.forEach((s) => (s.running = false))
    save()
    const args = ['mcp', '--project', body.project]
    if (body.allowUpdate) args.push('--allow-update')
    return {
      profile: db.profile,
      mcp: body.project ? { mcpServers: { serverus: { ...transport, args } } } : null,
    }
  }
  if (area === 'editions') {
    db.modules = roleFlags(name)
    db.profile = {
      pending: false,
      role: name,
      project: name === 'node' ? null : db.profile.project || 'studio',
      revision: db.profile.revision + 1,
    }
    if (!db.modules.environments) db.dev.forEach((s) => (s.running = false))
    save()
    return { ok: true }
  }
  if (area === 'proxmox') {
    db.vms ??= [
      { node: 'edge-01', vmid: 101, name: 'green-shop', status: 'running', cores: 4, memory: 8 * 2 ** 30 },
      { node: 'edge-02', vmid: 105, name: 'studio-dev', status: 'stopped', cores: 2, memory: 4 * 2 ** 30 },
      {
        node: 'edge-01',
        vmid: 900,
        name: 'ubuntu-24',
        template: true,
        status: 'stopped',
        cores: 2,
        memory: 2 * 2 ** 30,
      },
    ]
    if (!body) return { configured: true, vms: db.vms }
    const vm = db.vms.find((v) => v.vmid === body.vmid)
    if (!vm) throw Error(L.pveError)
    if (body.action === 'clone') {
      if (db.vms.some((v) => v.vmid === body.newid)) throw Error(L.invalidId)
      db.vms.push({ ...vm, name: body.name, vmid: body.newid, template: false })
    } else vm.status = body.action === 'shutdown' ? 'stopped' : 'running'
    save()
    return { task: 'DEMO / ' + vm.node + ' / ' + vm.vmid }
  }
  if (area === 'account-archives') {
    if (scope) throw Error(L.ownerOnly)
    if (!db.modules.snapshots) throw Error(L.moduleOff)
    const a = (db.customerRuns ??= { s3: true, history: [], rules: [], jobs: [] })
    const active = (name) => db.accounts.orgs.find((o) => o.name === name && o.active)
    a.rules = a.rules.filter((r) => active(r.org))
    for (const j of a.jobs) if (!active(j.target) && j.state === 'pending') j.state = 'cancelled'
    if (!body) return a
    const { action, org, hour, bucket = '', keep } = body
    const now = Math.floor(Date.now() / 1000)
    const id = 'demo-' + Date.now()
    let result = { ok: true }
    if (action === 'run') {
      const owner = active(org)
      const names = db.accounts.sites.filter((s) => s.org === org).map((s) => s.site)
      const copies = db.projects.filter((p) => names.includes(p.name))
      if (!copies.length) throw Error(L.bundleLimit)
      const dumps = (db.sqlLinks || []).filter((l) => names.includes(l.site)).length
      a.history.unshift({
        id,
        org,
        bucket,
        uploaded: !!bucket,
        time: now,
        sites: copies.length,
        dumps,
        bytes: owner.bytes,
        copies,
      })
      const retain = a.rules.find((r) => r.org === org)?.keep ?? 7
      a.history = a.history.filter(
        (r, i, rows) =>
          r.org !== org ||
          rows.slice(0, i).filter((s) => s.org === org).length < retain ||
          a.jobs.some((j) => j.state === 'pending' && j.archive === r.id),
      )
    } else if (action === 'restore') {
      const { id: archive, target, prefix, remote, at } = body.destination
      const record = a.history.find((r) => r.id === archive)
      if (
        !record ||
        !active(target) ||
        active(target).count ||
        a.jobs.some((j) => j.state === 'pending' && j.target === target)
      )
        throw Error(L.recoveryBusy)
      if (at != null && (at <= now || at > now + 2592000)) throw Error(L.recoveryTime)
      const copies = record.copies.map((p) => ({
        ...p,
        running: false,
        name: prefix ? prefix + '-' + p.name : p.name,
      }))
      if (copies.some((c) => db.projects.some((p) => p.name === c.name))) throw Error(L.duplicateProject)
      if (copies.some((c) => !/^[a-z0-9][a-z0-9-]{0,47}$/.test(c.name))) throw Error(L.invalidName)
      const sites = copies.map((c) => ({ name: c.name, members: {}, databases: [] }))
      result = {
        sites,
        source: record.org,
        target,
        plan: active(target).plan,
        bytes: record.bytes,
        digest: 'demo',
      }
      if (body.digest) {
        if (at) {
          a.jobs.unshift({ id, archive, target, prefix, remote, at, state: 'pending', org: record.org })
          result.queued = true
        } else {
          db.projects.push(...copies)
          db.accounts.sites.push(...copies.map((p) => ({ site: p.name, org: target })))
        }
      }
    } else if (action === 'cancel') {
      const j = a.jobs.find((j) => j.id === body.id && j.state === 'pending')
      if (!j) throw Error(L.staleRevision)
      j.state = 'cancelled'
    } else if (action === 'schedule' || action === 'pause') {
      a.rules = a.rules.filter((r) => r.org !== org)
      let next = Math.floor(now / 86400) * 86400 + hour * 3600
      if (next <= now) next += 86400
      if (action === 'schedule') a.rules.push({ org, hour, bucket, keep, next })
    }
    save()
    return result
  }
  if (area === 'archives') {
    const a = (db.archives ??= { s3: true, history: [], rules: [] })
    a.rules = a.rules.filter((r) => db.projects.some((p) => p.name === r.site))
    if (!body) return a
    const { site, bucket, hour } = body
    const now = Math.floor(Date.now() / 1000)
    if (body.action === 'run') {
      const p = db.projects.find((p) => p.name === site)
      a.history.unshift({
        site,
        id: 'test-' + Date.now(),
        revision: p.revision,
        bytes: p.bytes,
        bucket,
        uploaded: !!bucket,
        time: now,
      })
      a.history = a.history.filter(
        (r, i, rows) => rows.slice(0, i).filter((s) => s.site === r.site).length < 7,
      )
    } else {
      a.rules = a.rules.filter((r) => r.site !== site)
      let next = Math.floor(now / 86400) * 86400 + hour * 3600
      if (next <= now) next += 86400
      if (body.action === 'schedule') a.rules.push({ site, bucket, hour, next })
    }
    save()
    return { ok: true }
  }
  if (area === 'deploy') {
    if (!db.domains?.length) throw Error(L.badDomain)
    if (body) {
      db.deployed = {
        state: 'ready',
        sequence: db.resources?.sequence,
        started: Math.floor(Date.now() / 1000),
      }
      save()
      return { ok: true }
    }
    return {
      project: 'serverus-demo',
      compose: { demo: true, sites: db.domains.map((d) => d.domain) },
      linux: true,
      digest: 'demo',
      last: db.deployed,
      dns: db.domains.map((d) => d.domain + '. 300 IN A ' + d.address).join('\n'),
    }
  }
  if (area === 'accounts' || area === 'hosting' || area === 'tenancy') {
    if (scope) throw Error(L.ownerOnly)
    const period = new Date().toISOString().slice(0, 7)
    const a = (db.accounts ??= {
      plans: [
        { name: 'start', slots: 3, mib: 32, cents: 900 },
        { name: 'business', slots: 12, mib: 160, cents: 2900 },
      ],
      orgs: [
        { name: 'north-studio', plan: 'business', active: 1, started: period },
        { name: 'green-labs', plan: 'start', active: 1, started: period },
      ],
      sites: [
        { site: 'studio', org: 'north-studio' },
        { site: 'green-shop', org: 'green-labs' },
      ],
      members: [
        { username: 'anna', site: 'studio', role: 'editor' },
        { username: 'alex', site: 'green-shop', role: 'operator' },
      ],
      invoices: [
        { id: 1, period, org: 'north-studio', plan: 'business', cents: 2900, paid: 1 },
        { id: 2, period, org: 'green-labs', plan: 'start', cents: 900, paid: null },
      ],
    })
    db.domains ??= [{ site: 'studio', domain: 'studio.example.org', port: 2222, address: '192.0.2.1' }]
    a.sites = a.sites.filter((s) => db.projects.some((p) => p.name === s.site))
    const { action: op, ...item } = body || {}
    const reject = () => {
      throw Error(L.accountError)
    }
    const org = a.orgs.find((o) => o.name === item.org)
    let result = { ok: true }
    const resources = (db.resources ??= {
      sequence: 1,
      pool: [
        { address: '192.0.2.1', shared: 1, bind: 0, org: null },
        { address: '192.0.2.10', shared: 0, bind: 0, org: 'north-studio' },
        { address: '192.0.2.11', shared: 0, bind: 0, org: null },
      ],
      limits: {},
      overrides: {},
    })
    const defaults = { cpu: 100, memory: 512, processes: 128, upload: 0, readOnly: false }
    const config = (name) => resources.limits['$' + name] || { limits: defaults, files: 0 }
    const restrict = (p, s) =>
      !s
        ? p
        : {
            cpu: Math.min(p.cpu, s.cpu),
            memory: Math.min(p.memory, s.memory),
            processes: Math.min(p.processes, s.processes),
            readOnly: p.readOnly || s.readOnly,
            upload:
              Math.min(p.upload || Infinity, s.upload || Infinity) === Infinity
                ? 0
                : Math.min(p.upload || Infinity, s.upload || Infinity),
          }
    if (area === 'tenancy') {
      const orgs = a.orgs.filter((o) => o.active)
      const sites = db.domains.map((d) => {
        const org = a.sites.find((x) => x.site === d.site)?.org
        const plan = orgs.find((o) => o.name === org)?.plan
        const custom = resources.overrides['$' + d.site]
        return { ...d, org, plan, custom, limits: restrict(config(plan).limits, custom) }
      })
      const plans = a.plans.map((p) => ({ ...p, ...config(p.name) }))
      if (!body) {
        save()
        return {
          addresses: resources.pool,
          orgs,
          sites,
          plans,
          status: !db.deployed
            ? 'untracked'
            : db.deployed.sequence === resources.sequence
              ? 'ready'
              : 'pending',
          revision: String(resources.sequence),
        }
      }
      if (item.revision !== String(resources.sequence)) throw Error(L.staleRevision)
      const ip = resources.pool.find((x) => x.address === item.address)
      const d = db.domains.find((x) => x.site === item.site)
      const used = db.domains.some((x) => x.address === item.address)
      if (op === 'plan') {
        if (
          item.files &&
          orgs
            .filter((o) => o.plan === item.plan)
            .some(
              (o) =>
                a.sites
                  .filter((x) => x.org === o.name)
                  .reduce((sum, x) => sum + (db.projects.find((p) => p.name === x.site)?.files || 0), 0) >
                item.files,
            )
        )
          throw Error(L.overQuota)
        resources.limits['$' + item.plan] = { files: item.files, limits: item.limits }
      } else if (op === 'site') resources.overrides['$' + item.site] = item.limits
      else if (op === 'inherit') delete resources.overrides['$' + item.site]
      else if (op === 'add') {
        const [addr, mask = '32', ...extra] = item.address.split('/')
        const parts = addr.split('.')
        const length = 2 ** (32 - Number(mask))
        if (
          extra.length ||
          parts.length !== 4 ||
          !/^([2][4-9]|3[012])$/.test(mask) ||
          parts.some((n) => !/^(0|[1-9]\d{0,2})$/.test(n) || Number(n) > 255) ||
          ['0', '127'].includes(parts[0]) ||
          Number(parts[0]) >= 224 ||
          addr.startsWith('169.254.') ||
          Number(parts[3]) % length
        )
          throw Error(L.ipInvalid)
        const skip = length > 2 ? 1 : 0
        if (resources.pool.length + length - 2 * skip > 4096) throw Error(L.ipInvalid)
        for (let i = skip; i < length - skip; i++) {
          const address = [...parts.slice(0, 3), Number(parts[3]) + i].join('.')
          const owners = new Set(sites.filter((d) => d.address === address).map((d) => d.org))
          if (resources.pool.some((x) => x.address === address) || (!item.shared && owners.size > 1))
            throw Error(L.ipUnavailable)
          resources.pool.push({
            address,
            shared: Number(item.shared),
            bind: Number(item.bind),
            org: item.shared ? null : [...owners][0] || null,
          })
        }
      } else if (op === 'reserve' && ip && !ip.org && !ip.shared && org?.active) ip.org = org.name
      else if (op === 'release' && ip?.org && !used) ip.org = null
      else if (op === 'remove' && ip && !ip.org && !used)
        resources.pool = resources.pool.filter((p) => p !== ip)
      else if (
        op === 'bind' &&
        d &&
        ip &&
        (ip.shared || ip.org === sites.find((s) => s.site === d.site)?.org)
      )
        d.address = item.address
      else if (op !== 'rekey') throw Error(L.ipUnavailable)
      resources.sequence++
      save()
      return { ok: true }
    }

    if (area === 'hosting') {
      if (op === 'configure') {
        const d = db.domains.find((d) => d.site === item.site)
        if (!d || item.revision !== String(resources.sequence)) throw Error(L.staleRevision)
        d.vhost = item.vhost
        resources.status = 'pending'
      } else if (op === 'add') {
        const { domain, site, port, address } = item.entry
        if (db.domains.some((d) => d.domain === domain || d.port === port || d.site === site))
          throw Error(L.badDomain)
        const ip = resources.pool.find((a) => a.address === address)
        if (ip && !ip.shared && ip.org !== a.sites.find((a) => a.site === site)?.org)
          throw Error(L.ipUnavailable)
        db.domains.push({ domain, site, port, address })
      } else if (op === 'remove') db.domains = db.domains.filter((d) => d.site !== item.site)
      else if (op === 'check')
        return { matches: true, records: [db.domains.find((d) => d.site === item.site).address] }
    } else if (op === 'plan') {
      if (a.plans.some((p) => p.name === item.name)) reject()
      a.plans.push(item)
    } else if (op === 'replan') {
      const plan = a.plans.find((p) => p.name === item.plan)
      if (!org?.active || org.plan !== item.previous || !plan || plan.name === org.plan) reject()
      const limit = config(item.plan).files
      if (org.count > plan.slots || org.bytes > plan.mib * 1048576 || (limit && org.files > limit))
        throw Error(L.overQuota)
      org.plan = item.plan
      if (plan.cents && !a.invoices.some((i) => i.org === org.name && i.period === period))
        a.invoices.unshift({
          org: org.name,
          plan: plan.name,
          period,
          cents: plan.cents,
          id: a.invoices.length + 1,
          paid: null,
        })
    } else if (op === 'subscribe') {
      if (org) reject()
      const { cents } = a.plans.find((p) => p.name === item.plan)
      a.orgs.push({ name: item.org, plan: item.plan, started: period, active: 1 })
      if (cents) a.invoices.unshift({ ...item, period, id: a.invoices.length + 1, paid: null, cents })
    } else if (op === 'attach') {
      const p = a.plans.find((p) => p.name === org.plan)
      if (
        org.count >= p.slots ||
        org.bytes + db.projects.find((p) => p.name === item.site).bytes > p.mib * 1048576
      )
        throw Error(L.overQuota)
      a.sites.push(item)
    } else if (op === 'invite') {
      if (a.members.some((m) => m.username === item.username)) reject()
      a.members.push(item)
      result = { url: 'demo / ' + item.username }
    } else if (op === 'remove') a.members = a.members.filter((m) => m.username !== item.username)
    else if (op === 'detach') {
      if (db.sqlLinks?.some((l) => l.site === item.site)) throw Error(L.sqlLinked)
      if (db.cms?.some((r) => r.site === item.site)) throw Error(L.cmsAssigned)
      a.sites = a.sites.filter((s) => s.site !== item.site)
    } else if (op === 'cancel') {
      if (db.sqlLinks?.some((l) => a.sites.some((s) => s.org === item.org && s.site === l.site)))
        throw Error(L.sqlLinked)
      if (db.cms?.some((r) => r.org === item.org)) throw Error(L.cmsAssigned)
      org.active = 0
      a.sites = a.sites.filter((s) => s.org !== item.org)
    } else if (op === 'paid') a.invoices.find((i) => i.id === item.id).paid = 1
    const assigned = (site) => a.sites.some((s) => s.site === site)
    db.domains = db.domains.filter((d) => assigned(d.site))
    for (const ip of resources.pool) if (!a.orgs.some((o) => o.active && o.name === ip.org)) ip.org = null
    for (const k of Object.keys(resources.overrides))
      if (!db.domains.some((d) => '$' + d.site === k)) delete resources.overrides[k]
    if (op) resources.sequence++
    a.members = a.members.filter((m) => assigned(m.site))
    for (const o of a.orgs) {
      const assigned = a.sites.filter((s) => s.org === o.name)
      o.count = assigned.length
      o.files = assigned.reduce((sum, s) => sum + (db.projects.find((p) => p.name === s.site)?.files || 0), 0)
      o.fileLimit = config(o.plan).files
      o.bytes = assigned.reduce((t, s) => t + db.projects.find((p) => p.name === s.site).bytes, 0)
    }
    save()
    return op
      ? result
      : area === 'accounts'
        ? a
        : {
            domains: db.domains,
            revisions: Object.fromEntries(db.domains.map((d) => [d.site, String(resources.sequence)])),
            defaults: {
              root: '/',
              php: '8.4',
              memoryMb: 128,
              uploadMb: 1,
              executionSeconds: 30,
              opcache: true,
              opcacheMb: 64,
              issuer: 'public',
              htmlFirst: false,
              frontController: true,
            },
            tls: Object.fromEntries(db.domains.map((d) => [d.site, d.tls])),
          }
  }
  if (area === 'files') {
    if (scope && scope !== name) throw Error(L.projectDenied)
    const site = db.projects.find((p) => p.name === name)
    if (!site) throw Error(L.missingProject)
    const docs = Object.assign(
      Object.create(null),
      site.docs || {
        'index.html': `<!doctype html>\n<html>\n  <head>\n    <title>${name}</title>\n    <link rel="stylesheet" href="assets/main.css">\n  </head>\n  <body>\n    <h1>${L.sampleHeading}</h1>\n    <p>${L.sampleText}</p>\n  </body>\n</html>`,
        'assets/main.css': 'body {\n  color: #12282a;\n  background: #e9f8ef;\n  font-family: system-ui;\n}',
        'assets/app.js': "console.log('Serverus')",
      },
    )
    const { path: target, to, action: op } = body
    const list = () => Object.entries(docs).map(([path, value]) => ({ path, bytes: new Blob([value]).size }))
    if (op === 'list') return { revision: site.revision, files: list() }
    if (op === 'read') return { revision: site.revision, content: docs[target] }
    if (op === 'download') return { data: btoa(unescape(encodeURIComponent(docs[target]))) }
    if (site.revision !== body.revision) throw Error(L.staleRevision)
    const valid = (s) =>
      s && s.split('/').every((part) => part && !part.startsWith('.') && !/[\\:?#]/.test(part))
    if ((op !== 'upload' && !valid(target)) || (to !== undefined && !valid(to))) throw Error(L.badPath)
    if ((body.create && Object.hasOwn(docs, target)) || (to && Object.hasOwn(docs, to)))
      throw Error(L.fileExists)
    if (!['write', 'copy'].includes(op) && target === 'index.html') throw Error(L.indexRequired)
    site.previous = { ...site, previous: undefined }
    if (op === 'upload') {
      for (const path of Object.keys(body.files)) {
        if (!valid(path)) throw Error(L.badPath)
        if (Object.hasOwn(docs, path)) throw Error(L.fileExists)
        docs[path] = L.demoNote
      }
    } else if (op === 'copy') docs[to] = docs[target]
    else if (op === 'folder') {
      if (to && (to.startsWith(target + '/') || Object.keys(docs).some((p) => p.startsWith(to + '/'))))
        throw Error(L.fileExists)
      for (const path of Object.keys(docs).filter((p) => p.startsWith(target + '/'))) {
        if (to) docs[to + path.slice(target.length)] = docs[path]
        delete docs[path]
      }
    } else if (op === 'write') {
      if (new Blob([body.content]).size > 524288) throw Error(L.textLimit)
      docs[target] = body.content
    } else {
      if (op === 'rename') docs[to] = docs[target]
      delete docs[target]
    }
    site.docs = docs
    site.revision = 1 + Math.max(...db.projects.map((p) => p.revision))
    site.rollback = true
    site.files = list().length
    site.bytes = list().reduce((n, f) => n + f.bytes, 0)
    db.events.unshift({ name, time: Math.floor(Date.now() / 1000), action: 'update' })
    db.events = db.events.slice(0, 50)
    save()
    return { ok: true }
  }
  if (area === 'database-links') {
    if (scope) throw Error(L.ownerOnly)
    db.sqlLinks ??= []
    if (body?.action === 'unlink') {
      db.sqlLinks = db.sqlLinks.filter(
        (l) => l.id !== body.id || l.database !== body.database || l.site !== body.site,
      )
      save()
    }
    const sites = (db.accounts || simulate('accounts')).sites.map((s) => s.site)
    return { links: db.sqlLinks, sites, pending: [] }
  }
  if (area === 'databases' && name) {
    if (scope) throw Error(L.ownerOnly)
    const host = db.containers.find((c) => c.id === name)
    if (!host?.running) throw Error(L.sqlError)
    const engine = host.image.split(':')[0]
    const bases = (host.catalog ??= [{ name: 'app', uid: '', users: [], bytes: 0 }])
    if (!body)
      return {
        engine,
        databases: bases,
        sessions: [{ id: 17, user: 'serverus', database: 'app', state: 'idle', seconds: 12 }],
      }
    const { action: op, database, level, user, login } = body
    const base = bases.find((b) => b.name === database)
    const links = (db.sqlLinks ??= [])
    const linked = links.some((l) => l.id === name && l.database === database)
    const row = base?.users.find((u) => u.login === login)
    const fresh = () => Math.random().toString(36).slice(2, 10)
    let reply = { ok: true }
    if (op === 'create') {
      if (base) throw Error(L.sqlExists)
      if (
        !/^[a-z][a-z0-9]{0,23}$/.test(database) ||
        ['sys', 'postgres', 'mysql', 'template0', 'template1'].includes(database)
      )
        throw Error(L.sqlName)
      bases.push({ name: database, uid: fresh(), users: [], bytes: 0 })
    } else if (!base) throw Error(L.sqlName)
    else if (op === 'schema') return { columns: base.columns || [], truncated: false }
    else if (op === 'table') {
      const existing = (base.columns ??= [])
      if (
        existing.some((c) => c.table === body.table) ||
        new Set(['id', ...body.columns.map((c) => c.name)]).size !== body.columns.length + 1
      )
        throw Error(L.sqlName)
      for (const field of [{ name: 'id', kind: 'bigint' }, ...body.columns])
        existing.push({
          table: body.table,
          name: field.name,
          kind: field.kind,
          nullable: field.nullable ? 'YES' : 'NO',
        })
    } else if (op === 'link') {
      if (linked) throw Error(L.sqlLinked)
      links.push({ id: name, engine, database, site: body.site })
    } else if (op === 'drop') {
      if (linked || base.users.length || !base.uid || body.uid !== base.uid) throw Error(L.sqlLinked)
      host.catalog = bases.filter((b) => b !== base)
    } else if (op === 'add') {
      const login = 'sv_' + user + '_' + fresh()
      base.users.push({ login, level })
      reply = { database, login, password: 'demo' }
    } else if (!row) throw Error(L.sqlName)
    else if (op === 'access') row.level = level
    else if (op === 'rotate') reply = { database, login, password: 'demo-' + fresh() }
    else if (op === 'revoke') base.users = base.users.filter((u) => u !== row)
    save()
    return reply
  }
  if (area === 'databases') {
    if (scope) throw Error(L.ownerOnly)
    if (db.containers.some((c) => c.name === body.name)) throw Error(L.duplicateContainer)
    const address = '127.0.0.1:' + (8500 + db.containers.length)
    db.containers.push({
      id: 'demo-' + body.name,
      name: body.name,
      image: body.engine + ':demo',
      ports: address,
      running: true,
    })
    save()
    return {
      ...body,
      username: 'demo',
      password: 'demo',
      database: 'app',
      address,
      volume: 'demo-' + body.name,
    }
  }
  if (area === 'nodes') {
    if (scope) throw Error(L.ownerOnly)
    db.peers ??= [
      {
        name: 'node-01',
        port: 18787,
        sites: [{ name: 'studio', running: true, bytes: 2400000, revision: 8, rollback: true }],
      },
    ]
    if (!body) return { peers: db.peers, active: db.active, agent: db.agent }
    if (body.action === 'enroll' || body.action === 'retire') {
      db.agent = body.action === 'enroll'
      save()
      return { token: 'demo-agent' }
    }
    if (body.action === 'grant' || body.action === 'revoke') {
      db.active = body.action === 'grant'
      save()
      return { token: 'demo' }
    }
    if (body.action === 'disconnect') {
      if (db.replicas) db.replicas.copies = db.replicas.copies.filter((c) => c.peer !== body.name)
      db.peers = db.peers.filter((p) => p.name !== body.name)
      save()
      return { ok: true }
    }
    if (body.action === 'connect') {
      if (db.peers.some((p) => p.name === body.name)) throw Error(L.badLink)
      db.peers.push({ name: body.name, port: body.port, ssh: body.ssh, sites: [] })
    }
    const peer = db.peers.find((p) => p.name === body.name)
    if (!peer) throw Error(L.nodeOffline)
    if (body.action === 'publish') {
      if (peer.sites.some((s) => s.name === body.site)) throw Error(L.duplicateProject)
      const local = db.projects.find((p) => p.name === body.site)
      peer.sites.push({ name: body.site, running: true, bytes: local.bytes, revision: 1, rollback: false })
    } else if (body.action === 'control') {
      const site = peer.sites.find((s) => s.name === body.site)
      if (body.command === 'rollback') site.revision = site.revision === 8 ? 7 : 8
      else site.running = body.command === 'start'
    }
    save()
    return { sites: peer.sites, version: '0.22.0', os: 'Linux' }
  }

  if (area === 'runtime' && name === 'install') {
    if (scope || !db.modules.environments) throw Error(window.demoStrings.envDisabled)
    db.runtimeInstalled ??= []
    db.runtimeInstalled.push(body.engine + '-' + body.tool)
    save()
    return { ok: true }
  }
  if (area === 'environments') {
    if (scope || !db.modules.environments) throw Error(window.demoStrings.envDisabled)
    const tools = ['php83', 'php84', 'php85', 'nginx', 'apache', 'node']
    const installed = (engine, tool) => db.runtimeInstalled?.includes(engine + '-' + tool) || false
    const native = [...tools, 'docker'].map((tool) => ({
      tool,
      ready: tool === 'php84' || installed('native', tool),
      download: true,
      source: 'https://demo.invalid/' + tool,
      bytes: 33554432,
    }))
    if (action === 'logs') return { text: '[Serverus] ' + name + ' · ' + window.demoStrings.demo }
    if (!body)
      return {
        servers: db.dev,
        extensions: [
          'curl',
          'mbstring',
          'mysqli',
          'pdo_mysql',
          'pdo_pgsql',
          'pdo_sqlite',
          'sqlite3',
          'gd',
          'intl',
          'zip',
        ],
        node: installed('native', 'node'),
        phpVersions: native.slice(0, 3),
        catalog: {
          native,
          images: [...tools, 'mysql', 'mariadb', 'postgres', 'redis', 'memcached'].map((tool) => ({
            tool,
            image: tool,
            ready: installed('docker', tool),
          })),
          presets: [
            ...packages.filter((p) => p.enabled),
            {
              id: 'shop',
              title: 'Nginx · PHP 8.4 · Redis',
              runtime: 'nginx-php',
              config: { php: '8.4' },
              services: ['redis'],
            },
          ],
        },
        tools: ['php', 'nginx', 'apache'].map((tool, i) => ({
          tool,
          version: ['8.4.29', '1.31.11', '2.4.72'][i],
          ready: db.dev.some((s) => s.runtime.includes(tool)),
          download: true,
        })),
      }
    if (!action) {
      if (db.dev.some((s) => s.name === body.name)) throw Error(window.demoStrings.duplicateEnv)
      db.dev.push({ ...body, revision: 1, running: false })
    } else {
      const server = db.dev.find((s) => s.name === name)
      if (!server) throw Error(window.demoStrings.missingProject)
      if (action === 'archive') db.dev = db.dev.filter((s) => s !== server)
      else if (action === 'config' || action === 'restore') {
        const current = server.config || {}
        server.config = action === 'restore' ? server.previous : body.config
        server.previous = current
        server.backup = true
        server.revision = (server.revision || 1) + 1
      } else server.running = action === 'start' || action === 'restart'
    }
    save()
    return { ok: true }
  }
  if (area === 'modules') {
    db.profile.revision++
    db.modules[name] = body.enabled
    if (name === 'sharing' && !body.enabled && db.ftps) db.ftps.server = null
    if (name === 'environments' && !body.enabled) db.dev.forEach((s) => (s.running = false))
    save()
    return { ok: true }
  }
  if (area === 'overview') {
    save()
    if (scope && db.modules.sharing && db.projects.some((p) => p.name === scope)) {
      db.buyer = db.buyerAllowed !== false
      const app = db.cms?.find((r) => r.site === scope)
      if (app) {
        const plan = db.accounts?.plans.find(
          (p) => p.name === db.accounts.orgs.find((o) => o.name === app.org)?.plan,
        )
        if (plan)
          db.quota = {
            plan: plan.name,
            mib: plan.mib,
            slots: plan.slots,
            app: { name: app.name, kind: app.kind, state: app.state },
          }
      }
      const linked = db.sqlLinks?.filter((l) => l.site === scope) || []
      if (linked.length) {
        const plan = db.accounts.plans.find(
          (p) =>
            p.name ===
            db.accounts.orgs.find((o) => o.name === db.accounts.sites.find((s) => s.site === scope)?.org)
              ?.plan,
        )
        if (plan)
          db.quota = { ...db.quota, plan: plan.name, mib: plan.mib, slots: plan.slots, databases: linked }
      }
      const mail = db.mailGroups?.links
        .filter((l) =>
          (
            db.accounts?.members || [
              { username: 'anna', site: 'studio' },
              { username: 'alex', site: 'green-shop' },
            ]
          ).some((m) => m.site === scope && m.username === l.username),
        )
        .map((l) => ({ host: 'mail.studio.example.org', email: l.email }))
      if (mail?.length) db.quota = { plan: 'business', mib: 160, slots: 12, ...db.quota, mail }
      db.scope = scope
      db.modules = null
      db.profile = null
      db.projects = db.projects.filter((p) => p.name === scope)
      db.events = db.events.filter((p) => p.name === scope)
    }
    return db
  }
  if (area === 'containers') {
    if (action) {
      const row = db.containers.find((p) => p.id === name)
      if (!row) throw Error(window.demoStrings.missingContainer)
      if (action === 'delete' && db.sqlLinks?.some((l) => l.id === name)) throw Error(L.sqlLinked)
      if (action === 'delete') db.containers = db.containers.filter((p) => p !== row)
      else row.running = action === 'start'
    } else if (body) {
      if (db.containers.some((p) => p.name === body.name)) throw Error(window.demoStrings.duplicateContainer)
      db.containers.push({
        ...body,
        id: body.name,
        running: true,
        ports: '127.0.0.1:' + (8002 + db.containers.length) + ' → 80/tcp',
      })
    }
    save()
    return db.containers
  }
  if (area !== 'projects') throw Error(window.demoStrings.badMethod)
  if (action === 'delete' && db.sqlLinks?.some((l) => l.site === name)) throw Error(L.sqlLinked)
  const prev = db.projects.find((p) => p.name === name)
  if (action && !prev) throw Error(window.demoStrings.missingProject)
  const time = Math.floor(Date.now() / 1000)
  if (!action) {
    if (prev && !body.replace) throw Error(window.demoStrings.duplicateProject)
    const entry = {
      name,
      created: time,
      files: body.count,
      bytes: body.bytes,
      running: prev?.running ?? true,
      revision: 1 + Math.max(0, ...db.projects.map((p) => p.revision)),
      rollback: !!prev,
    }
    if (prev) entry.previous = { ...prev, previous: undefined }
    db.projects = [entry, ...db.projects.filter((p) => p.name !== name)]
  } else if (action === 'delete') db.projects = db.projects.filter((p) => p !== prev)
  else if (action === 'rollback') {
    const other = prev.previous || { ...prev, revision: 1, files: 8, bytes: 241000, created: time - 259200 }
    const current = { ...prev, previous: undefined }
    delete prev.docs
    Object.assign(prev, other, { previous: current, running: current.running, rollback: true })
  } else prev.running = action === 'start'
  db.events.unshift({ name, time, action: action || (prev ? 'update' : 'create') })
  db.events = db.events.slice(0, 50)
  save()
  return { ok: true }
}
