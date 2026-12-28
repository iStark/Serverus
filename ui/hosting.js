window.serverusHosting = ({
  L,
  locale,
  when,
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
    vhostRevisions = {},
    vhostDefaults,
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
  let subscriptions = []
  async function showLists() {
    subscriptions = (await request('mail/subscriptions')).subscriptions
    show(
      L.mxLists,
      subscriptions
        .map((r, i) => {
          const action = r.pending ? 'cancel' : r.subscribed ? 'leave' : 'join'
          return row(
            'send',
            r.address,
            r.email + (r.pending ? ' · ' + L.mxPending : ''),
            btn(
              'hc-mx-' + action,
              { cancel: L.cancel, leave: L.mxLeave, join: L.mxJoin }[action],
              null,
              '',
              String(i),
            ),
          )
        })
        .join('') || note(L.noItems),
    )
  }
  function webmail(mail) {
    if (!mail?.length) return ''
    return card(
      L.mailNav,
      mail
        .map(({ host, email }) =>
          row(
            'send',
            email,
            host,
            demo
              ? note(L.demoNote)
              : `<a class="btn" target="_blank" rel="noopener noreferrer" href="https://${esc(host)}/SOGo/">${icon('external-link')}SOGo · ${L.signIn}</a>`,
          ),
        )
        .join(''),
      btn('hc-subscriptions', L.mxLists, 'users'),
    )
  }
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
        ) + webmail(q.mail)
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
  let ft
  function transfers() {
    if (ft.error) return card('FTPS', note(esc(ft.error)), btn('refresh', L.retry, 'refresh-cw'))
    const { enabled, server, address, accounts } = ft
    const status = server
      ? `<span class="pill on">${L.running}</span>`
      : `<span class="pill">${L.stopped}</span>`
    const endpoint = server ? address + ':' + server.port : address
    const start = enabled
      ? btn('hc-ft-start', L.start, 'circle-play', 'primary')
      : btn('go', L.sharing, 'settings', '', 'catalog')
    const rows = accounts
      .map((a) =>
        row(
          'user-round',
          a.username + ' · ' + a.site,
          [
            a.write ? L.editor : L.viewer,
            L.ftUntil + ' ' + when(a.expires),
            a.last ? L.ftLast + ' ' + when(a.last) : '',
          ]
            .filter(Boolean)
            .join(' · '),
          (a.expires <= Date.now() / 1000 ? `<span class="pill">${L.ftExpired}</span>` : '') +
            btn('hc-ft-revoke', L.revoke, 'x', '', a.id),
        ),
      )
      .join('')
    const add = enabled && home().length ? plus('ft-create', L.ftAccount) : ''
    return `<section class="box host-box ft-panel" id="ftps">
      ${heading('FTPS', server ? btn('hc-ft-stop', L.stop, 'square') : start)}
      <div class="ft-address">${status}<b>${esc(endpoint)}</b><span>FTP · AUTH TLS · PASV</span></div>
      ${note(enabled ? L.ftHelp : L.sharingDisabled)}
      ${
        server
          ? `<details><summary>${L.ftConnect}</summary>${note(L.ftTls)}${code(
              'ft-fingerprint',
              'SHA-256\n' +
                server.fingerprint
                  .match(/.{1,2}/g)
                  .join(':')
                  .toUpperCase(),
            )}</details>`
          : ''
      }
      <div class="box-title"><h3>${L.ftAccounts}</h3>${add}</div>
      ${rows || note(home().length ? L.noItems : L.firstSite)}
    </section>`
  }
  async function ftAction(op, n) {
    if (op === 'start')
      return form(
        'ft-start',
        L.start + ' · FTPS',
        note(esc(ft.address) + ' · PASV 40000–40031') +
          note(L.ftHelp) +
          input('port', L.ftPort, 'type="number" min="1024" max="65535" value="2121"'),
        L.start,
      )
    if (op === 'create')
      return form(
        'ft-create',
        L.ftAccount,
        options(
          'site',
          L.siteName,
          home().map((p) => [p.name]),
        ) +
          slug('username', L.username) +
          options('access', L.ftRights, [
            ['read', L.viewer],
            ['write', L.editor],
          ]) +
          input('days', L.ftDays, 'type="number" min="1" max="90" value="7"') +
          note(L.ftScope),
        L.create,
      )
    const account = ft.accounts.find((a) => a.id === n)
    if (!window.confirm(op === 'stop' ? L.stop + ' FTPS?' : L.revoke + ' · ' + account.username + '?')) return
    await request('ftps', op === 'stop' ? { action: 'stop' } : { action: 'revoke', id: n })
    return done()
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
              `${d.site} · A ${d.address} · SFTP ${d.port} · PHP ${d.vhost?.php || '8.4'} · ${d.vhost?.issuer === 'internal' ? L.vhInternal : 'Let’s Encrypt'}`,
              btn('hc-vhost', L.vhost, 'sliders-horizontal', '', d.site) +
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
      transfers() +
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
  let archives
  const archiveRow = (id) => archives.history.find((r) => r.id === id)
  function customerHistory() {
    if (!archives) return ''
    const status = {
      pending: L.recoveryWaiting,
      done: L.recoveryDone,
      cancelled: L.recoveryCancelled,
      failed: L.failed,
    }
    const jobs = archives.jobs
      .map((j) =>
        row(
          'history',
          j.org + ' → ' + j.target + (j.prefix ? ' / ' + j.prefix + '-…' : ''),
          [status[j.state], when(j.at), j.remote ? 'S3' : L.localCopy, j.reason && L[j.reason]]
            .filter(Boolean)
            .join(' · '),
          j.state === 'pending' ? btn('hc-stopjob', L.recoveryCancel, 'x', '', j.id) : '',
        ),
      )
      .join('')
    const rows = archives.history
      .map((r) =>
        row(
          'hard-drive',
          r.org + ' · ' + when(r.time),
          [
            size(r.bytes),
            L.sites + ' ' + r.sites,
            L.databases + ' ' + r.dumps,
            r.bucket && (r.uploaded ? 'S3' : L.failed) + ' / ' + r.bucket,
          ]
            .filter(Boolean)
            .join(' · '),
          small('hc-saved', L.localCopy, 'download', r.id) +
            (r.uploaded
              ? btn('hc-cloud', 'S3', 'download', '', r.id)
              : r.bucket
                ? btn('hc-retry', L.customerRetry, 'refresh-cw', '', r.id)
                : '') +
            btn('hc-recover', L.restore, 'history', '', r.id),
        ),
      )
      .join('')
    return (
      (jobs ? card(L.recoveryJobs, note(L.recoveryNotice) + jobs) : '') +
      (rows ? card(L.customerRuns, rows) : '')
    )
  }
  function customerBackup(o) {
    const rule = archives?.rules.find((r) => r.org === o.name)
    const details = [o.plan, L.sites + ' ' + o.count, size(o.bytes)]
    if (rule)
      details.push(
        (rule.failed ? (L[rule.reason] || L.failed) + ' · ' : '') +
          String(rule.hour).padStart(2, '0') +
          ':00 UTC',
        L.localCopy + ' × ' + rule.keep + (rule.bucket ? ' · S3 / ' + rule.bucket : ''),
        L.nextRun + ' ' + when(rule.next),
      )
    const actions = archives
      ? btn('hc-savecopy', L.runBackup, 'plus', '', o.name) +
        btn('hc-daily', L.schedule, 'history', '', o.name) +
        (rule ? small('hc-pausedaily', L.pauseBackup, 'x', o.name) : '')
      : ''
    return row(
      'users',
      o.name,
      details.join(' · '),
      actions + small('hc-bundle', L.backupGet, 'download', o.name),
    )
  }
  function backups() {
    const rows = active()
      .filter((o) => o.count || archives?.rules.some((r) => r.org === o.name))
      .map(customerBackup)
      .join('')
    return (
      card(
        L.bundleTitle,
        (archives ? note(L.customerPolicy) : '') +
          rows +
          `<details class="backup-notes"><summary>${L.customerIncludes}</summary>${note(L.bundleHelp)}${note(L.sqlPendingHelp)}</details>`,
        btn('hc-import', L.restore, 'upload'),
      ) +
      customerHistory() +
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
    if (op.startsWith('ft-')) return ftAction(op.slice(3), n)
    if (op === 'subscriptions') return showLists()
    if (op.startsWith('mx-')) {
      const { email, address, alias } = subscriptions[n]
      if (!window.confirm(email + ' · ' + address + '?')) return
      await request('mail/subscriptions', { action: op.slice(3), alias, email, address })
      return showLists()
    }
    if (op.startsWith('t-')) return editTenant(op.slice(2), n)
    switch (op) {
      case 'vhreset': {
        if (!window.confirm(L.vhReset + ' · ' + n + '?')) return
        await request('hosting', { action: 'configure', site: n, revision: vhostRevisions[n], vhost: null })
        return done(L.planPending)
      }
      case 'vhost': {
        const d = domains.find((d) => d.site === n)
        const c = d.vhost || vhostDefaults
        const select = (k, label, values) =>
          `<label>${label}<select name="${k}">${values.map(([value, title]) => `<option value="${value}" ${value === c[k] ? 'selected' : ''}>${title || value}</option>`).join('')}</select></label>`
        const number = (k, label, min, max) =>
          input(k, label, `type="number" min="${min}" max="${max}" value="${Number(c[k])}"`)
        const check = (k, label) =>
          `<label class="check"><input type="checkbox" name="${k}" ${c[k] ? 'checked' : ''}>${label}</label>`
        return form(
          op,
          esc(d.domain) + ' · ' + L.vhost,
          `<input type="hidden" name="site" value="${esc(n)}">
          <input type="hidden" name="revision" value="${esc(vhostRevisions[n])}">
          <div class="rt-cols">${select('root', L.vhRoot, [['/'], ['/public'], ['/web']])}
          ${select('php', 'PHP-FPM', [['8.3'], ['8.4'], ['8.5']])}</div>
          ${check('htmlFirst', L.vhHtml)}${check('frontController', L.vhFront)}
          <div class="rt-cols">
          ${number('memoryMb', L.rtMemory, 16, 4096)}${number('uploadMb', L.rtUpload, 1, 512)}
          ${number('executionSeconds', L.rtSeconds, 1, 600)}${number('opcacheMb', L.rtCacheMb, 32, 256)}</div>
          ${check('opcache', 'OPcache')}
          ${select('issuer', L.vhIssuer, [
            ['public', 'Let’s Encrypt'],
            ['internal', L.vhInternal],
          ])}
          ${note(L.vhHint)}
          ${d.vhost ? btn('hc-vhreset', L.vhReset, 'refresh-cw', '', n) : ''}`,
          L.save,
        )
      }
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
      case 'daily':
      case 'savecopy': {
        const rule = archives.rules.find((r) => r.org === n)
        const title = op === 'daily' ? L.schedule : L.runBackup
        const hourly =
          `<label>${L.dailyUtc}<select required name="hour">${Array.from({ length: 24 }, (_, i) => `<option value="${i}" ${i === (rule?.hour ?? 3) ? 'selected' : ''}>${String(i).padStart(2, '0')}:00</option>`).join('')}</select></label>` +
          input('keep', L.customerKeep, `type="number" min="1" max="30" value="${rule?.keep ?? 7}"`)
        return form(
          op,
          n + ' · ' + title,
          `<input type="hidden" name="org" value="${esc(n)}">` +
            (op === 'daily' ? hourly : '') +
            (archives.s3 || rule?.bucket
              ? `<label>${L.bucket}<input name="bucket" autocomplete="off" maxlength="63" value="${esc(rule?.bucket || '')}"></label>`
              : note(L.s3Setup)) +
            note(L.bundleHelp) +
            note(L.customerPolicy),
          op === 'daily' ? L.save : title,
        )
      }
      case 'pausedaily':
        await request('account-archives', { action: 'pause', org: n })
        return done()
      case 'stopjob':
        if (!window.confirm(L.recoveryCancel + ' · ' + archives.jobs.find((j) => j.id === n).target + '?'))
          return
        await request('account-archives', { action: 'cancel', id: n })
        return done()
      case 'retry':
        await request('account-archives', { action: 'retry', id: n })
        return done()
      case 'saved':
      case 'cloud': {
        if (demo) return show(L.bundleTitle, note(L.demoNote))
        const copy = await request('account-archives', { action: 'download', id: n, remote: op === 'cloud' })
        return download(copy.snapshot.org + '-' + n + '.serverus.json', JSON.stringify(copy))
      }
      case 'recover': {
        const row = archiveRow(n)
        const targets = active().filter(
          (o) => !o.count && !archives.jobs.some((j) => j.state === 'pending' && j.target === o.name),
        )
        if (!targets.length)
          return show(L.bundleTitle, note(L.bundleEmpty) + btn('go', L.accounts, 'users', '', 'accounts'))
        const sources = [['local', L.localCopy]]
        if (row.uploaded) sources.push(['remote', 'S3 / ' + row.bucket])
        return form(
          op,
          row.org + ' · ' + when(row.time),
          `<input type="hidden" name="id" value="${esc(n)}">` +
            options('source', L.source, sources) +
            options(
              'target',
              L.org,
              targets.map((o) => [o.name, o.name + ' · ' + o.plan]),
            ) +
            `<label>${L.recoveryPrefix}<input maxlength="46" autocomplete="off" name="prefix" placeholder="test"></label>` +
            note(L.recoveryCopy) +
            `<label>${L.recoveryAt}<input type="datetime-local" name="at"></label>` +
            note(L.recoveryNotice),
          L.bundleReview,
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
  function reviewBundle(check, payload, source) {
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
    const dest = payload.destination
    const submit = dest?.at ? L.recoveryQueue : L.recoveryNow
    const selected = dest
      ? note(esc((dest.remote ? 'S3' : L.localCopy) + ' · ' + (dest.at ? when(dest.at) : L.recoveryNow))) +
        note(L.recoveryNotice)
      : ''
    show(
      L.bundleReview,
      `<form id="hc-applybundle"><b>${esc(source)} → ${esc(check.target)} · ${esc(check.plan)} · ${size(check.bytes)}</b>${selected}${code('bundle-list', details)}${note(L.bundleWarning)}<div class="buttons"><button class="btn primary">${submit}</button>${btn('close', L.cancel)}</div></form>`,
    )
    bundles.set(document.querySelector('#hc-applybundle'), { ...payload, digest: check.digest })
  }
  async function submit(form) {
    const action = form.getAttribute('id').slice(3)
    const v = Object.fromEntries(new FormData(form))
    if (action === 'ft-start') {
      await request('ftps', { action: 'start', address: ft.address, port: Number(v.port) })
      await done()
      document.getElementById('ftps')?.scrollIntoView?.({ block: 'center' })
      return
    }
    if (action === 'ft-create') {
      const created = await request('ftps', {
        action: 'create',
        site: v.site,
        username: v.username,
        days: Number(v.days),
        write: v.access === 'write',
      })
      await done()
      const access = ft.server ? ft.address + ':' + ft.server.port : L.stopped
      return show(
        'FTPS · ' + created.site,
        note(demo ? L.demoNote : L.dbSecret) +
          code(
            'ft-credentials',
            [
              access,
              L.username + ' · ' + created.username,
              L.password + ' · ' + created.password,
              L.ftUntil + ' ' + when(created.expires),
            ].join('\n'),
          ) +
          (ft.server
            ? note(L.ftTls) +
              code(
                'ft-pin',
                'SHA-256\n' +
                  ft.server.fingerprint
                    .match(/.{1,2}/g)
                    .join(':')
                    .toUpperCase(),
              )
            : note(L.ftHelp)) +
          btn('close', L.close),
      )
    }
    if (action.startsWith('t-')) return saveTenant(action.slice(2), v)
    if (action === 'vhost') {
      const { site, revision, root, php, issuer } = v
      const vhost = {
        root,
        php,
        issuer,
        htmlFirst: !!v.htmlFirst,
        frontController: !!v.frontController,
        opcache: !!v.opcache,
        opcacheMb: Number(v.opcacheMb),
        executionSeconds: Number(v.executionSeconds),
        memoryMb: Number(v.memoryMb),
        uploadMb: Number(v.uploadMb),
      }
      await request('hosting', { action: 'configure', site, revision, vhost })
      return done(L.planPending)
    }
    if (action === 'tls') {
      const info = await request('tls', { action: 'check', site: v.site, daily: !!v.daily })
      return done(tlsLabel(info))
    }
    if (action === 'savecopy' || action === 'daily') {
      if (action === 'daily') {
        v.hour = Number(v.hour)
        v.keep = Number(v.keep)
      }
      try {
        await request('account-archives', { action: action === 'daily' ? 'schedule' : 'run', ...v })
      } catch (error) {
        if (action === 'savecopy' && v.bucket && error.message === L.s3Error) {
          await done()
        }
        throw error
      }
      return done()
    }
    if (action === 'recover') {
      const destination = {
        id: v.id,
        remote: v.source === 'remote',
        target: v.target,
        prefix: v.prefix.trim(),
      }
      if (v.at) destination.at = Math.floor(new Date(v.at).getTime() / 1000)
      const payload = { action: 'restore', destination }
      const check = await request('account-archives', payload)
      return reviewBundle(check, payload, check.source)
    }
    if (action === 'applybundle') {
      const payload = bundles.get(form)
      if (!payload) throw Error(L.backupInvalid)
      const restored = await request(payload.destination ? 'account-archives' : 'account-backups', payload)
      if (restored.queued) return done(L.recoveryWaiting)
      await done(L.recoveryDone)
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
      return reviewBundle(check, payload, copy.snapshot.org)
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
    if (page === 'backups')
      archives = overview().modules?.snapshots ? await request('account-archives') : null
    if (page === 'hosting') {
      ft = await request('ftps').catch((e) => ({ error: e.message }))
      const result = await request('hosting')
      domains = result.domains
      vhostRevisions = result.revisions
      vhostDefaults = result.defaults
      certificates = result.tls || {}
    }
    if (['addresses', 'isolation', 'hosting'].includes(page)) tenant = await request('tenancy')
  }
  return { accounts, billing, hosting, isolation, addresses, clientQuota, backups, load, act, submit }
}
