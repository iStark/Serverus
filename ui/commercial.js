// Store, invitation management and operator integrations.
window.serverusCommercial = ({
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
}) => {
  const pages = { apps: L.appsNav, onboarding: L.portalNav, mail: L.mailNav, publisher: L.licenseNav }
  let page = '',
    data = {},
    error = ''
  const controls = (title) =>
    `<div class="buttons"><button class="btn primary">${title}</button>${btn('close', L.cancel)}</div>`
  const send = (action, body = {}) => request(page, { action, ...body })
  const card = (title, body, controls = '') =>
    `<section class="box host-box ${page === 'mail' ? 'mx-panel' : ''}"><div class="box-title"><h2>${title}</h2>${controls}</div>${body}</section>`
  const row = (i, name, info, buttons) =>
    `<div class="host-row"><span class="badge">${icon(i)}</span><div class="host-name"><b>${esc(name)}</b><small>${esc(info)}</small></div><div class="tools">${buttons}</div></div>`
  const note = (text) => `<p class="muted">${text}</p>`
  const options = (values) => values.map((v) => `<option>${esc(v)}</option>`).join('')
  const price = (cents) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(cents / 100)
  async function load(current) {
    page = current
    if (!Object.hasOwn(pages, page)) return
    data = {}
    error = ''
    try {
      data = await request(page)
    } catch (e) {
      error = e.message
    }
    if (page === 'mail') await mx.load()
  }
  const brands = { wordpress: 'WordPress', joomla: 'Joomla' }
  function apps() {
    const items = Object.entries(brands)
      .map(
        ([
          id,
          title,
        ]) => `<article class="box app-tile"><div class="ws-row"><span class="app-logo ${id}">${id === 'wordpress' ? 'W' : 'J'}</span><div><h2>${title}</h2><small>PHP 8.3 · Apache · MySQL 8.4</small></div></div>
        ${enabled('docker') ? btn('biz-install', L.installApp, 'download', 'primary', id) : btn('go', L.enableNow + ' Docker', 'container', '', 'catalog')}</article>`,
      )
      .join('')
    const states = { running: L.running, stopped: L.stopped, failed: L.failed, pending: L.wait }
    const rows = data.instances
      .map((a) => {
        const running = a.state === 'running'
        const url = 'http://127.0.0.1:' + a.port + '/'
        const open =
          running && !demo
            ? `<a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon('external-link')}${L.openApp}</a>`
            : ''
        const buttons =
          a.state === 'pending'
            ? ''
            : open +
              (running
                ? btn('biz-stop', L.stop, 'square', '', a.name)
                : btn('biz-start', L.start, 'play', '', a.name) +
                  small('biz-remove', L.delete, 'trash-2', a.name))
        return row(
          'layers',
          a.name,
          brands[a.kind] +
            ' · ' +
            states[a.state] +
            ' · ' +
            a.project +
            (a.site ? ' · ' + a.org + ' / ' + a.site : ''),
          buttons,
        )
      })
      .join('')
    return (
      `<div class="app-grid">${items}</div>` +
      card(L.installedApps, rows || note(L.noItems)) +
      note(L.cmsHint)
    )
  }
  function onboarding() {
    const { url, plans, requests, sites, published, caddy } = data
    const list = requests
      .map((r) => {
        const choice = sites.some((s) => s.plan === r.plan)
        return row(
          'user-round',
          r.email,
          r.plan + ' · ' + when(r.created),
          (choice && url
            ? btn('biz-approve', L.issueInvite, 'key-round', 'primary', r.id)
            : btn('go', L.accounts, 'users', '', 'accounts')) +
            small('biz-reject', L.declineRequest, 'x', r.id),
        )
      })
      .join('')
    return (
      card(
        L.requestQueue,
        (list || note(L.noItems)) + note(L.inviteHelp),
        `<span class="pill on">${requests.length}</span>` +
          (demo ? btn('biz-register', L.register, 'plus') : ''),
      ) +
      card(
        L.publicPlans,
        plans
          .map((p) =>
            row(
              'wallet',
              p,
              published.includes(p) ? L.listed : L.hiddenOffer,
              btn('biz-publish', published.includes(p) ? L.disableNow : L.enableNow, null, '', p),
            ),
          )
          .join('') || btn('go', L.newTier, 'plus', '', 'billing'),
      ) +
      card(
        L.portalNav,
        (url ? code('portal-link', url) : '') +
          note(L.portalHelp) +
          code(
            'portal-config',
            caddy ||
              'SERVERUS_PORTAL_HOST=portal.example.org\nSERVERUS_PORTAL_PORT=8788\nSERVERUS_PORTAL_CADDY=1',
          ) +
          note(L.tlsHelp),
      )
    )
  }
  const mx = window.serverusMail({
    L,
    btn,
    small,
    esc,
    show,
    done,
    request,
    size,
    code,
    when,
    controls,
    row,
    card,
    note,
    model: () => data,
  })
  function mail() {
    const { domains, mailboxes } = data
    if (!domains.length)
      return (
        mx.manage() +
        card(
          'Mailcow',
          btn('biz-m-reputation', L.mailReputation, 'network') +
            note(L.mailHelp) +
            code(
              'mail-file',
              JSON.stringify({ host: 'mail.example.org', key: '…', domains: ['example.org'] }, null, 2),
            ),
        )
      )
    return (
      mx.dashboard() +
      card(
        L.mailNav,
        mailboxes
          .map((m, i) =>
            row(
              'user-round',
              m.user + '@' + m.domain,
              size(m.used) +
                ' / ' +
                (m.bytes ? size(m.bytes) : '∞') +
                ' · ' +
                (m.active ? L.active : L.stopped),
              btn('biz-m-rules', L.mailRules, 'shield-check', '', String(i)) +
                small('biz-m-settings', L.settings, 'settings', String(i)) +
                btn('biz-mail', m.active ? L.disableNow : L.enableNow, null, '', String(i)),
            ),
          )
          .join('') || note(L.noItems),
        btn('biz-newmail', L.newMailbox, 'plus', 'primary'),
      ) +
      card(
        L.mailForward,
        Array.isArray(data.forwards)
          ? data.forwards
              .map((a, i) =>
                row(
                  'corner-down-left',
                  a.address,
                  a.targets.join(', '),
                  small('biz-m-retarget', L.settings, 'settings', String(i)) +
                    small('biz-m-unlink', L.delete, 'trash-2', String(i)) +
                    btn('biz-togglealias', a.active ? L.disableNow : L.enableNow, null, '', String(i)),
                ),
              )
              .join('') || note(L.noItems)
          : note(L.unavailable),
        mailboxes.length && Array.isArray(data.forwards)
          ? btn('biz-forward', L.create, 'plus', 'primary')
          : '',
      ) +
      mx.groups() +
      mx.manage() +
      note(L.mailHelp)
    )
  }
  function publisher() {
    const cmd = onWindows ? '.\\serverus.exe update' : './serverus update'
    const edition = {
      preview: L.previewMode,
      invalid: L.licenseError,
      server: 'Server',
      provider: 'Provider',
    }[data.edition]
    return (
      card(
        L.licenseNav,
        row(
          'shield-check',
          edition,
          data.expires ? new Date(data.expires * 1000).toLocaleDateString(locale) : data.target,
          '',
        ) +
          note(L.licenseHelp) +
          code('instance-key', data.instance),
      ) +
      card(
        L.updatesNav,
        row('package', 'Serverus ' + data.version, data.updates ? L.active : L.stopped, '') +
          note(L.updatesHelp) +
          code('updates-command', cmd) +
          code('apply-updates', cmd + ' --apply'),
      )
    )
  }
  function render() {
    const tabs = Object.entries(pages)
      .map(([key, title]) => btn('go', title, null, key === page ? 'primary' : '', key))
      .join('')
    return (
      `<div class="buttons app-tabs">${tabs}</div>` +
      (error
        ? card(L.failed, note(esc(error)), btn('refresh', L.retry, 'refresh-cw')) +
          (page === 'mail' ? mx.manage() : '')
        : { apps, onboarding, mail, publisher }[page]())
    )
  }
  async function act(action, name, target) {
    if (action.startsWith('biz-m-')) return mx.act(action.slice(6), name, target)
    const op = action.slice(4)
    switch (op) {
      case 'register': {
        const { plans } = await request('registration')
        if (!plans.length) return show(L.register, note(L.noItems))
        return show(
          L.register,
          `<form id="biz-register"><label>${L.emailAddress}<input type="email" name="email" ${demo ? 'readonly value="demo@example.org"' : ''} maxlength="254" required autocomplete="email"></label><label>${L.tier}<select name="plan">${plans.map((p) => `<option value="${esc(p.name)}">${esc(p.name)} · ${p.mib} MiB · ${price(p.cents)} ${L.perMonth}</option>`).join('')}</select></label><p>${L.registerHelp}</p>${controls(L.register)}</form>`,
        )
      }
      case 'install':
        return show(
          brands[name],
          `<form id="biz-install" data-kind="${name}"><label>${L.projectName}<input name="name" required maxlength="48" placeholder="blog"></label><label>${L.cmsCustomer}<select name="assignment"><option value="">${L.owner}</option>${data.customers.map((c, i) => `<option value="${i}">${esc(c.org)} / ${esc(c.site)}</option>`).join('')}</select></label><p>${L.cmsScope}</p><p>${L.slugHelp} ${L.cmsHint}</p>${controls(L.installApp)}</form>`,
        )
      case 'remove':
        if (!window.confirm(name + ' · ' + L.cmsRemove)) return
        await send(op, { name })
        return done()
      case 'start':
      case 'stop':
        await send(op, { name })
        return done()
      case 'approve': {
        const r = data.requests.find((r) => r.id === Number(name))
        const choices = data.sites
          .filter((s) => s.plan === r.plan)
          .map((s) => `<option value="${esc(s.site)}">${esc(s.org)} / ${esc(s.site)}</option>`)
          .join('')
        return show(
          L.issueInvite,
          `<form id="biz-approve" data-id="${r.id}"><p>${esc(r.email)} · ${esc(r.plan)}</p><label>${L.siteName}<select required name="site">${choices}</select></label><label>${L.username}<input name="username" required maxlength="48"></label><p>${L.inviteHelp}</p>${controls(L.issueInvite)}</form>`,
        )
      }
      case 'reject':
        if (!window.confirm(L.declineRequest + '?')) return
        await send(op, { id: Number(name) })
        return done()
      case 'publish':
        await send(op, { plan: name, enabled: !data.published.includes(name) })
        return done()
      case 'forward':
        return show(
          L.mailForward,
          `<form id="biz-forward"><label>${L.username}<input name="user" required maxlength="64" placeholder="sales"></label><label>${L.domain}<select name="domain">${options(data.domains)}</select></label><p>${L.mailRecipients}</p>${data.mailboxes
            .map((m) => {
              const target = esc(m.user + '@' + m.domain)
              return `<label class="check"><input type="checkbox" name="targets" value="${target}">${target}</label>`
            })
            .join('')}${controls(L.create)}</form>`,
        )
      case 'togglealias': {
        const a = data.forwards[Number(name)]
        if (!window.confirm((a.active ? L.disableNow : L.enableNow) + ' · ' + a.address + '?')) return
        const [user, domain] = a.address.split('@')
        await send('toggle', { user, domain, id: a.id, enabled: !a.active })
        return done()
      }
      case 'newmail':
        return show(
          L.newMailbox,
          `<form id="biz-newmail"><label>${L.username}<input name="user" required maxlength="64" placeholder="team"></label><label>${L.domain}<select name="domain">${options(data.domains)}</select></label><label>${L.space}<input type="number" name="mib" min="1" max="1048576" value="512" required></label>${controls(L.create)}</form>`,
        )
      case 'mail': {
        const m = data.mailboxes[Number(name)]
        if (!window.confirm((m.active ? L.disableNow : L.enableNow) + ' · ' + m.user + '@' + m.domain + '?'))
          return
        await send('enable', { domain: m.domain, user: m.user, enabled: !m.active })
        return done()
      }
    }
  }
  async function submit(form) {
    if (form.id.startsWith('biz-m-')) return mx.submit(form)
    const fields = Object.fromEntries(new FormData(form))
    switch (form.id) {
      case 'biz-register':
        await request('registration', fields)
        if (demo) await done()
        return show(L.register, `<p>${L.requestSent}</p>${btn('close', L.close)}`)
      case 'biz-install':
        await send('install', {
          kind: form.dataset.kind,
          name: fields.name,
          customer: fields.assignment === '' ? undefined : data.customers[Number(fields.assignment)],
        })
        return done(L.created)
      case 'biz-approve': {
        const { url } = await send('approve', { id: Number(form.dataset.id), ...fields })
        await done().catch(() => {})
        show(L.issueInvite, `<p>${L.inviteSecret}</p>${code('invite-link', url)}${btn('close', L.close)}`)
        return
      }
      case 'biz-forward': {
        const targets = new FormData(form).getAll('targets')
        if (!targets.length || targets.length > 50) throw Error(L.mailRecipients)
        await send('forward', { ...fields, targets })
        return done()
      }
      case 'biz-newmail': {
        const { email, password } = await send('create', { ...fields, mib: Number(fields.mib) })
        await done().catch(() => {})
        show(
          L.newMailbox,
          `<p>${L.mailSecret}</p>${code('mail-credentials', email + '\n' + password)}${btn('close', L.close)}`,
        )
        return
      }
    }
  }
  return { act, submit, load, render }
}
