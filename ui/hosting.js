window.serverusHosting = ({
  L,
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
}) => {
  let data,
    domains = []
  const home = () => overview().projects
  const active = () => data.orgs.filter((o) => o.active)
  const money = (cents) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(cents / 100)
  const heading = (title, action = '') => `<div class="box-title"><h2>${title}</h2>${action}</div>`
  const card = (title, body, action = '') =>
    `<section class="box host-box">${heading(title, action)}${body}</section>`
  const note = (t) => `<p class="muted">${t}</p>`
  const plus = (id, text) => btn('hc-' + id, text, 'plus', 'primary')
  const options = (name, label, values) =>
    `<label>${label}<select name="${name}" required>${values.map((v) => `<option value="${esc(v[0])}">${esc(v[1] ?? v[0])}</option>`).join('')}</select></label>`
  const input = (key, label, attrs = '') =>
    `<label>${label}<input required autocomplete="off" name="${key}" ${attrs}></label>`
  const slug = (key, title) => input(key, title, 'maxlength="48" pattern="[a-z0-9][a-z0-9\\-]{0,47}"')
  const form = (id, title, body, submit = title) =>
    show(
      title,
      `<form id="hc-${id}">${body}<div class="buttons"><button class="btn primary">${submit}</button>${btn('close', L.cancel)}</div></form>`,
    )
  const row = (i, name, info, tail = '') =>
    `<div class="host-row"><span class="badge">${icon(i)}</span><div class="host-name"><b>${esc(name)}</b><small>${esc(info)}</small></div><div class="tools">${tail}</div></div>`
  const stats = (items) =>
    `<div class="host-stats">${items.map(([i, title, v]) => `<article><span>${icon(i)}${title}</span><b>${esc(v)}</b></article>`).join('')}</div>`
  const plans = () =>
    card(
      L.tiers,
      data.plans
        .map((p) =>
          row(
            'layers',
            p.name,
            `${L.slots} · ${p.slots}     /     ${L.space} · ${p.mib}`,
            `<b>${money(p.cents)}</b>`,
          ),
        )
        .join('') || note(L.acctHint),
      plus('plan', L.newTier),
    )
  const empty = () => card(L.accounts, note(L.acctHint), plus('plan', L.newTier))
  const tier = (o) => data.plans.find((p) => p.name === o.plan)
  function accounts() {
    if (!data.plans.length) return empty()
    const summary = stats([
      ['users', L.orgs, active().length],
      ['globe', L.sites, data.sites.length],
      ['user-round', L.users, data.members.length],
    ])
    const orgs = card(
      L.orgs,
      active()
        .map((o) => {
          const p = tier(o),
            used = Math.min(100, (o.bytes * 100) / (p.mib * 1048576))
          return `<article class="host-org"><div><b>${esc(o.name)}</b><small>${esc(o.plan)} · ${money(p.cents)}</small></div><div><small>${L.sites} · ${o.count} / ${p.slots}</small><progress max="${p.slots}" value="${o.count}"></progress></div><div><small>${size(o.bytes)} / ${size(p.mib * 1048576)}</small><progress max="100" value="${used}"></progress></div></article>`
        })
        .join('') || note(L.acctHint),
      plus('subscribe', L.orgCreate),
    )
    const unassigned = home().some((p) => !data.sites.some((a) => a.site === p.name))
    const assign = active().length
      ? home().length
        ? unassigned
          ? plus('attach', L.attach)
          : ''
        : btn('create', L.createSite, 'plus')
      : ''
    const sites = card(
      L.sites,
      data.sites
        .map((s) => row('globe', s.site, s.org, small('hc-detach', L.detach, 'x', s.site)))
        .join('') || note(L.acctHint),
      assign,
    )
    const members = card(
      L.users,
      data.members
        .map((m) =>
          row(
            'user-round',
            m.username,
            m.site + ' · ' + L[m.role],
            small('hc-remove', L.revoke, 'trash-2', m.username),
          ),
        )
        .join('') || note(L.roleHelp),
      data.sites.length && overview().modules.sharing ? plus('invite', L.userCreate) : '',
    )
    return summary + orgs + `<div class="host-pair">${sites}${members}</div>`
  }
  function billing() {
    const total = (list) => money(list.reduce((t, i) => t + i.cents, 0))
    return (
      stats([
        ['wallet', L.due, total(data.invoices.filter((i) => !i.paid))],
        ['circle-check', L.paid, total(data.invoices.filter((i) => i.paid))],
        ['credit-card', L.bills, data.invoices.length],
      ]) +
      card(
        L.bills,
        note(L.billHint) +
          data.invoices
            .map((i) =>
              row(
                'credit-card',
                i.org + ' · ' + money(i.cents),
                '#' + i.id + ' · ' + i.period + ' · ' + i.plan,
                i.paid
                  ? `<span class="pill on">${L.paid}</span>`
                  : btn('hc-paid', L.markPaid, 'check', '', i.id),
              ),
            )
            .join(''),
      ) +
      plans() +
      card(
        L.orgs,
        data.orgs
          .map((o) =>
            row(
              'users',
              o.name,
              o.plan + ' · ' + o.started,
              o.active ? btn('hc-cancel', L.endSub, 'x', '', o.name) : L.ended,
            ),
          )
          .join('') || note(L.acctHint),
        data.plans.length ? plus('subscribe', L.orgCreate) : '',
      )
    )
  }
  function hosting() {
    const available = data.sites.some((s) => !domains.some((d) => d.site === s.site))
    return (
      card(
        L.domains,
        domains
          .map((d) =>
            row(
              'globe',
              d.domain,
              `${d.site} · A ${d.address} · SFTP ${d.port}`,
              btn('hc-check', L.checkDns, 'refresh-cw', '', d.site) +
                small('hc-undomain', L.delete, 'trash-2', d.site),
            ),
          )
          .join('') || note(data.sites.length ? L.hostHelp : L.freeSlot),
        available
          ? plus('domain', L.addDomain)
          : !data.sites.length
            ? btn('go', L.accounts, 'users', '', 'accounts')
            : '',
      ) +
      card(
        L.manualDeploy,
        `<div class="host-tags">${['Nginx', 'PHP-FPM', 'SFTP', 'Caddy', 'Let’s Encrypt'].map((t) => `<b>${t}</b>`).join('')}</div>` +
          note(L.hostHelp) +
          (domains.length
            ? `<div class="buttons">${btn('hc-dns', 'DNS', 'download') + btn('hc-export', 'Docker Compose', 'download', 'primary')}</div>`
            : ''),
      )
    )
  }
  function backups() {
    return card(
      L.backups,
      note(L.backupHelp) +
        home()
          .map((p) =>
            row(
              'hard-drive',
              p.name,
              `${L.version} #${p.revision} · ${size(p.bytes)}`,
              btn('hc-download', L.backupGet, 'download', '', p.name),
            ),
          )
          .join(''),
      btn('hc-restore', L.restore, 'upload', 'primary'),
    )
  }
  function download(name, contents) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([contents], { type: 'application/octet-stream' }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  async function act(a, n) {
    const op = a.slice(3)
    switch (op) {
      case 'plan':
        return form(
          op,
          L.newTier,
          slug('name', L.orgName) +
            input('slots', L.slots, 'type="number" min="1" max="1000" value="3"') +
            input('mib', L.space, 'type="number" min="1" max="16000" value="32"') +
            input('price', L.price, 'type="number" min="0" max="1000000" step="0.01" value="0"'),
          L.create,
        )
      case 'subscribe':
        return form(
          op,
          L.orgCreate,
          slug('org', L.org) +
            options(
              'plan',
              L.tier,
              data.plans.map((p) => [p.name, p.name + ' · ' + money(p.cents)]),
            ) +
            note(L.billHint),
          L.create,
        )
      case 'attach':
        return form(
          op,
          L.attach,
          options(
            'org',
            L.org,
            active().map((o) => [o.name]),
          ) +
            options(
              'site',
              L.siteName,
              home()
                .filter((p) => !data.sites.some((s) => s.site === p.name))
                .map((p) => [p.name]),
            ),
        )
      case 'invite':
        return form(
          op,
          L.userCreate,
          slug('username', L.username) +
            options(
              'site',
              L.siteName,
              data.sites.map((s) => [s.site, s.org + ' / ' + s.site]),
            ) +
            options(
              'role',
              L.role,
              ['viewer', 'editor', 'operator'].map((r) => [r, L[r]]),
            ) +
            note(L.roleHelp),
          L.create,
        )
      case 'domain':
        return form(
          op,
          L.addDomain,
          options(
            'site',
            L.siteName,
            data.sites.filter((s) => !domains.some((d) => d.site === s.site)).map((s) => [s.site]),
          ) +
            input('domain', L.domain, 'placeholder="shop.example.org" maxlength="253"') +
            input('address', 'IPv4', 'placeholder="192.0.2.1"') +
            input('port', 'SFTP', 'type="number" min="1024" max="65535" value="2222"') +
            input('key', L.publicKey, 'placeholder="ssh-ed25519 AAAA…"') +
            note(demo ? L.demoNote : L.hostHelp),
          L.save,
        )
      case 'check': {
        const result = await request('hosting', { action: 'check', site: n })
        return show(
          'DNS',
          note(result.matches ? L.dnsOk : L.dnsMissing) + code('addresses', result.records.join('\n')),
        )
      }
      case 'export':
      case 'dns': {
        if (demo)
          return show(
            L.manualDeploy,
            note(L.demoNote) +
              code('dns-demo', domains.map((d) => d.domain + '. 300 IN A ' + d.address).join('\n')),
          )
        const bundle = await request('hosting', { action: 'export' })
        return op === 'dns'
          ? download('serverus-dns.txt', bundle.dns)
          : download('compose.yaml', JSON.stringify(bundle.compose, null, 2))
      }
      case 'download': {
        if (demo) return show(L.backups, note(L.demoNote))
        const data = await request('backups/' + n)
        return download(n + '-' + data.snapshot.revision + '.json', JSON.stringify(data))
      }
      case 'restore':
        if (demo) return show(L.restore, note(L.demoNote))
        return form(op, L.restore, note(L.backupHelp) + input('file', 'JSON', 'type="file" accept=".json"'))
      default: {
        const [title, key] = {
          remove: [L.revoke, 'username'],
          detach: [L.detach, 'site'],
          cancel: [L.endSub, 'org'],
          paid: [L.markPaid, 'id'],
          undomain: [L.delete, 'site'],
        }[op]
        return form(
          op,
          title,
          `<input type="hidden" name="${key}" value="${esc(n)}">` +
            note(esc(op === 'paid' ? '#' + n : n)) +
            (['detach', 'cancel'].includes(op) ? note(L.detachHint) : op === 'paid' ? note(L.billHint) : ''),
        )
      }
    }
  }
  async function submit(form) {
    const action = form.id.slice(3)
    const v = Object.fromEntries(new FormData(form))
    if (action === 'restore') {
      let copy
      try {
        if (v.file.size > 24 * 1024 * 1024) throw Error()
        copy = JSON.parse(await v.file.text())
        if (!validName(copy.snapshot.site) || typeof copy.snapshot.site !== 'string') throw Error()
      } catch {
        throw Error(L.backupInvalid)
      }
      const name = copy.snapshot.site
      const expected = home().find((p) => p.name === name)?.revision ?? 0
      if (!window.confirm(L.restore + ' · ' + name + '?')) return
      await request('backups/' + name, { ...copy, expected })
      return done(L.updated)
    }
    if (action === 'plan') {
      v.cents = Math.round(Number(v.price) * 100)
      delete v.price
      v.mib = Number(v.mib)
      v.slots = Number(v.slots)
    }
    if (action === 'paid') v.id = Number(v.id)
    if (action === 'domain') {
      v.port = Number(v.port)
      v.domain = v.domain.trim().toLowerCase()
      v.key = v.key.trim().split(/\s+/).slice(0, 2).join(' ')
      await request('hosting', { action: 'add', entry: v })
    } else if (action === 'undomain') await request('hosting', { action: 'remove', site: v.site })
    else {
      const result = await request('accounts', { action, ...v })
      if (action === 'invite') {
        await done()
        return show(
          L.userCreate,
          note(demo ? L.demoNote : L.userSecret) + code('member-url', result.url) + btn('close', L.close),
        )
      }
    }
    return done()
  }
  async function load(page) {
    if (['accounts', 'billing', 'hosting'].includes(page)) data = await request('accounts')
    if (page === 'hosting') domains = (await request('hosting')).domains
  }
  return { accounts, billing, hosting, backups, load, act, submit }
}
