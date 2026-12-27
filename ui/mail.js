// Optional Mailcow capabilities are fetched independently of the mailbox list.
window.serverusMail = ({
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
  model,
}) => {
  const tool = (action, body = {}) => request('mail/tools', { action, ...body })
  const send = (action, body) => request('mail', { action, ...body })
  const email = (m) => m.user + '@' + m.domain
  const address = (i) => {
    const { user, domain } = model().mailboxes[i]
    return { user, domain }
  }
  const nums = (label, value) => `<div><small>${label}</small><strong>${esc(value)}</strong></div>`
  const tile = (art, label, op) =>
    `<button type="button" class="section-tile" data-action="biz-m-${op}"><svg class="section-art" aria-hidden="true"><use href="assets/sections.svg#${art}"/></svg><span>${label}</span></button>`
  function dashboard() {
    const { mailboxes, host } = model()
    const count = (f) => mailboxes.reduce((s, m) => s + (m[f] || 0), 0)
    return card(
      esc(host),
      `<div class="mx-totals">${nums(L.active, mailboxes.filter((m) => m.active).length + ' / ' + mailboxes.length)}${nums(L.mailCount, count('messages'))}${nums(L.mailUsage, size(count('used')))}</div>
<div class="mx-actions">${tile('mx-tls', 'SMTP · IMAP', 'probe')}${tile('queue', L.mailQueue, 'queue')}${tile('mx-stats', L.mailTraffic, 'traffic')}${tile('mx-dns', 'SPF · DKIM · DMARC', 'dns')}${tile('mx-quarantine', L.mailQuarantine, 'quarantine')}${tile('mx-reputation', L.mailReputation, 'reputation')}</div>`,
    )
  }
  const select = (name, values, value) =>
    `<select name="${name}">${values.map((v) => `<option ${v === value ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`
  let stack = {},
    lists,
    approval
  const actions = {
    install: L.start,
    stop: L.stop,
    check: L.mxHealth,
    restartav: L.mxRestart,
    backup: L.mxBackup,
    restore: L.restore,
  }
  async function load() {
    ;[stack, lists] = await Promise.all([
      request('mail/host').catch(() => ({})),
      model().domains?.length ? request('mail/lists').catch(() => null) : null,
    ])
  }
  function report(job) {
    if (!job) return ''
    const label =
      job.state === 'working' ? L.running : job.state === 'failed' ? L[job.reason] || L.failed : L.mxDone
    const details =
      job.result?.checks
        ?.map((c) => row(c.ok ? 'circle-check' : 'circle-alert', c.name, '', c.ok ? 'OK' : L.failed))
        .join('') || ''
    return (
      note(
        esc([when(job.time), actions[job.task.action], job.task.email || job.task.host, label].join(' · ')),
      ) +
      details +
      (job.result?.folder ? note(esc(job.result.folder)) : '') +
      (job.state === 'done' && job.task.action === 'install' ? note(L.mailStaged) : '')
    )
  }
  const actionBtn = (id, label, icon, value = '') => btn('biz-m-' + id, label, icon, '', String(value))
  function manage() {
    const { host, job, copies, supported } = stack
    const busy = job?.state === 'working'
    const linked = host && model().host === host
    const hdr = host ? esc(host) : 'Linux'
    const commands = host
      ? ['install', 'stop', 'check', 'restartav']
          .map((op) => actionBtn('stack', actions[op], null, op))
          .join('') + actionBtn('install', 'CLI', 'terminal')
      : btn('biz-m-install', L.mailStack, 'download', 'primary')
    return card(
      'Mailcow · ' + hdr,
      (host ? note(esc(stack.tag) + ' · 127.0.0.1') : '') +
        report(job) +
        (busy
          ? ''
          : `<div class="buttons">${supported || !host ? commands : note(L.mailInstallError)}</div>`) +
        (linked && copies?.length
          ? `<h3>${L.backups}</h3>` +
            note(L.mxRetention) +
            copies
              .map((c, i) =>
                c.host === host
                  ? row(
                      'hard-drive',
                      c.email,
                      when(c.time) + ' · ' + size(c.bytes) + (c.folder ? ' · ' + c.folder : ''),
                      !busy && !c.folder && supported ? actionBtn('recover', L.restore, null, i) : '',
                    )
                  : '',
              )
              .join('')
          : ''),
      btn('refresh', L.refresh, 'refresh-cw'),
    )
  }
  function groups() {
    if (!lists) return note(L.mailAcl)
    const { links, pending, members } = lists
    const boxes = model()
      .mailboxes.filter((m) => m.active && !links.some((l) => l.email === email(m)))
      .map(email)
    const linkForm =
      boxes.length && members.length
        ? `<form id="biz-m-assign"><div class="mx-pair"><label>${L.mailNav}${select('email', boxes)}</label><label>${L.username}<select name="username">${members.map((m) => `<option value="${esc(m.username)}">${esc(m.username + ' · ' + m.site)}</option>`).join('')}</select></label></div><div class="buttons"><button class="btn primary">${L.mxAssign}</button></div></form>`
        : ''
    return card(
      L.mxLists,
      note(L.mxMembers) +
        linkForm +
        links
          .map((l, i) => row('user-round', l.email, l.username, actionBtn('unassign', L.revoke, null, i)))
          .join('') +
        (model().forwards || [])
          .map((a, i) =>
            a.active && !lists.lists.some((l) => l.alias === a.id)
              ? row('send', a.address, a.targets.length, actionBtn('publish', L.mxPublish, null, i))
              : '',
          )
          .join('') +
        lists.lists
          .map((a, i) => row('send', a.address, L.mxLists, actionBtn('hide', L.mxHide, null, i)))
          .join('') +
        (pending.length
          ? `<h3>${L.mxRequests}</h3>` +
            pending
              .map((r, i) =>
                row(
                  'user-round',
                  r.address,
                  r.username + ' · ' + r.email,
                  actionBtn('approve', L.mxApprove, 'circle-check', i) +
                    actionBtn('reject', L.mxReject, 'x', i),
                ),
              )
              .join('')
          : ''),
    )
  }
  async function plan(task, install = false) {
    const p =
      install && stack.host ? { tag: stack.tag, supported: false } : await request('mail/host', { task })
    approval = { task, digest: p.digest }
    const cmd = './serverus install-mail --hostname ' + task.host
    const command = install
      ? code('mx-plan', cmd) + note(L.mailApply) + code('mx-apply', cmd + ' --apply')
      : ''
    show(
      install ? L.mailStack : actions[task.action],
      note(esc(task.email || task.host) + ' · ' + esc(p.tag)) +
        (install ? note(L.mailPlan) + note(L.mailStaged) : '') +
        (task.email ? note(L.mxRetention) : '') +
        (p.sha256 ? code('mx-sha', p.sha256) : '') +
        (p.supported
          ? `<div class="buttons">${btn('biz-m-apply', install ? L.mailStack : actions[task.action], null, 'primary')}${btn('close', L.cancel)}</div>`
          : install
            ? ''
            : note(L.mailInstallError)) +
        (command
          ? `<details ${p.supported ? '' : 'open'}><summary>CLI · /opt/serverus-mail</summary>${command}</details>`
          : ''),
    )
  }
  async function launch() {
    const job = await request('mail/host', approval)
    approval = null
    show(
      'Mailcow',
      `<div id="mx-job" aria-live="polite">${report(job)}</div>` +
        btn('biz-m-finish', L.refresh, 'refresh-cw'),
    )
    const el = document.querySelector('#mx-job')
    async function poll() {
      if (!el.isConnected || !el.closest('dialog')?.open) return
      try {
        const { job: current } = await request('mail/host')
        if (current?.id !== job.id) return
        el.innerHTML = report(current)
        if (current.state === 'working') setTimeout(poll, 1800)
      } catch {
        el.textContent = L.failed
      }
    }
    if (job.state === 'working') setTimeout(poll, 1000)
  }
  async function verify(domain) {
    const { checks, resolver, dkim } = await tool('verify', { domain })
    const labels = {
      match: L.mxMatch,
      missing: L.mxMissing,
      different: L.mxDiff,
      multiple: L.mxMulti,
      unavailable: L.failed,
    }
    return show(
      domain + ' · ' + resolver,
      `<div class="mx-queue" id="mx-checks">${checks.map((c) => `<article><b>${esc(c.kind)} · ${labels[c.state]}</b><p>${esc(c.name)}</p><p>${L.mxExpected} · ${esc(c.expected)}</p><p>DNS · ${esc(c.actual.join(' / ') || '—')}</p></article>`).join('')}</div>` +
        (dkim ? '' : note('DKIM · ' + L.mxMissing)) +
        actionBtn('verify', L.refresh, 'refresh-cw', domain),
    )
  }
  function rule({ field, contains, folder } = {}) {
    return `<div class="mx-rule">${select('field', ['Subject', 'From', 'To'], field)}<input name="contains" placeholder="${L.mailContains}" aria-label="${L.mailContains}" value="${esc(contains)}" required maxlength="100">${select('folder', ['Archive', 'Junk', 'INBOX'], folder)}${small('biz-m-drop', L.delete, 'trash-2')}</div>`
  }
  const readRules = () =>
    Array.from(document.querySelectorAll('.mx-rule'), (r) =>
      Object.fromEntries(Array.from(r.querySelectorAll('[name]'), (el) => [el.name, el.value])),
    )
  function rulesForm(i, filter) {
    if (!filter) return note(L.mailAcl)
    return `<form id="biz-m-filter" data-i="${i}" data-revision="${esc(filter.revision)}"><h3>Sieve</h3>${note(L.mailRulesHelp)}<div id="mx-rules">${(filter.rules.length ? filter.rules : [{}]).map(rule).join('')}</div>
<div class="buttons">${btn('biz-m-add', L.mailAdd, 'plus')}${btn('biz-m-test', L.mailTest, 'circle-play')}</div><output id="mx-result" aria-live="polite"></output>
${filter.blocked ? note(L.mailConflict) : ''}
<label class="check"><input name="enabled" type="checkbox" ${filter.enabled ? 'checked' : ''} ${filter.blocked ? 'disabled' : ''}>${L.enableNow}</label>${controls(L.save)}</form>`
  }
  let queue = [],
    draft
  async function showQueue() {
    const { entries } = await tool('queue')
    queue = entries
    const commands = { unhold: L.mailUnhold, hold: L.mailHold, deliver: L.mailRetry, delete: L.delete }
    show(
      L.mailQueue,
      note(L.mailQueueHelp) +
        `<div class="mx-queue">${
          entries
            .map((e, i) => {
              const ops =
                e.state === 'hold'
                  ? ['unhold', 'delete']
                  : e.state === 'deferred'
                    ? ['hold', 'deliver']
                    : ['hold']
              return `<article><b>${esc(e.id)} · ${esc(e.state)}</b><p>${when(e.arrival)} · ${size(e.bytes)}</p><p>${esc(e.sender || '<>')} → ${esc(e.recipients.join(', '))}</p><div class="buttons">${ops.map((op) => btn('biz-m-message', commands[op], null, '', i + '-' + op)).join('')}</div></article>`
            })
            .join('') || note(L.noItems)
        }</div>` +
        btn('biz-m-queue', L.refresh, 'refresh-cw'),
    )
  }
  async function dns(domain) {
    const [{ records, dkim }, { zones }] = await Promise.all([tool('dns', { domain }), request('zones')])
    const prev = zones.find((z) => z.name === domain)
    const existing = prev?.records || []
    const missing = records.filter(
      (r) =>
        !existing.some(
          (x) =>
            x.host === r.host &&
            (x.type === 'CNAME' ||
              (x.type === r.type && (r.host !== '@' || r.type === 'MX' || /^v=spf1(?:\s|$)/i.test(x.value)))),
        ),
    )
    for (const r of missing)
      r.ttl = existing.find((x) => x.host === r.host && x.type === r.type)?.ttl || r.ttl
    draft = { name: domain, revision: prev?.revision || 0, records: [...existing, ...missing] }
    const line = (r) => r.host + '  ' + r.type + '  ' + r.value
    show(
      domain,
      `<div class="mx-dns">${note(L.mailDnsHelp)}${code('mx-records', records.map(line).join('\n'))}
${actionBtn('verify', L.mxVerify + ' · ' + esc(model().resolver || 'dns.google'), 'refresh-cw', domain)}
${dkim ? '' : btn('biz-m-dkim', L.mailDkim, 'key-round', '', domain)}
${missing.length ? `<form id="biz-m-draft"><h3>${L.mailDraft}</h3>${code('mx-missing', missing.map(line).join('\n'))}${prev ? '' : `<label>NS<input name="ns" placeholder="ns1.example.org" required></label>`}${controls(L.save)}</form>` : note(L.noChanges)}</div>`,
    )
  }
  function confirmDelete(action, i, addr) {
    show(
      L.delete,
      `<form id="biz-m-delete" data-op="${action}" data-i="${i}">${note(L.mailRemove)}<label>${esc(addr)}<input name="confirm" required autocomplete="off"></label>${controls(L.delete)}</form>`,
    )
  }
  let held = []
  async function quarantine() {
    const { entries, services } = await tool('quarantine')
    held = entries
    const servicesView = services
      .map(
        ({ name, running }) =>
          `<div><span class="pill ${running ? 'on' : ''}">${running === null ? '?' : running ? 'OK' : '×'}</span> ${esc(name.replace('-mailcow', ''))}</div>`,
      )
      .join('')
    const rows = entries
      .map(
        (item, index) => `<article>
       <b>${esc(item.subject || '—')}</b>
       <p>${esc(item.sender)} → ${esc(item.recipient)}</p><p>${item.created ? when(item.created) : ''}</p>
       ${item.virus ? note(L.mailVirus) : ''}
       <div class="buttons">${item.virus ? '' : btn('biz-m-review', L.mailRelease, 'send', '', index + '-release')}${btn('biz-m-review', L.delete, 'trash-2', '', index + '-delete')}</div>
       </article>`,
      )
      .join('')
    return show(
      L.mailQuarantine,
      `<div class="mx-pair">${servicesView}</div><div class="mx-queue">${rows || note(L.noItems)}</div>` +
        btn('biz-m-quarantine', L.refresh, 'refresh-cw'),
    )
  }
  async function reputation(check) {
    const { address, history, next } = await tool('reputation', { check })
    const labels = { listed: L.reputationListed, clear: L.reputationClear, unknown: L.reputationUnknown }
    const example = {
      address: '192.0.2.10',
      resolver: 'dns.example.org',
      zone: 'dnsbl.example.org',
      codes: ['127.0.0.2'],
    }
    return show(
      L.mailReputation,
      note(L.reputationHelp) +
        (!address
          ? code('mx-reputation', JSON.stringify(example, null, 2))
          : `<div class="buttons">${btn('biz-m-recheck', L.reputationNow + ' · ' + esc(address), 'refresh-cw', '', address)}</div>` +
            (next > Date.now() / 1000 ? note(L.mailLimited + ' · ' + when(next)) : '') +
            history
              .map((h) =>
                row(
                  h.result === 'clear' ? 'circle-check' : 'circle-alert',
                  h.address,
                  when(h.stamp),
                  esc(labels[h.result]),
                ),
              )
              .join('')),
    )
  }
  async function act(op, i, target) {
    const data = model()
    switch (op) {
      case 'stack':
        return plan({ action: i, host: stack.host })
      case 'backup':
        return plan({ action: 'backup', host: stack.host, email: email(address(i)) })
      case 'recover': {
        const { id, email, host } = stack.copies[i]
        return plan({ action: 'restore', id, email, host })
      }
      case 'apply':
        return launch()
      case 'finish':
        return done()
      case 'verify':
        return verify(i)
      case 'unassign':
      case 'publish':
      case 'hide':
      case 'approve':
      case 'reject': {
        const a = data.forwards?.[i]
        const args =
          op === 'unassign'
            ? lists.links[i]
            : op === 'publish'
              ? { alias: a.id, address: a.address }
              : op === 'hide'
                ? lists.lists[i]
                : { id: lists.pending[i].id }
        if (
          !window.confirm(
            target.textContent + ' · ' + (args.address || args.email || lists.pending[i].email) + '?',
          )
        )
          return
        await request('mail/lists', { action: op, ...args })
        return done(L.savedConfig)
      }
      case 'install':
        return show(
          L.mailStack,
          `<form id="biz-m-install"><label>FQDN<input name="host" required value="mail.example.org" maxlength="253"></label>${note(L.mailPlan)}${controls(L.create)}</form>`,
        )
      case 'quarantine':
        return quarantine()
      case 'review': {
        const [index, command] = i.split('-')
        const { id, recipient, revision } = held[index]
        if (!window.confirm(target.textContent + ' · ' + recipient + ' #' + id + '?')) return
        await tool('review', { id, revision, command })
        return quarantine()
      }
      case 'reputation':
        return reputation(false)
      case 'recheck':
        if (window.confirm(L.reputationNow + ' · ' + i + '?')) return reputation(true)
        return
      case 'probe': {
        const { host, checks } = await tool('probe')
        return show(
          host,
          checks
            .map((c) =>
              row(
                c.ok ? 'circle-check' : 'circle-alert',
                { 587: 'SMTP · STARTTLS', 465: 'SMTP · TLS', 993: 'IMAP · TLS' }[c.port],
                String(c.port),
                c.ok ? 'OK' : L.failed,
              ),
            )
            .join('') +
            note(L.mailProbe) +
            btn('biz-m-probe', L.retry, 'refresh-cw'),
        )
      }
      case 'traffic': {
        const s = await tool('traffic')
        return show(
          L.mailTraffic,
          `<div class="mx-totals">${nums(L.mailIn, s.incoming)}${nums(L.mailOut, s.outgoing)}${nums(L.mailReject, s.rejected)}${nums(L.mailMarked, s.marked)}${nums(L.mailDelay, s.deferred)}</div>` +
            note(L.mailStatsHelp) +
            btn('biz-m-traffic', L.refresh, 'refresh-cw'),
        )
      }
      case 'queue':
        return showQueue()
      case 'message': {
        const [idx, command] = i.split('-')
        const { id, revision } = queue[idx]
        if (!window.confirm(target.textContent + ' · ' + id + '?')) return
        await tool('message', { id, revision, command })
        return showQueue()
      }
      case 'dns':
        return data.domains.length === 1
          ? dns(data.domains[0])
          : show(
              L.domain,
              `<form id="biz-m-domain"><label>${L.domain}${select('domain', data.domains)}</label>${controls('DNS')}</form>`,
            )
      case 'dkim':
        if (!window.confirm(L.mailDkim + ' · ' + i + '?')) return
        await tool('dkim', { domain: i })
        return dns(i)
      case 'protocol': {
        const [index, protocol] = i.split('-')
        const enabled = !data.mailboxes[index].protocols[protocol]
        if (
          !window.confirm(
            (enabled ? L.enableNow : L.disableNow) +
              ' · ' +
              protocol.toUpperCase() +
              ' · ' +
              email(address(index)) +
              '?',
          )
        )
          return
        await send('protocol', { ...address(index), protocol, enabled })
        return done(L.savedConfig)
      }
      case 'settings': {
        const m = data.mailboxes[i]
        return show(
          email(m),
          `<form id="biz-m-quota" data-i="${i}"><label>${L.space}<input name="mib" type="number" min="${Math.max(1, Math.ceil(m.used / 1048576))}" max="1048576" required value="${Math.ceil(m.bytes / 1048576) || ''}"></label>${controls(L.save)}</form>
<div class="mx-access">${Object.entries(m.protocols || {})
            .map(([p, on]) =>
              row(
                'cable',
                p.toUpperCase(),
                '',
                btn('biz-m-protocol', on ? L.disableNow : L.enableNow, null, '', i + '-' + p),
              ),
            )
            .join('')}</div>
<div class="buttons">${stack.supported && stack.host === data.host ? actionBtn('backup', L.mxBackup, 'hard-drive', i) : ''}${btn('biz-m-reset', L.mailReset, 'key-round', '', i)}${m.active ? '' : btn('biz-m-remove', L.delete, 'trash-2', '', i)}</div>`,
        )
      }
      case 'reset': {
        const m = address(i)
        if (!window.confirm(L.mailReset + ' · ' + email(m) + '?')) return
        const credentials = await send('reset', m)
        return show(
          L.mailReset,
          note(L.mailSecret) +
            code('mail-credentials', credentials.email + '\n' + credentials.password) +
            btn('close', L.close),
        )
      }
      case 'remove':
        return confirmDelete(op, i, email(address(i)))
      case 'unlink':
        return confirmDelete(op, i, data.forwards[i].address)
      case 'retarget': {
        const a = data.forwards[i]
        return show(
          a.address,
          `<form id="biz-m-retarget" data-i="${i}">${note(L.mailRecipients)}${data.mailboxes.map((m) => `<label class="check"><input name="targets" type="checkbox" value="${esc(email(m))}" ${a.targets.includes(email(m)) ? 'checked' : ''}>${esc(email(m))}</label>`).join('')}${controls(L.save)}</form>`,
        )
      }
      case 'rules': {
        const addr = email(address(i))
        const { filter, score } = await tool('inspect', { email: addr })
        return show(
          addr,
          `<div class="mx-policy"><h3>Rspamd</h3>${score ? `<form id="biz-m-spam" data-i="${i}"><div class="mx-pair">${['junk', 'reject'].map((k, j) => `<label>${j ? L.mailRejectAt : L.mailJunkAt}<input type="number" name="${k}" required min="1" max="100" value="${score[j]}"></label>`).join('')}</div>${controls(L.save)}</form>` : note(L.mailAcl)}${rulesForm(i, filter)}</div>`,
        )
      }
      case 'add':
        if (readRules().length < 12)
          document.querySelector('#mx-rules').insertAdjacentHTML('beforeend', rule())
        return
      case 'drop':
        target.closest('.mx-rule').remove()
        return
      case 'test': {
        const rules = readRules()
        if (!rules.length || !document.querySelector('#biz-m-filter').reportValidity()) return
        const samples = {}
        for (const field of new Set(rules.map((r) => r.field))) {
          const value = window.prompt(field)
          if (value === null) return
          samples[field] = value
        }
        const lower = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase())
        const match = rules.find((r) => lower(samples[r.field]).includes(lower(r.contains)))
        document.querySelector('#mx-result').textContent = match ? '→ ' + match.folder : L.noChanges
        return
      }
    }
  }
  async function submit(form) {
    const { i, op, revision } = form.dataset
    const f = new FormData(form)
    const fields = Object.fromEntries(f)
    const alias = () => {
      const { address, id } = model().forwards[i]
      const [user, domain] = address.split('@')
      return { user, domain, id }
    }
    switch (form.id) {
      case 'biz-m-install': {
        const host = fields.host.trim().toLowerCase()
        if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){2,}[a-z]{2,63}$/.test(host))
          throw Error(L.badDomain)
        return plan({ action: 'install', host }, true)
      }
      case 'biz-m-assign':
        if (!window.confirm(fields.email + ' → ' + fields.username + '?')) return
        await request('mail/lists', { action: 'assign', ...fields })
        break
      case 'biz-m-domain':
        return dns(fields.domain)
      case 'biz-m-draft': {
        const records = [...draft.records]
        if (fields.ns) records.unshift({ host: '@', type: 'NS', value: fields.ns, ttl: 3600 })
        await request('zones', { action: 'save', ...draft, records })
        break
      }
      case 'biz-m-filter': {
        const rules = readRules()
        if (!rules.length && !window.confirm(L.delete + ' · Sieve?')) return
        await tool('filter', {
          email: email(address(i)),
          revision,
          rules,
          enabled: !!rules.length && f.has('enabled'),
        })
        break
      }
      case 'biz-m-spam': {
        const junk = Number(fields.junk),
          reject = Number(fields.reject)
        if (junk >= reject) throw Error(L.mailScores)
        await tool('spam', { email: email(address(i)), junk, reject })
        break
      }
      case 'biz-m-quota':
        await send('quota', { ...address(i), mib: Number(fields.mib) })
        break
      case 'biz-m-delete': {
        const args = op === 'unlink' ? alias() : address(i)
        if (fields.confirm !== email(args)) throw Error(L.mailRemove)
        await send(op, { ...args, confirm: fields.confirm })
        break
      }
      case 'biz-m-retarget': {
        const targets = f.getAll('targets')
        if (!targets.length || targets.length > 50) throw Error(L.mailRecipients)
        await send('retarget', { ...alias(), targets })
        break
      }
    }
    return done(L.savedConfig)
  }
  return { dashboard, act, submit, load, manage, groups }
}
