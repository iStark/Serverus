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
    version: '0.3.0',
    scope: null,
    containers: [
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
  db.version = '0.3.0'
  db.modules.environments ??= true
  db.dev ??= [{ name: 'studio-dev', runtime: 'nginx-php', running: true }]

  const L = window.demoStrings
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
    if (site.revision !== body.revision) throw Error(L.staleRevision)
    const valid = (s) =>
      s && s.split('/').every((part) => part && !part.startsWith('.') && !/[\\:?#]/.test(part))
    if (!valid(target) || (to !== undefined && !valid(to))) throw Error(L.badPath)
    if ((body.create && Object.hasOwn(docs, target)) || (to && Object.hasOwn(docs, to)))
      throw Error(L.fileExists)
    if (op !== 'write' && target === 'index.html') throw Error(L.indexRequired)
    site.previous = { ...site, previous: undefined }
    if (op === 'write') {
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
    if (!body) return { peers: db.peers, active: db.active }
    if (body.action === 'grant' || body.action === 'revoke') {
      db.active = body.action === 'grant'
      save()
      return { token: 'demo' }
    }
    if (body.action === 'disconnect') {
      db.peers = db.peers.filter((p) => p.name !== body.name)
      save()
      return { ok: true }
    }
    if (body.action === 'connect') {
      if (db.peers.some((p) => p.name === body.name)) throw Error(L.badLink)
      db.peers.push({ name: body.name, port: body.port, sites: [] })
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
    return { sites: peer.sites, version: '0.3.0', os: 'Linux' }
  }

  if (area === 'environments') {
    if (scope || !db.modules.environments) throw Error(window.demoStrings.envDisabled)
    if (!body)
      return {
        servers: db.dev,
        tools: ['php', 'nginx', 'apache'].map((tool, i) => ({
          tool,
          version: ['8.4.29', '1.31.11', '2.4.72'][i],
          ready: db.dev.some((s) => s.runtime.includes(tool)),
          download: true,
        })),
      }
    if (!action) {
      if (db.dev.some((s) => s.name === body.name)) throw Error(window.demoStrings.duplicateEnv)
      db.dev.push({ ...body, running: false })
    } else {
      const server = db.dev.find((s) => s.name === name)
      if (!server) throw Error(window.demoStrings.missingProject)
      if (action === 'archive') db.dev = db.dev.filter((s) => s !== server)
      else server.running = action === 'start'
    }
    save()
    return { ok: true }
  }
  if (area === 'modules') {
    db.modules[name] = body.enabled
    if (name === 'environments' && !body.enabled) db.dev.forEach((s) => (s.running = false))
    save()
    return { ok: true }
  }
  if (area === 'overview') {
    save()
    if (scope && db.modules.sharing && db.projects.some((p) => p.name === scope)) {
      db.scope = scope
      db.modules = null
      db.projects = db.projects.filter((p) => p.name === scope)
      db.events = db.events.filter((p) => p.name === scope)
    }
    return db
  }
  if (area === 'containers') {
    if (action) {
      const row = db.containers.find((p) => p.id === name)
      if (!row) throw Error(window.demoStrings.missingContainer)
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
