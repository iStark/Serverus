window.serverusServices = ({
  L,
  locale,
  btn,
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
  when,
}) => {
  let data,
    fleet = [],
    domains = [],
    review,
    answer = '',
    question = '',
    model = localStorage.getItem('serverus-model') || '',
    error = ''
  const owner = () => !overview().scope
  const money = (cents) => (cents / 100).toLocaleString(locale, { style: 'currency', currency: 'USD' })
  const note = (text) => `<p class="muted">${esc(text)}</p>`
  const title = (i, label) => `<h2>${icon(i)}${label}</h2>`
  const card = (i, label, body, controls = '') =>
    `<section class="box host-box sv-card"><div class="box-title">${title(i, label)}${controls}</div>${body || note(L.noItems)}</section>`
  const button = (a, label, i, name = '', primary = false) =>
    btn('svc-' + a, label, i, primary ? 'primary' : '', name)
  const row = (i, label, desc, tail) =>
    `<div class="host-row"><span class="badge">${icon(i)}</span><div class="host-name"><b>${esc(label)}</b><small>${esc(desc)}</small></div><div class="tools">${tail}</div></div>`
  const form = (id, fields, label, attributes = '') =>
    `<form id="svc-${id}" ${attributes}>${fields}<div class="buttons"><button class="btn primary">${label}</button>${btn('close', L.cancel)}</div></form>`
  const call = (body) => request('commerce', body)
  const tag = (label, active) => `<span class="pill ${active ? 'on' : ''}">${label}</span>`
  const state = {
    pending: L.due,
    canceled: L.ended,
    queued: L.queued,
    submitting: L.provisioning,
    provisioning: L.provisioning,
    ready: L.envReady,
    review: L.reviewOrder,
  }
  async function load(page) {
    error = ''
    try {
      if (page === 'services') data = await call()
      if (page === 'nodes') fleet = (await request('fleet')).nodes
      if (page === 'hosting') domains = (await request('hosting')).domains
    } catch (e) {
      error = e.message
    }
  }
  function pay(kind, item) {
    if (item.paid) return tag(L.paid, true)
    const key = kind + '-' + item.id
    const session = data.checkouts.find((p) => p.kind === kind && p.id === item.id)
    return (
      (session?.tested ? tag(L.payTested, true) : '') +
      (data.stripe
        ? button('checkout', L.payNow, 'credit-card', key) +
          (session && !session.tested ? button('check', L.payCheck, 'refresh-cw', key) : '')
        : '') +
      (owner() && !session?.live ? button('paid', L.markPaid, 'check', key) : '')
    )
  }
  function services() {
    if (error) return note(error)
    const offers = data.offers
      .map(
        (
          o,
        ) => `<article class="box sv-offer"><div class="box-title"><span class="badge">${icon('server')}</span>${owner() ? tag(o.enabled ? L.listed : L.hiddenOffer, o.enabled) : ''}</div>
    <h2>${esc(o.name)}</h2>${o.cores ? `<small>${esc(o.cores)} vCPU · ${(o.memory / 2 ** 30).toLocaleString(locale)} GiB RAM</small>` : ''}<strong>${money(o.cents)}</strong><small>${L.oneTime}</small>
    ${owner() ? note(o.node + ' · ' + L.templateId + ' ' + o.template) : ''}
    ${owner() ? button('toggle', o.enabled ? L.disableNow : L.enableNow, 'settings', o.name) : data.proxmox ? button('order', L.orderNow, 'plus', o.name, true) : note(L.moduleOff)}</article>`,
      )
      .join('')
    const orders = data.orders
      .map((o) =>
        row(
          'box',
          '#' + o.id + ' · ' + o.offer + ' · ' + money(o.cents),
          [o.org, o.name, o.vmid ? 'VM ' + o.vmid : null, when(o.created)].filter(Boolean).join(' · '),
          tag(state[o.state], o.state === 'ready') +
            (o.state === 'pending'
              ? pay('order', o) +
                (!data.checkouts.some((c) => c.kind === 'order' && c.id === o.id && c.live)
                  ? button('cancel', L.cancelOrder, 'x', o.id)
                  : '')
              : '') +
            (o.state === 'ready' && data.proxmox
              ? button('manage', L.vmControl, 'sliders-horizontal', o.id)
              : ''),
        ),
      )
      .join('')
    const invoices = data.invoices
      .map((b) =>
        row('wallet', '#' + b.id + ' · ' + money(b.cents), b.org + ' · ' + b.period, pay('invoice', b)),
      )
      .join('')
    const rights = data.users
      .map((u) =>
        row(
          'user-round',
          u.username,
          u.org,
          button('grant', u.granted ? L.revoke : L.enableNow, u.granted ? 'x' : 'check', u.username),
        ),
      )
      .join('')
    return `<div class="sv-head"><div>${title('layers', L.offersTitle)}${note(owner() ? L.serviceSetup : L.orderHint)}</div>${owner() && data.proxmox ? button('offer', L.addOffer, 'plus', '', true) : ''}</div>
   ${offers ? `<div class="sv-offers">${offers}</div>` : note(owner() && !data.proxmox ? L.moduleOff : L.noItems)}
   ${card('box', L.ordersTitle, orders, owner() ? button('sync', L.refresh, 'refresh-cw') : btn('refresh', L.refresh, 'refresh-cw'))}
   ${card('wallet', L.bills, invoices)}
   ${owner() ? card('shield-check', L.grantOrders, note(L.grantHint) + (rights || btn('go', L.users, 'users', '', 'accounts'))) : ''}`
  }
  function nodes() {
    if (error) return note(error)
    return fleet.length
      ? card(
          'activity',
          L.fleetTitle,
          fleet
            .map((r) => {
              const m = r.metrics
              return row(
                'server',
                r.name,
                r.online
                  ? [
                      r.version,
                      L.sites + ' · ' + r.sites,
                      m
                        ? 'CPU ' + Math.round(m.cpu ?? 0) + '% · RAM ' + size(m.used) + ' / ' + size(m.memory)
                        : '',
                    ]
                      .filter(Boolean)
                      .join('  ·  ')
                  : L.nodeOffline,
                tag(r.online ? L.onlineNode : L.offlineNode, r.online) +
                  (r.online ? btn('fx-inspect', L.inspectNode, 'arrow-right', '', r.name) : ''),
              )
            })
            .join(''),
          btn('refresh', L.refresh, 'refresh-cw'),
        )
      : ''
  }
  function dns() {
    return card(
      'globe',
      'Cloudflare DNS',
      note(error || L.cfHelp) +
        domains
          .map((d) => row('globe', d.domain, d.address, button('dns', L.dnsReview, 'arrow-right', d.site)))
          .join(''),
    )
  }
  function setup() {
    return card(
      'terminal',
      L.stackInstall,
      note(L.stackApply) +
        code(
          'stack-preview',
          (overview().os === 'windows' ? '.\\serverus.exe' : './serverus') + ' install-stack',
        ),
    )
  }
  function assistant() {
    return `<section class="box sv-chat"><div class="sv-head"><span class="badge">${icon('sparkles')}</span><div><h2>Ollama</h2>${note(L.aiNote)}</div></div>
    <form id="svc-ai"><label>${L.aiModel}<input required maxlength="100" name="model" placeholder="qwen3:4b" value="${esc(model)}"></label>
    <label>${L.aiQuestion}<textarea name="question" maxlength="2000" rows="4" required>${esc(question)}</textarea></label>
    <button class="btn primary">${icon('send')}${L.aiAsk}</button></form>
    ${answer ? `<div class="sv-answer" role="status">${esc(answer)}</div>` : ''}</section>`
  }
  async function act(a, n) {
    const op = a.slice(4)
    if (op === 'offer')
      return show(
        L.addOffer,
        form(
          'offer',
          `<label>${L.orgName}<input required name="name" maxlength="48"></label><label>${L.pveNode}<input required name="node" maxlength="63"></label>
      <label>${L.templateId}<input required name="template" type="number" min="100" max="999999999"></label><label>${L.oneTime} · USD<input required name="price" type="number" min="0.5" step="0.01" max="999999.99"></label>` +
            note(L.orderHint),
          L.save,
        ),
      )
    if (op === 'toggle' || op === 'order') {
      const o = data.offers.find((v) => v.name === n)
      const label = op === 'order' ? L.orderNow : o.enabled ? L.disableNow : L.enableNow
      return show(
        label,
        form(
          op,
          `<b>${esc(n)} · ${money(o.cents)}</b>` +
            (op === 'order'
              ? note(L.orderHint) +
                `<label>${L.publicKey}<input name="key" required maxlength="512" placeholder="ssh-ed25519 AAAA…"></label>`
              : ''),
          label,
          `data-name="${esc(n)}" data-request="${crypto.randomUUID()}"`,
        ),
      )
    }
    if (op === 'grant') {
      const u = data.users.find((v) => v.username === n)
      return show(
        L.grantOrders,
        form(
          op,
          `<b>${esc(n)} · ${esc(u.org)}</b>` + note(L.grantHint),
          u.granted ? L.revoke : L.enableNow,
          `data-name="${esc(n)}"`,
        ),
      )
    }
    if (op === 'cancel') {
      if (!window.confirm(L.cancelOrder + ' #' + n + '?')) return
      await call({ action: 'cancel', id: Number(n) })
      return done()
    }
    if (op === 'sync') {
      await call({ action: 'sync' })
      return done()
    }
    if (op === 'manage') {
      const o = data.orders.find((v) => v.id === Number(n))
      return show(
        o.name + ' · VM ' + o.vmid,
        form(
          'power',
          `<label>${L.vmControl}<select name="command"><option value="start">${L.start}</option><option value="shutdown">${L.vmShutdown}</option><option value="reboot">${L.vmReboot}</option></select></label>` +
            note(L.vmConfirm),
          L.save,
          `data-name="${Number(n)}"`,
        ),
      )
    }
    if (op === 'dns') {
      review = await request('cloudflare', { site: n })
      return show(
        L.dnsReview,
        form(
          'dns',
          `<b>${esc(review.domain)}</b>` + note((review.previous || '—') + ' → ' + review.address),
          L.dnsApply,
          `data-name="${esc(n)}"`,
        ),
      )
    }
    if (['checkout', 'check', 'paid'].includes(op)) {
      const [kind, id] = n.split('-')
      if (op === 'paid') {
        const item = data[kind + 's'].find((r) => r.id === Number(id))
        return show(
          L.markPaid,
          form(
            'paid',
            `<b>${esc(item.org)} · #${item.id} · ${money(item.cents)}</b>` +
              (kind === 'order' ? note(L.orderHint) : ''),
            L.markPaid,
            `data-name="${esc(n)}"`,
          ),
        )
      }
      const res = await request('payments', { kind, id: Number(id), action: op })
      await done()
      const messages = { expired: L.payExpired, paid: L.paid, tested: L.payTested, pending: L.due }
      if (res.status !== 'open') return notify(messages[res.status])
      const link = String(res.url)
      if (!link.startsWith('https://checkout.stripe.com/')) throw Error(L.paymentError)
      return show(
        'Stripe Checkout',
        note(res.live ? L.payNow : L.payTest) +
          `<a class="btn primary" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${L.payOpen}${icon('external-link')}</a>`,
      )
    }
  }
  async function submit(form) {
    const op = form.id.slice(4),
      n = form.dataset.name,
      v = Object.fromEntries(new FormData(form))
    if (op === 'ai') {
      model = v.model.trim()
      question = v.question.trim()
      const reply = await request('assistant', { model, question })
      localStorage.setItem('serverus-model', model)
      answer = reply.answer
    }
    if (op === 'offer') {
      if (!validName(v.name)) throw Error(L.invalidName)
      await call({
        action: op,
        name: v.name,
        node: v.node.trim(),
        template: Number(v.template),
        cents: Math.round(Number(v.price) * 100),
      })
    }
    if (op === 'order')
      await call({
        action: op,
        offer: n,
        request: form.dataset.request,
        key: v.key.trim().split(/\s+/).slice(0, 2).join(' '),
      })
    if (op === 'toggle')
      await call({ action: op, name: n, enabled: !data.offers.find((o) => o.name === n).enabled })
    if (op === 'grant')
      await call({ action: op, username: n, enabled: !data.users.find((u) => u.username === n).granted })
    if (op === 'power') {
      await call({ action: op, id: Number(n), command: v.command })
      return done(L.vmTask)
    }
    if (op === 'dns') await request('cloudflare', { site: n, digest: review.digest })
    if (op === 'paid') {
      const [kind, id] = n.split('-')
      await request(kind === 'order' ? 'commerce' : 'accounts', { action: 'paid', id: Number(id) })
    }
    return done()
  }
  return { load, services, nodes, dns, setup, assistant, act, submit }
}
