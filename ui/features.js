// Optional pages share the same authenticated transport and scope as the panel.
window.serverusFeatures = ({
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
  update,
  render,
  status,
  size,
  validName,
  canEdit,
  demo,
  notify,
  overview,
}) => {
  let active = '',
    managed = [],
    entries = [],
    file = '',
    revision = 0,
    content = '',
    crlf = false,
    readError = '',
    peers = [],
    linked = false,
    agent = false,
    selected = '',
    report = null
  const engines = { mysql: 'MySQL', mariadb: 'MariaDB', postgres: 'PostgreSQL', redis: 'Redis' }
  const inDev = () => active.startsWith('dev:')
  const fileApi = (action, data = {}) =>
    request(inDev() ? 'workspace/' + active.slice(4) : 'files/' + active, { action, ...data })
  const nodeApi = (action, data = {}) => request('nodes', { action, ...data })
  const controls = (label) =>
    `<div class="buttons"><button class="btn primary">${label}</button>${btn('close', L.cancel)}</div>`
  const dirty = () => !!$('#source-code') && $('#source-code').value !== content
  const discard = () => !dirty() || window.confirm(L.discardChanges)
  window.addEventListener('beforeunload', (e) => {
    if (dirty()) {
      e.preventDefault()
      e.returnValue = ''
    }
  })

  async function loadFile(path) {
    file = path
    content = ''
    readError = ''
    try {
      const data = await fileApi('read', { path })
      if (inDev()) revision = data.revision
      if (data.revision !== revision) throw Error(L.staleRevision)
      crlf = data.content.includes('\r\n')
      content = data.content.replace(/\r\n?/g, '\n')
    } catch (error) {
      readError = error.message
    }
  }
  async function load(current) {
    const projects = overview().projects
    if (current === 'files') {
      managed =
        !overview().scope && overview().modules?.environments
          ? (await request('environments')).servers
              .map((s) => ({ ...s, name: 'dev:' + s.name }))
              .sort((a, b) => a.name.localeCompare(b.name))
          : []
      const choices = projects.concat(managed)
      if (!choices.some((p) => p.name === active)) {
        active = choices[0]?.name || ''
        file = ''
      }
      if (!active) return
      const result = await fileApi('list')
      revision = result.revision
      entries = result.files
      if (entries.length)
        await loadFile(
          entries.some((f) => f.path === file)
            ? file
            : inDev()
              ? entries.find((f) => ['index.php', 'index.html', 'server.cjs'].includes(f.path))?.path ||
                entries[0].path
              : 'index.html',
        )
      else {
        file = ''
        content = ''
        readError = L.fileMissing
      }
    } else if (current === 'nodes') {
      const data = await request('nodes')
      peers = data.peers
      linked = data.active
      agent = data.agent
      if (!peers.some((p) => p.name === selected)) {
        selected = ''
        report = null
      }
    }
  }
  function fileTree() {
    const root = { files: [], folders: new Map() }
    for (const entry of entries) {
      const parts = entry.path.split('/')
      const name = parts.pop()
      let dir = root
      for (const folder of parts) {
        if (!dir.folders.has(folder)) dir.folders.set(folder, { files: [], folders: new Map() })
        dir = dir.folders.get(folder)
      }
      dir.files.push({ ...entry, name })
    }
    const tree = (node, base = '') =>
      node.files
        .map(
          (entry) =>
            `<button type="button" class="${entry.path === file ? 'chosen' : ''}" data-action="fx-read" data-name="${esc(entry.path)}">${icon('file-code')}<span>${esc(entry.name)}</span><small>${size(entry.bytes)}</small></button>`,
        )
        .join('') +
      [...node.folders]
        .map(([name, dir]) => {
          const path = base + name
          return `<details open><summary><span>${esc(name)}</span>${canEdit() && !inDev() ? small('fx-dir', L.rename, 'corner-down-left', path) + small('fx-dropdir', L.delete, 'trash-2', path) : ''}</summary><div>${tree(dir, path + '/')}</div></details>`
        })
        .join('')
    return tree(root)
  }
  function files() {
    if (!active)
      return `<div class="box empty">${icon('files')}<h3>${L.firstSite}</h3>${btn('create', L.createSite, 'plus', 'primary')}</div>`
    const site = overview()
      .projects.concat(managed)
      .find((p) => p.name === active)
    return `<section class="box file-box">
      <div class="file-bar"><label>${L.siteName}<select id="file-project">${overview()
        .projects.concat(managed)
        .map((p) => `<option ${p.name === active ? 'selected' : ''}>${esc(p.name)}</option>`)
        .join('')}</select></label>
        <span>${inDev() ? L.environments : L.version + ' #' + revision}</span>
        ${site.running && site.url && !demo ? `<a class="inline" href="${esc(site.url)}" target="_blank" rel="noopener noreferrer">${L.viewSite} ${icon('external-link')}</a>` : ''}
        ${canEdit() && !inDev() ? btn('fx-upload', L.uploadFiles, 'upload') + btn('fx-new', L.newFile, 'plus', 'primary') : ''}
      </div>
      <div class="file-work">
      <div class="file-paths">${fileTree()}</div>
      <div class="file-editor">
      <div class="file-head"><b>${esc(file)}</b><div class="tools">${inDev() ? '' : small('fx-download', L.downloadFile, 'download')}${canEdit() && !inDev() ? small('fx-copy', L.copy, 'copy') : ''}${!canEdit() || inDev() || file === 'index.html' ? '' : small('fx-rename', L.rename, 'corner-down-left') + small('fx-confirm', L.delete, 'trash-2')}</div></div>
      ${readError ? `<p class="note">${esc(readError)}</p>` : `<textarea id="source-code" ${canEdit() ? '' : 'readonly'} wrap="off" spellcheck="false" aria-label="${esc(file)}">\n${esc(content)}</textarea>`}
      <div class="file-footer"><small>${canEdit() ? L.fileHelp : L.viewer}</small>${!canEdit() || readError ? '' : btn('fx-save', L.save, 'upload', 'primary')}</div>
      </div></div></section>`
  }
  function databases(containers) {
    const rows = containers.filter((c) => Object.hasOwn(engines, c.image.split(':')[0]))
    return `<section class="db-grid">${Object.entries(engines)
      .map(
        ([k, title]) =>
          `<button class="db-card" data-action="fx-database" data-name="${k}">${icon('database')}<b>${title}</b>${icon('plus')}</button>`,
      )
      .join('')}</section>
      <section class="box"><div class="box-title"><h2>${L.databases}</h2></div>
      ${
        rows.length
          ? rows
              .map(
                (
                  c,
                ) => `<div class="docker-row"><div><b>${esc(c.name)}</b><small>${esc(c.image)} · ${esc(c.ports || L.noPorts)}</small></div>
      ${status(c.running)}<div class="tools">${c.running && /^(mysql|mariadb):/.test(c.image) ? btn('fx-pma', 'phpMyAdmin', null, '', c.id) : ''}${c.running ? small('docker-stop', L.stop, 'square', c.id) : small('docker-start', L.start, 'play', c.id) + small('fx-drop', L.delete, 'trash-2', c.id)}</div></div>`,
              )
              .join('')
          : `<p class="note">${L.dbHelp}</p>`
      }
      </section><p class="muted">${L.dbVolume}</p>`
  }
  function nodes() {
    const projects = overview().projects
    return `<section class="box article"><div class="box-title"><h2>${L.nodeLinks}</h2>${btn('fx-connect', L.connectNode, 'plus', 'primary')}</div>
      <p>${demo ? L.demoNote : L.tunnelHelp}</p>
      ${peers.map((p) => `<div class="peer-row"><div><b>${esc(p.name)}</b><small>${p.ssh ? 'SSH · ' + esc(p.ssh) : '127.0.0.1:' + esc(p.port)}${p.persistent ? ' · ' + L.agentLink : ''}</small></div><div class="tools">${btn('fx-inspect', L.inspectNode, 'refresh-cw', '', p.name)}${small('fx-disconnect', L.disconnect, 'x', p.name)}</div></div>`).join('')}
      </section>
      ${
        report
          ? `<section class="box article"><div class="box-title"><h2>${esc(selected)}</h2><small>${esc(report.os)} · v${esc(report.version)}</small></div>
      ${report.sites.map((s) => `<div class="peer-row"><div><b>${esc(s.name)}</b><small>${L.version} #${s.revision} · ${size(s.bytes)}</small></div>${status(s.running)}<div class="tools">${s.rollback ? small('fx-rollback', L.rollback, 'rotate-ccw', s.name) : ''}${s.running ? btn('fx-stop', L.stop, 'square', '', s.name) : btn('fx-start', L.start, 'play', '', s.name)}</div></div>`).join('')}
      ${projects.length ? `<form id="fx-publish"><label>${L.sendSite}<select name="site">${projects.map((p) => `<option>${esc(p.name)}</option>`).join('')}</select></label><p>${L.sendHelp}</p><button class="btn primary">${L.sendSite}</button></form>` : ''}</section>`
          : ''
      }
      <section class="box article"><h2>${L.nodeAccess}</h2><p>${L.grantHelp}</p>
      <div class="buttons">${btn('fx-grant', L.issueCode, 'key-round')}${linked ? btn('fx-revoke', L.revoke, 'lock-keyhole', 'danger') : ''}</div></section>
        <section class="box article"><h2>${L.agentLink}</h2><p>${L.agentInstall}</p>${code('install-agent', './serverus install-agent')}<p>${L.agentHint}</p>
        <div class="buttons">${btn('fx-enroll', L.issueCode, 'key-round')}${agent ? btn('fx-retire', L.revoke, 'lock-keyhole', 'danger') : ''}</div></section>`
  }

  async function submit(form) {
    const data = new FormData(form)
    const name = String(data.get('name') || '').trim()
    switch (form.id) {
      case 'fx-batch': {
        const dir = data.get('dir').trim().replace(/\/+$/, '')
        const batch = data.getAll('items')
        if (
          entries.length + batch.length > 1000 ||
          batch.reduce((total, f) => total + f.size, 0) > 16 * 1024 * 1024
        )
          throw Error(L.maxUpload)
        const files = Object.create(null)
        for (const item of batch) {
          const path = [dir, item.name].filter(Boolean).join('/')
          if (Object.hasOwn(files, path)) throw Error(L.fileExists)
          files[path] = await window.serverusTransfer.encode(item, L, demo)
        }
        await fileApi('upload', { files, revision })
        file = Object.keys(files)[0]
        return done(L.updated)
      }
      case 'fx-duplicate':
      case 'fx-move': {
        const folder = form.id === 'fx-move'
        const to = data.get('path').trim()
        if (!to) throw Error(L.badPath)
        const path = form.dataset.path
        await fileApi(folder ? 'folder' : 'copy', { path, to, revision })
        if (!folder) file = to
        else if (file.startsWith(path + '/')) file = to + file.slice(path.length)
        return done(L.updated)
      }
      case 'fx-file': {
        const path = data.get('path').trim()
        if (form.dataset.rename) await fileApi('rename', { path: file, to: path, revision })
        else await fileApi('write', { path, content: '', revision, create: true })
        file = path
        return done()
      }
      case 'fx-database': {
        if (!validName(name)) throw Error(L.invalidName)
        const db = await request('databases', { name, engine: form.dataset.engine })
        await done()
        const info = [db.name, db.address, db.username, db.password, db.database, db.volume]
        show(
          engines[db.engine],
          `<p>${L.dbSecret}</p>${code('db-info', info.map((v, i) => [L.containerName, L.address, L.username, L.password, L.dbName, L.volume][i] + ' = ' + v).join('\n'))}<p>${L.dbVolume}</p>${btn('close', L.close)}`,
        )
        return
      }
      case 'fx-connect': {
        if (!validName(name)) throw Error(L.invalidName)
        report = await nodeApi('connect', {
          name,
          port: Number(data.get('port')),
          ssh: data.get('ssh').trim() || undefined,
          token: data.get('token').trim(),
        })
        selected = name
        return done()
      }
      case 'fx-publish':
        if (!window.confirm(L.sendHelp + ' ' + data.get('site') + ' → ' + selected + '?')) return
        report = await nodeApi('publish', { name: selected, site: data.get('site') })
        render()
        return
    }
  }

  async function act(a, n) {
    if (
      [
        'fx-new',
        'fx-read',
        'fx-rename',
        'fx-confirm',
        'fx-dir',
        'fx-copy',
        'fx-upload',
        'fx-dropdir',
      ].includes(a) &&
      !discard()
    )
      return
    switch (a) {
      case 'fx-pma':
        return show(
          'phpMyAdmin',
          '<p>' + L.pmaHelp + '</p>' + btn('fx-pma-start', L.start, 'play', 'primary', n),
        )
      case 'fx-pma-start': {
        show('phpMyAdmin', '<p>' + L.wait + '</p><progress class="dev-progress"></progress>')
        const result = await request('databases/' + n + '/phpmyadmin', {})
        return show(
          'phpMyAdmin',
          '<p>' +
            L.pmaHelp +
            '</p>' +
            (demo
              ? L.demo
              : '<a class="btn primary" target="_blank" rel="noopener noreferrer" href="' +
                esc(result.url) +
                '">' +
                L.openTool +
                '</a>'),
        )
      }
      case 'fx-download': {
        const data = await fileApi('download', { path: file })
        return window.serverusTransfer.save(file, data.data)
      }
      case 'fx-upload':
        return show(
          L.uploadFiles,
          `<form id="fx-batch"><label>${L.fileFolder}<input name="dir" placeholder="assets"></label><label>${L.files}<input type="file" name="items" multiple required></label><p>${demo ? L.demoFiles : L.maxUpload}</p>${controls(L.uploadFiles)}</form>`,
        )
      case 'fx-copy':
      case 'fx-dir': {
        const folder = a === 'fx-dir',
          path = folder ? n : file,
          label = folder ? L.rename : L.copy
        return show(
          label,
          `<form id="${folder ? 'fx-move' : 'fx-duplicate'}" data-path="${esc(path)}"><label>${L.filePath}<input required name="path" maxlength="512" value="${esc(path)}"></label>${controls(label)}</form>`,
        )
      }
      case 'fx-dropdir':
        if (!window.confirm(L.deleteFolder + ' · ' + n + '?')) return
        await fileApi('folder', { path: n, revision })
        return done(L.deleted)
      case 'fx-read':
        await loadFile(n)
        return render()
      case 'fx-save': {
        if (!canEdit()) return
        const editor = $('#source-code')
        if (!editor) return
        editor.readOnly = true
        const surface = editor.closest('.file-editor')
        surface.inert = true
        try {
          await fileApi('write', {
            path: file,
            content: crlf ? editor.value.replaceAll('\n', '\r\n') : editor.value,
            revision,
          })
          await done(L.updated)
        } finally {
          editor.readOnly = false
          surface.inert = false
        }
        return
      }
      case 'fx-new':
      case 'fx-rename': {
        const rename = a === 'fx-rename'
        return show(
          rename ? L.rename : L.newFile,
          `<form id="fx-file" data-rename="${rename ? '1' : ''}"><label>${L.filePath}<input required maxlength="512" name="path" value="${rename ? esc(file) : ''}" placeholder="css/main.css"></label>${controls(rename ? L.rename : L.create)}</form>`,
        )
      }
      case 'fx-confirm':
        return show(
          L.delete,
          `<p>${esc(file)}</p><div class="buttons">${btn('fx-delete', L.delete, 'trash-2', 'danger')}${btn('close', L.cancel)}</div>`,
        )
      case 'fx-delete':
        await fileApi('delete', { path: file, revision })
        return done()
      case 'fx-cert': {
        const result = await request('certificates/' + n)
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([result.pem], { type: 'application/x-pem-file' }))
        link.download = n + '.localhost.pem'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
        return
      }
      case 'fx-drop':
        return show(
          L.deleteContainerQuestion,
          `<p>${L.dbVolume}</p><div class="buttons">${btn('docker-delete', L.delete, 'trash-2', 'danger', n)}${btn('close', L.cancel)}</div>`,
        )
      case 'fx-database':
        return show(
          engines[n],
          `<form id="fx-database" data-engine="${esc(n)}"><label>${L.containerName}<input required maxlength="48" autocomplete="off" name="name" placeholder="app-db"></label><p>${demo ? L.dockerSim : L.dbHelp}</p><p>${L.dbVolume}</p>${controls(L.create)}</form>`,
        )
      case 'fx-connect':
        return show(
          L.connectNode,
          `<form id="fx-connect">
        <label>${L.projectName}<input required name="name" maxlength="48" placeholder="node-01"></label>
        <label>${L.sshAlias}<input name="ssh" placeholder="node-eu" maxlength="200"></label><p>${L.sshHelp}</p>
<label>${L.localPort}<input type="number" min="1024" max="65535" name="port" value="18787"></label>
        <label>${L.pairCode}<input type="password" autocomplete="off" required name="token"></label>
        <p>${demo ? L.demoNote : L.tunnelHelp}</p>${controls(L.connectNode)}</form>`,
        )
      case 'fx-enroll': {
        if (!window.confirm(L.agentHint)) return
        const result = await nodeApi('enroll')
        agent = true
        render()
        return show(
          L.agentLink,
          `<p>${L.agentHint}</p>${code('pair-code', result.token)}${btn('close', L.close)}`,
        )
      }
      case 'fx-retire':
        await nodeApi('retire')
        return done()
      case 'fx-grant': {
        const result = await nodeApi('grant')
        linked = true
        render()
        return show(
          L.pairCode,
          `<p>${L.grantHelp}</p>${code('pair-code', result.token)}${btn('close', L.close)}`,
        )
      }
      case 'fx-revoke':
        await nodeApi('revoke')
        return done()
      case 'fx-inspect': {
        report = null
        selected = n
        render()
        report = await nodeApi('inspect', { name: n })
        return render()
      }
      case 'fx-disconnect': {
        const copies = (await request('replicas')).copies.filter((r) => r.peer === n)
        if (
          copies.length &&
          !window.confirm(
            L.disconnect +
              ' · ' +
              n +
              '?\n' +
              L.delete +
              ' · ' +
              L.zoneCopies +
              '\n' +
              copies.map((r) => r.name).join('\n'),
          )
        )
          return
        await nodeApi('disconnect', { name: n })
        return done()
      }
      case 'fx-start':
      case 'fx-stop':
      case 'fx-rollback':
        if (a === 'fx-rollback' && !window.confirm(L.rollback + ' · ' + selected + ' / ' + n + '?')) return
        report = await nodeApi('control', { name: selected, site: n, command: a.slice(3) })
        return render()
    }
  }
  async function choose(site) {
    if (!discard()) {
      $('#file-project').value = active
      return
    }
    active = site
    file = ''
    await update()
  }
  return {
    files,
    nodes,
    databases,
    act,
    load,
    choose,
    discard,
    submit,
    select: (name) => {
      active = name
      file = ''
    },
  }
}
