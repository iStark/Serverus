// Files are encoded only for the authenticated local API. The demo keeps sample data.
window.serverusTransfer = {
  async encode(file, L, demo) {
    if (!file || file.size > 16 * 1024 * 1024) throw Error(L.maxUpload)
    if (demo) return ''
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(Error(L.failed))
      reader.onload = () => resolve(reader.result.split(',')[1])
      reader.readAsDataURL(file)
    })
  },
  save(name, data) {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type: 'application/octet-stream' }),
    )
    link.download = name.split('/').pop()
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  },
}

window.serverusWorkspace = ({
  L,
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
  status,
  onWindows,
  validName,
}) => {
  const transfer = window.serverusTransfer
  const send = (area, action, params = {}) => request(area, { action, ...params })
  const controls = (label) =>
    `<div class="buttons"><button class="btn primary">${label}</button>${btn('close', L.cancel)}</div>`
  const command = onWindows ? '.\\serverus.exe ' : './serverus '
  let account,
    store,
    hardware,
    bucket = '',
    prefix = '',
    items = [],
    message = ''
  async function load(page) {
    if (page === 'security') account = await request('security')
    if (page === 'gpu') hardware = await request('gpu')
    if (page !== 'cloud') return
    store = await request('cloud')
    if (!store.buckets.some((b) => b.name === bucket)) {
      bucket = store.buckets[0]?.name || ''
      prefix = ''
    }
    message = store.error || ''
    items = []
    if (bucket)
      try {
        items = (await send('cloud', 'list', { bucket, prefix })).items
      } catch (error) {
        message = error.message
      }
  }
  function credentials(setup) {
    return `<label>${L.username}<input name="login" maxlength="48" autocomplete="username" autocapitalize="none" required>${setup ? `<small>${L.slugHelp}</small>` : ''}</label>
    <label>${L.password}<input type="password" name="password" required minlength="12" maxlength="256" autocomplete="${setup ? 'new' : 'current'}-password">${setup ? `<small>${L.passwordHelp}</small>` : ''}</label>
    <label>${L.otp}<input type="text" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" autocomplete="one-time-code" required></label>`
  }
  function signin() {
    return `<form id="ws-signin">${credentials(false)}<button class="btn primary">${L.signIn}</button></form>`
  }
  function security() {
    return `<section class="box article"><div class="box-title"><h2>${L.twoFactor}</h2>${icon('shield-check')}</div>
    <p>${L.authHelp}</p>
    ${account.login ? `<div class="ws-row"><b>${esc(account.login)}</b><span class="pill on">${L.active}</span>${demo ? '' : btn('logout', L.logout, 'log-out')}</div>` : btn('ws-begin', L.configure, 'key-round', 'primary')}
    </section>
    ${
      overview().scope
        ? ''
        : `<section class="box article"><h2>Serverus Desktop</h2><p>${L.desktopCommand}</p>${code('desktop-command', command + 'desktop')}
    ${account.login && !demo ? `<p>${L.resetLogin}</p>${code('reset-login', command + 'reset-login ' + account.login)}` : ''}</section>`
    }`
  }
  async function begin() {
    if (demo) return
    const { secret } = await send('security', 'begin')
    show(
      L.twoFactor,
      `<p>${L.otpHelp}</p>${code('ws-secret', secret)}<form id="ws-enroll">${credentials(true)}${controls(L.save)}</form>`,
    )
  }
  const objectName = (name) => [prefix, name].filter(Boolean).join('/')
  function cloud() {
    const { drive, endpoint, buckets } = store
    const host = `<section class="box ws-host"><div class="ws-row"><span class="ws-mark">${icon('cloud')}</span>
    <div><h2>${L.localStore}</h2><small>${esc(endpoint || L.storeSetup)}</small></div>
    ${status(!!endpoint)}
    ${!endpoint ? btn('ws-start', L.start, 'play', 'primary') : drive ? '' : btn('ws-stop', L.stop, 'square')}</div>
    ${drive ? `<div class="ws-row"><span class="ws-mark">${icon('hard-drive')}</span><div><b>${esc(drive.bucket)}</b><small>${esc(drive.mount)}</small></div>${btn('ws-unmount', L.unmountDrive, 'x')}</div>` : ''}
    <p>${L.driveHelp}</p><p class="error" role="alert">${esc(message)}</p></section>`
    if (!endpoint) return host
    const up = prefix.split('/').slice(0, -1).join('/')
    const tools =
      btn('ws-upload', L.uploadFiles, 'upload', 'primary') +
      (!drive ? btn('ws-mount', L.mountDrive, 'hard-drive') : '') +
      (!items.length && !prefix && !message && drive?.bucket !== bucket
        ? small('ws-remove', L.delete, 'trash-2')
        : '')
    return (
      host +
      `<div class="ws-grid"><section class="box ws-buckets"><div class="box-title"><h2>${L.buckets}</h2>${small('ws-bucket', L.newBucket, 'plus')}</div>
    ${buckets.map((b) => btn('ws-select', esc(b.name), b.name === drive?.bucket ? 'hard-drive' : 'database', b.name === bucket ? 'chosen' : '', b.name)).join('') || btn('ws-bucket', L.newBucket, 'plus', 'primary')}</section>
    <section class="box ws-items">${
      bucket
        ? `<div class="ws-row"><h2>${esc(bucket)} / ${esc(prefix)}</h2><div class="buttons">${tools}</div></div>
    ${prefix ? btn('ws-folder', '..', 'arrow-left', '', up) : ''}
    ${items.map((i) => `<div class="ws-row">${i.folder ? btn('ws-folder', esc(i.name), 'folder-open', '', objectName(i.name)) : `${icon('file-code')}<b>${esc(i.name)}</b><span>${size(i.bytes)}</span><div class="tools">${small('ws-download', L.downloadFile, 'download', i.name)}${small('ws-delete', L.delete, 'trash-2', i.name)}</div>`}</div>`).join('') || `<p>${message ? '' : L.noItems}</p>`}`
        : `<p>${L.noItems}</p>`
    }</section></div>`
    )
  }
  function gpu() {
    const { devices, available, organizations, engine, workload } = hardware
    const owner = !overview().scope
    return `<section class="box ws-host"><div class="ws-row"><span class="ws-mark">${icon('cpu')}</span><div><h2>${L.gpuTitle}</h2>
    <small>${esc(workload || 'NVIDIA')} · Docker ${engine ? L.onlineNode : L.offlineNode}</small></div>${btn('refresh', L.refresh, 'refresh-cw')}</div>
    <p>${!available ? L.gpuError : engine && workload ? L.gpuHelp : L.gpuSetup}</p></section>
    <div class="ws-cards">${
      devices
        .map((d) => {
          let actions = ''
          const action = (a, label, i, c = '') => btn('ws-' + a, label, i, c, d.uuid)
          if (!d.org && owner && d.name)
            actions = organizations.length
              ? action('assign', L.assignGpu, 'users', 'primary')
              : btn('go', L.orgCreate, 'plus', '', 'accounts')
          if (d.org) {
            if (d.job)
              actions = ['exited', 'dead', 'created'].includes(d.job)
                ? action('clear', L.delete, 'trash-2')
                : action('halt', L.stop, 'square')
            else {
              if (engine && workload && d.name) actions += action('run', L.start, 'play', 'primary')
              if (owner) actions += action('release', L.releaseGpu, 'x')
            }
          }
          return `<section class="box ws-gpu"><div class="ws-row"><h2>${esc(d.name || L.offlineNode)}</h2><span class="pill ${d.org ? 'on' : ''}">${esc(d.org || L.unassigned)}</span></div>
      <small>${esc(d.uuid)}</small><div class="ws-metrics"><div><span>VRAM</span><b>${d.used ?? '–'} / ${d.memory ?? '–'} MiB</b></div><div><span>GPU</span><b>${d.load ?? '–'}%</b></div><div><span>°C</span><b>${d.temperature ?? '–'}</b></div></div>
      ${d.memory ? `<progress max="${d.memory}" value="${d.used || 0}"></progress>` : ''}
      <div class="ws-row"><strong>${esc(d.job || '')}</strong><div class="buttons">${actions}</div></div></section>`
        })
        .join('') || `<p>${L.noItems}</p>`
    }</div>`
  }

  async function act(a, n) {
    const op = a.slice(3)
    switch (op) {
      case 'begin':
        return begin()
      case 'select':
        bucket = n
        prefix = ''
        return done()
      case 'folder':
        prefix = n
        return done()
      case 'bucket':
        return show(
          L.newBucket,
          `<form id="ws-create"><label>${L.newBucket}<input name="name" required minlength="3" maxlength="48" placeholder="studio-assets"></label><p>${L.slugHelp}</p>${controls(L.create)}</form>`,
        )
      case 'start': {
        const result = await send('cloud', 'start')
        await done()
        if (!demo)
          show(
            L.localStore,
            `<p>${L.storeKeys}</p>${code('ws-keys', [result.endpoint, 'AWS_ACCESS_KEY_ID=' + result.access, 'AWS_SECRET_ACCESS_KEY=' + result.secret].join('\n'))}${btn('close', L.close)}`,
          )
        return
      }
      case 'stop':
      case 'unmount':
        if (!window.confirm(op === 'stop' ? L.storeStop : L.driveClose)) return
        await send('cloud', op)
        return done()
      case 'mount':
      case 'remove':
        if (op === 'remove' && !window.confirm(L.delete + ' · ' + bucket + '?')) return
        await send('cloud', op, { bucket })
        return done()
      case 'upload':
        return show(
          L.uploadFiles,
          `<form id="ws-add"><label>${L.fileFolder}<input name="prefix" value="${esc(prefix)}" placeholder="assets"></label><label>${L.files}<input type="file" name="object" required></label><p>${demo ? L.demoFiles : '16 MiB'}</p>${controls(L.uploadFiles)}</form>`,
        )
      case 'download': {
        const result = await send('cloud', op, { bucket, path: objectName(n) })
        return transfer.save(n, result.data)
      }
      case 'delete':
        if (!window.confirm(L.delete + ' · ' + bucket + '/' + objectName(n) + '?')) return
        await send('cloud', op, { bucket, path: objectName(n) })
        return done()
      case 'assign':
        return show(
          L.assignGpu,
          `<form id="ws-assign" data-uuid="${esc(n)}"><label>${L.org}<select name="org" required>${hardware.organizations.map((o) => `<option>${esc(o)}</option>`).join('')}</select></label><p>${L.gpuHelp}</p>${controls(L.assignGpu)}</form>`,
        )
      case 'run':
      case 'halt':
      case 'clear':
      case 'release': {
        const verb = { run: L.start, halt: L.stop, clear: L.delete, release: L.releaseGpu }[op]
        if (!window.confirm(verb + ' · ' + n + '?')) return
        await send('gpu', op === 'halt' ? 'stop' : op, { uuid: n })
        return done()
      }
    }
  }
  async function submit(form) {
    const fields = Object.fromEntries(new FormData(form))
    switch (form.id) {
      case 'ws-signin':
      case 'ws-enroll': {
        if (demo) return
        const setup = form.id === 'ws-enroll'
        if (!validName(fields.login)) throw Error(L.invalidName)
        if ([...fields.password].length < 12 || new Blob([fields.password]).size > 256)
          throw Error(L.passwordHelp)
        try {
          const data = setup ? await send('security', 'confirm', fields) : await request('signin', fields)
          sessionStorage.setItem('serverus-access', data.token)
          location.reload()
        } catch (e) {
          if (setup && document.querySelector('#ws-enroll'))
            show(L.twoFactor, `<p>${esc(e.message)}</p>${btn('ws-begin', L.retry, 'refresh-cw')}`)
          else throw e
        }
        return
      }
      case 'ws-create':
        await send('cloud', 'bucket', { bucket: fields.name })
        bucket = fields.name
        prefix = ''
        return done()
      case 'ws-add': {
        const dir = fields.prefix.trim().replace(/\/+$/, '')
        const path = [dir, fields.object.name].filter(Boolean).join('/')
        const data = await transfer.encode(fields.object, L, demo)
        await send('cloud', 'upload', { bucket, path, data })
        prefix = dir
        return done()
      }
      case 'ws-assign':
        await send('gpu', 'assign', { uuid: form.dataset.uuid, org: fields.org })
        return done()
    }
  }
  return { act, submit, load, cloud, gpu, security, signin }
}
