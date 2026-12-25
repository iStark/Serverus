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
    version: '0.1.0',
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
  if (area === 'modules') {
    db.modules[name] = body.enabled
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
    Object.assign(prev, other, { previous: current, running: current.running, rollback: true })
  } else prev.running = action === 'start'
  db.events.unshift({ name, time, action: action || (prev ? 'update' : 'create') })
  db.events = db.events.slice(0, 50)
  save()
  return { ok: true }
}
