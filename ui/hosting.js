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
    domains = [],
    certificates = {}
  const bundles = new WeakMap()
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
          return `<article class="host-org"><div><b>${esc(o.name)}</b><small>${esc(o.plan)} · ${money(p.cents)}</small><small>${L.files} · ${o.files || 0}${o.fileLimit ? ' / ' + o.fileLimit : ''}</small>${data.plans.length > 1 ? btn('hc-replan', L.replan, 'layers', '', o.name) : ''}</div><div><small>${L.sites} · ${o.count} / ${p.slots}</small><progress max="${p.slots}" value="${o.count}"></progress></div><div><small>${size(o.bytes)} / ${size(p.mib * 1048576)}</small><progress max="100" value="${used}"></progress></div></article>`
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
  let tenant,
    activeTab,
    filter = ''
  const linked = (k, title, iconName) => btn('go', title, iconName, activeTab === k ? 'primary' : '', k)
  const policyNav = () =>
    `<div class="buttons app-tabs ten-nav">${linked('isolation', L.isolation, 'shield-check')}${linked('addresses', L.ipPool, 'network')}${linked('hosting', L.domains, 'globe')}${badge('Linux · ' + { pending: L.planPending, untracked: L.planUntracked, ready: L.planReady, starting: L.deployStarting, failed: L.failed }[tenant.status], tenant.status === 'ready')}</div>`
  const badge = (text, on = false) => `<span class="pill ${on ? 'on' : ''}">${esc(text)}</span>`
  const limitsSummary = (r) =>
    `<div class="quota-chips">${badge('CPU ' + r.cpu + '%')}${badge('RAM ' + r.memory + ' MiB')}${badge(L.processes + ' ' + r.processes)}${badge(r.readOnly ? L.limitRead : L.limitWrite, !r.readOnly)}${r.upload ? badge('SFTP ≤ ' + r.upload + ' MiB') : ''}</div>`
  function clientQuota() {
    const q = overview().quota
    return !q
      ? ''
      : card(
          L.tier + ' · ' + esc(q.plan),
          `<p>${L.sites} · ${q.slots}　 ${L.space} · ${q.mib} ${q.files ? '　' + L.files + ' · ' + q.files : ''}</p>` +
            (q.limits ? `<b>${esc(q.domain)} · SFTP ${q.port}</b>${limitsSummary(q.limits)}` : '') +
            (q.databases?.length
              ? `<p>${L.databases} · ${q.databases.map((d) => esc(d.engine + ' / ' + d.database)).join(', ')}</p>`
              : '') +
            (q.tls ? note(esc(tlsLabel(q.tls))) : '') +
            (q.app
              ? `<p>CMS · ${esc(q.app.name)} · ${esc(q.app.kind)} · ${esc({ pending: L.wait, running: L.running, stopped: L.stopped, failed: L.failed }[q.app.state])}</p>`
              : '') +
            note(L.limitClient),
        )
  }
  function isolation() {
    const { plans, sites } = tenant
    const action = (id, label, icon, n) => btn('hc-t-' + id, label, icon, '', n)
    return (
      policyNav() +
      card(
        L.limitPlan,
        note(L.limitHelp) +
          `<div class="ten-grid">${plans
            .map(
              (p) => `<article>
       <div class="ten-line"><b>${esc(p.name)}</b>${small('hc-t-plan', L.limitPlan, 'sliders-horizontal', p.name)}</div>
       <small>${p.mib} MiB · ${L.sites} ${p.slots} · ${L.files} ${p.files || '—'}</small>
       ${limitsSummary(p.limits)}</article>`,
            )
            .join('')}</div>` +
          (!plans.length ? note(L.acctHint) : ''),
        linked('billing', L.billingNav, 'wallet'),
      ) +
      card(
        L.limitSite,
        note(L.limitDeploy) +
          sites
            .map(
              (d) => `<article class="ten-site">
       <div class="ten-line"><b>${esc(d.domain)}</b>${badge(d.custom ? L.limitOverride : d.plan, !!d.custom)}</div>
       <small>${esc(d.org)} · ${esc(d.site)} · ${esc(d.address)} · SFTP ${d.port} · /public</small>
       ${limitsSummary(d.limits)}
       <div class="buttons">${action('site', L.limitSite, 'sliders-horizontal', d.site)}${action('rekey', L.newSftpKey, 'refresh-cw', d.site)}${d.custom ? action('inherit', L.limitInherit, 'rotate-ccw', d.site) : ''}</div>
       </article>`,
            )
            .join('') +
          (!sites.length ? note(L.hostHelp) : ''),
        linked('hosting', L.domains, 'globe'),
      )
    )
  }
  const eligible = (ip, d) => ip.shared || ip.org === d.org
  function ipRows() {
    const groups = new Map()
    for (const d of tenant.sites) {
      if (!groups.has(d.address)) groups.set(d.address, [])
      groups.get(d.address).push(d.domain)
    }
    const query = filter.toLowerCase().trim()
    const rows = [...tenant.addresses].sort((a, b) =>
      a.address.localeCompare(b.address, 'en', { numeric: true }),
    )
    return (
      rows
        .map((ip) => {
          const used = groups.get(ip.address) || []
          const type = ip.shared ? L.ipShared : ip.org ? L.ipReserved : L.ipDedicated
          const info = [type, ip.org, ...used, ip.bind ? 'SFTP · ' + ip.address : '']
            .filter(Boolean)
            .join(' · ')
          if (query && !(ip.address + ' ' + info).toLowerCase().includes(query)) return ''
          const button = (id, label) => btn('hc-t-' + id, label, null, '', ip.address)
          return row(
            'network',
            ip.address,
            info,
            (!ip.shared && !ip.org && tenant.orgs.length ? button('reserve', L.ipReserve) : '') +
              (tenant.sites.some((d) => d.address !== ip.address && eligible(ip, d))
                ? button('bind', L.ipAssign)
                : '') +
              (!used.length
                ? ip.org
                  ? button('release', L.ipRelease)
                  : small('hc-t-remove', L.delete, 'trash-2', ip.address)
                : ''),
          )
        })
        .join('') || note(L.noMatches)
    )
  }
  function addresses() {
    const pool = tenant.addresses
    const total = stats([
      ['network', L.ipAddresses, pool.length],
      ['users', L.ipShared, pool.filter((a) => a.shared).length],
      ['shield-check', L.ipReserved, pool.filter((a) => a.org).length],
    ])
    return (
      policyNav() +
      total +
      card(
        L.ipPool,
        note(L.ipHelp) +
          (pool.length
            ? `<label class="search">${icon('search')}<input type="search" value="${esc(filter)}" id="ip-search" aria-label="${L.ipSearch}" placeholder="${L.ipSearch}"></label>
      <div id="ip-rows">${ipRows()}</div>`
            : '') +
          note(L.limitDeploy),
        plus('t-add', L.ipAdd),
      )
    )
  }
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'ip-search') return
    filter = e.target.value
    document.getElementById('ip-rows').innerHTML = ipRows()
  })
  const checkbox = (name, text, checked = false) =>
    `<label class="check"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''}>${text}</label>`
  function editTenant(action, n) {
    const showForm = (title, body) =>
      form(
        't-' + action,
        title,
        `<input type="hidden" name="revision" value="${esc(tenant.revision)}">` + body,
        L.save,
      )
    const hidden = (field) => `<input type="hidden" name="${field}" value="${esc(n)}">`
    const d = tenant.sites.find((d) => d.site === n)
    const p = tenant.plans.find((p) => p.name === n)
    if (action === 'plan' || action === 'site') {
      const plan = action === 'plan'
      const settings = plan ? p.limits : d.custom || d.limits
      const field = (k, title, min, max) =>
        input(k, title, `type="number" value="${settings[k]}" min="${min}" max="${max}"`)
      return showForm(
        (plan ? L.limitPlan : L.limitSite) + ' · ' + n,
        hidden(plan ? 'plan' : 'site') +
          note(L.limitHelp) +
          `<div class="rt-cols">
       ${field('cpu', 'PHP · CPU (%)', 10, 1600)}${field('memory', 'PHP · RAM (MiB)', 64, 32768)}
       ${field('processes', L.processes, 16, 4096)}${field('upload', L.limitFile, 0, 65536)}</div>` +
          (plan
            ? input('files', L.limitFiles, `type="number" value="${p.files}" min="0" max="1000000"`)
            : '') +
          checkbox('readOnly', L.limitRead, settings.readOnly) +
          note(L.limitDeploy),
      )
    }
    if (action === 'add')
      return showForm(
        L.ipAdd,
        input('address', 'IPv4 / CIDR', 'placeholder="192.0.2.1 / 192.0.2.0/28" maxlength="18"') +
          options('shared', L.ipMode, [
            ['0', L.ipDedicated],
            ['1', L.ipShared],
          ]) +
          checkbox('bind', L.ipLocal) +
          note(L.ipHelp),
      )
    if (action === 'reserve')
      return showForm(
        L.ipReserve + ' · ' + n,
        hidden('address') +
          options(
            'org',
            L.org,
            tenant.orgs.map((o) => [o.name]),
          ),
      )
    if (action === 'bind') {
      const ip = tenant.addresses.find((a) => a.address === n)
      return showForm(
        L.ipAssign + ' · ' + n,
        hidden('address') +
          options(
            'site',
            L.domain,
            tenant.sites
              .filter((d) => d.address !== n && eligible(ip, d))
              .map((d) => [d.site, d.domain + ' · ' + d.address]),
          ) +
          note(L.ipHelp) +
          note(L.limitDeploy),
      )
    }
    if (action === 'rekey')
      return showForm(
        L.newSftpKey + ' · ' + d.domain,
        hidden('site') + input('key', L.publicKey, 'placeholder="ssh-ed25519 AAAA…"') + note(L.limitDeploy),
      )
    return showForm(
      { release: L.ipRelease, remove: L.delete, inherit: L.limitInherit }[action] + ' · ' + n,
      hidden(action === 'inherit' ? 'site' : 'address') +
        note(action === 'inherit' ? L.limitDeploy : L.ipHelp),
    )
  }
  async function saveTenant(action, v) {
    if (action === 'plan' || action === 'site') {
      v.limits = { readOnly: !!v.readOnly }
      delete v.readOnly
      for (const field of ['cpu', 'memory', 'processes', 'upload']) {
        v.limits[field] = Number(v[field])
        delete v[field]
      }
      if (action === 'plan') v.files = Number(v.files)
    }
    if (action === 'add') {
      v.shared = v.shared === '1'
      v.bind = !!v.bind
      v.address = v.address.trim()
      filter = ''
    }
    if (action === 'rekey') v.key = v.key.trim().split(/\s+/).slice(0, 2).join(' ')
    await request('tenancy', { action, ...v })
    return done(L.savedConfig)
  }
  const date = (stamp) =>
    new Date(stamp * 1000).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
  function tlsLabel(info) {
    if (!info) return L.tlsNone
    const label = { trusted: L.tlsTrusted, soon: L.tlsSoon, failed: L.tlsFailed }[info.status]
    return [label, info.expires && date(info.expires), info.daily && L.tlsDaily].filter(Boolean).join(' · ')
  }
  function tlsCard() {
    if (!domains.length) return ''
    return card(
      L.tlsTitle,
      note(demo ? L.demoNote : L.tlsHelp) +
        domains
          .map((d) => {
            const info = certificates[d.site]
            return row(
              !info ? 'lock-keyhole' : info.status === 'trusted' ? 'shield-check' : 'circle-alert',
              d.domain,
              tlsLabel(info),
              btn('hc-tls', L.tlsCheck, 'shield-check', '', d.site),
            )
          })
          .join(''),
    )
  }
  function hosting() {
    const available = data.sites.some((s) => !domains.some((d) => d.site === s.site))
    return (
      policyNav() +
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
      tlsCard() +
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
    const rows = active()
      .filter((o) => o.count)
      .map((o) =>
        row(
          'users',
          o.name,
          `${o.plan} · ${o.count} · ${size(o.bytes)}`,
          btn('hc-bundle', L.backupGet, 'download', '', o.name),
        ),
      )
      .join('')
    return (
      card(
        L.bundleTitle,
        note(L.bundleHelp) + note(L.sqlPendingHelp) + rows,
        btn('hc-import', L.restore, 'upload'),
      ) +
      card(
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
    if (op.startsWith('t-')) return editTenant(op.slice(2), n)
    switch (op) {
      case 'tls': {
        const d = domains.find((d) => d.site === n),
          info = certificates[n]
        return form(
          op,
          d.domain + ' · TLS',
          note(demo ? L.demoNote : L.tlsHelp) +
            `<b>${esc(tlsLabel(info))}</b>` +
            (info ? note(date(info.checked)) : '') +
            (info?.fingerprint ? code('tls-id', 'SHA-256\n' + info.fingerprint) : '') +
            `<input type="hidden" name="site" value="${esc(n)}"><label class="check"><input type="checkbox" name="daily" ${info?.daily ? 'checked' : ''}>${L.tlsDaily}</label>` +
            (info?.daily ? btn('hc-disable', L.pauseBackup, 'x', '', n) : ''),
          L.tlsCheck,
        )
      }
      case 'disable':
        await request('tls', { action: 'disable', site: n })
        return done()
      case 'replan': {
        const current = active().find((o) => o.name === n)
        return form(
          op,
          n + ' · ' + L.replan,
          `<input type="hidden" name="org" value="${esc(n)}"><input type="hidden" name="previous" value="${esc(current.plan)}"><p>${esc(current.plan)} · ${money(tier(current).cents)}</p>` +
            options(
              'plan',
              L.tier,
              data.plans
                .filter((p) => p.name !== current.plan)
                .map((p) => [
                  p.name,
                  `${p.name} · ${p.slots} / ${size(p.mib * 1048576)} · ${money(p.cents)}`,
                ]),
            ) +
            note(L.replanHelp),
          L.replan,
        )
      }
      case 'bundle':
        if (demo)
          return show(
            L.bundleTitle,
            note(L.demoNote) +
              code(
                'bundle-demo',
                data.sites
                  .filter((s) => s.org === n)
                  .map((s) => s.site)
                  .join('\n'),
              ),
          )
        return download(n + '.serverus.json', JSON.stringify(await request('account-backups/' + n)))
      case 'import': {
        if (demo) return show(L.bundleTitle, note(L.demoNote) + note(L.bundleHelp))
        const choices = active()
          .filter((o) => !o.count)
          .map((o) => [o.name, o.name + ' · ' + o.plan])
        if (!choices.length)
          return show(L.bundleTitle, note(L.bundleEmpty) + btn('go', L.accounts, 'users', '', 'accounts'))
        return form(
          op,
          L.bundleTitle,
          note(L.bundleHelp) +
            options('target', L.org, choices) +
            input('file', 'JSON', 'type="file" accept=".json"'),
          L.bundleReview,
        )
      }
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
            input('address', 'IPv4', 'placeholder="192.0.2.1" list="pool-options"') +
            `<datalist id="pool-options">${tenant.addresses
              .filter((a) => a.shared || a.org)
              .map((a) => `<option value="${esc(a.address)}">${esc(a.org || L.ipShared)}</option>`)
              .join('')}</datalist>` +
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
    if (action.startsWith('t-')) return saveTenant(action.slice(2), v)
    if (action === 'tls') {
      const info = await request('tls', { action: 'check', site: v.site, daily: !!v.daily })
      return done(tlsLabel(info))
    }
    if (action === 'applybundle') {
      const payload = bundles.get(form)
      if (!payload) throw Error(L.backupInvalid)
      const restored = await request('account-backups', payload)
      await done(L.updated)
      if (restored.sites.some((s) => s.databases?.length))
        return show(
          L.sqlPending,
          note(L.sqlPendingHelp) + btn('go', L.databases, 'database', '', 'databases'),
        )
      return
    }
    if (action === 'import') {
      let copy
      try {
        if (v.file.size > 88 * 1024 * 1024) throw Error()
        copy = JSON.parse(await v.file.text())
      } catch {
        throw Error(L.backupInvalid)
      }
      const payload = { target: v.target, sha256: copy?.sha256, snapshot: copy?.snapshot }
      const check = await request('account-backups', payload)
      const details = check.sites
        .map((s) =>
          [
            s.name,
            s.domain &&
              [
                s.domain.domain,
                s.domain.address,
                'SFTP ' + s.domain.port,
                s.domain.key,
                'DNS · ' + s.records,
              ].join('\n'),
            ...(s.databases || []).map(
              (d) => d.engine + ' / ' + d.database + ' · ' + size(d.bytes) + ' · SHA-256 ' + d.sha256,
            ),
            ...Object.entries(s.members).map(([m, r]) => m + ' · ' + L[r]),
          ]
            .filter(Boolean)
            .join('\n'),
        )
        .join('\n\n')
      show(
        L.bundleReview,
        `<form id="hc-applybundle"><b>${esc(copy.snapshot.org)} → ${esc(check.target)} · ${esc(check.plan)} · ${size(check.bytes)}</b>${code('bundle-list', details)}${note(L.bundleWarning)}<div class="buttons"><button class="btn primary">${L.restore}</button>${btn('close', L.cancel)}</div></form>`,
      )
      bundles.set(document.querySelector('#hc-applybundle'), { ...payload, digest: check.digest })
      return
    }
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
    activeTab = page
    if (['accounts', 'billing', 'hosting', 'backups'].includes(page)) data = await request('accounts')
    if (page === 'hosting') {
      const result = await request('hosting')
      domains = result.domains
      certificates = result.tls || {}
    }
    if (['addresses', 'isolation', 'hosting'].includes(page)) tenant = await request('tenancy')
  }
  return { accounts, billing, hosting, isolation, addresses, clientQuota, backups, load, act, submit }
}
