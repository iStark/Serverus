// First-run configuration belongs to the panel owner. The public portal never requests this API.
window.serverusFirstRun = ({
  L,
  $,
  esc,
  icon,
  code,
  btn,
  size,
  request,
  show,
  modal,
  picker,
  demo,
  validName,
  ops,
  overview,
  refresh,
  go,
}) => {
  const tools = { php: 'PHP', nginx: 'Nginx', apache: 'Apache', docker: 'Docker' }
  const destinations = {
    local: ['environments', L.environments],
    server: ['monitor', L.monitor],
    hosting: ['accounts', L.accounts],
    provider: ['services', L.servicesNav],
    node: ['nodes', L.nodesNav],
  }
  let plan, role, project, mcp, allow, selection
  const packages = () =>
    plan.components.filter((c) => role.modules[c.tool === 'docker' ? 'docker' : 'environments'])
  const selected = () => packages().filter((c) => selection.includes(c.tool))
  const names = () =>
    selected()
      .map((c) => tools[c.tool])
      .join(' · ')
  const button = (action, text, ic = '', style = '') => btn('first-' + action, text, ic, style)
  const next = (action, text = L.firstNext) => button(action, text, 'arrow-right', 'primary')
  const back = (action) => button(action, L.firstBack, 'arrow-left')
  function page(step, html, buttons) {
    const steps = [L.firstRole, L.firstComponents, L.firstReview]
    const meter = steps
      .map(
        (text, i) =>
          `<li class="${i <= step ? 'reached' : ''}" ${i === step ? 'aria-current="step"' : ''}><b>${i < step ? icon('check') : i + 1}</b>${text}</li>`,
      )
      .join('')
    show(
      L.firstRun,
      `<div class="first-run">
      ${step < 3 ? `<div class="first-language">${picker}</div>` : ''}
      <ol>${meter}</ol>
      ${demo ? `<p class="first-demo">${L.envDemo}</p>` : ''}
      ${html}
      <footer>${buttons}</footer></div>`,
    )
  }
  function roles() {
    const choices = plan.roles
      .map((r) => {
        const [title, detail, i] = ops.presets[r.id]
        const note = { local: L.firstLocal, server: L.firstServer, provider: L.firstProvider }[r.id] || detail
        const active = role?.id === r.id
        return `<button type="button" class="first-choice" data-action="first-role" data-name="${r.id}" aria-pressed="${active}" ${r.available ? '' : 'disabled'}>
        <span class="badge">${icon(i)}</span><span><b>${title}</b><small>${r.available ? note : L.licenseError}</small></span>
        ${icon(!r.available ? 'lock-keyhole' : active ? 'circle-check' : 'circle-dot')}</button>`
      })
      .join('')
    page(
      0,
      `<p>${L.firstIntro}</p><div class="first-list">${choices}</div>`,
      (plan.profile.pending ? button('skip', L.firstSkip) : btn('close', L.cancel)) + next('components'),
    )
  }
  function components() {
    const rows = packages()
      .map((c) => {
        const enabled = c.ready || c.download || c.commands
        const info = c.ready
          ? L.envReady
          : !enabled
            ? L.firstUnavailable
            : c.commands
              ? L.firstSystem
              : [c.version, c.bytes ? size(c.bytes) : ''].filter(Boolean).join(' · ') || L.setupInstall
        return `<label class="first-item">
        <input type="checkbox" name="first-tool" value="${c.tool}" ${c.ready || selection.includes(c.tool) ? 'checked' : ''} ${!enabled || c.ready ? 'disabled' : ''}>
        <b>${tools[c.tool]}</b><small>${esc(info)}</small></label>`
      })
      .join('')
    page(
      1,
      `<h3>${ops.presets[role.id][0]}</h3><p>${role.id === 'node' ? L.firstNodeHelp : L.firstOptional}</p>
      ${rows ? `<div class="first-grid">${rows}</div>` : ''}
      <label class="first-check"><input id="first-mcp" type="checkbox" ${mcp ? 'checked' : ''}>${L.assistantSetup}</label>
      <div id="first-project" ${mcp ? '' : 'hidden'}>
        <label>${L.projectName}<input autocomplete="off" maxlength="48" id="first-name" value="${esc(project)}"></label>
        <p>${L.firstMcpHint}</p>
        <label class="first-check"><input id="first-update" type="checkbox" ${allow ? 'checked' : ''}>${L.allowUpdate}</label>
      </div>`,
      back('roles') + next('review'),
    )
    $('#first-mcp').onchange = () => {
      $('#first-project').hidden = !$('#first-mcp').checked
      if (!$('#first-mcp').checked) $('#first-update').checked = false
    }
    $('#first-name').oninput = () => {
      $('#first-update').checked = false
    }
  }
  function read() {
    selection = [...modal.querySelectorAll('[name=first-tool]:enabled:checked')].map((el) => el.value)
    mcp = $('#first-mcp').checked
    project = $('#first-name').value.trim()
    allow = mcp && $('#first-update').checked
  }
  function review() {
    if (mcp && !validName(project)) {
      $('#first-name').focus()
      throw Error(L.slugHelp)
    }
    const flags = { ...role.modules, mcp }
    const labels = ops.modules.filter(([k]) => flags[k]).map(([, label]) => label)
    const changes = ops.modules.filter(([k]) => overview().modules[k] && !flags[k]).map(([, label]) => label)
    const lines = [...new Set(selected().flatMap((c) => c.commands || [c.source].filter(Boolean)))]
    const system = selected().some((c) => c.commands)
    page(
      2,
      `<div class="first-summary">
      <h3>${icon(ops.presets[role.id][2])} Serverus ${ops.presets[role.id][0]}</h3>
      <b>${L.modules}</b><p>${labels.join(' · ')}</p>
      ${changes.length ? `<b>${L.disableNow}</b><p>${changes.join(' · ')}</p>` : ''}
      <b>${L.firstInstall}</b><p>${names() || L.firstNoDownloads}</p>
      ${mcp ? `<b>MCP · ${esc(project)}</b><p>${allow ? L.allowUpdate : L.firstMcpHint}</p>` : ''}
      </div>
      ${!flags.sharing && overview().modules.sharing ? `<p class="first-warning">${L.sharingSwitch}</p>` : ''}
      ${!flags.environments && overview().modules.environments ? `<p class="first-warning">${L.envSwitch}</p>` : ''}
      ${lines.length ? `<pre class="first-commands">${esc(lines.join('\n'))}</pre>` : ''}
      ${system ? `<label class="first-check"><input type="checkbox" id="first-consent">${L.firstConsent}</label>` : ''}
      <p role="status" id="first-status"></p>`,
      back('components') + next('apply', L.firstApply),
    )
  }
  function finish(data) {
    const [pageId, title] = destinations[role.id]
    const mcpJson = data.mcp ? JSON.stringify(data.mcp, null, 2) : ''
    page(
      3,
      `<h3 class="first-ready">${icon('circle-check')} Serverus ${ops.presets[role.id][0]} · ${L.envReady}</h3>
      ${names() ? `<p>${names()}</p>` : ''}
      ${selection.includes('docker') ? `<p>${L.firstDocker}</p>` : ''}
      ${role.id === 'node' ? `<p>${L.firstNodeHelp}</p><div class="buttons">${btn('fx-enroll', L.issueCode, 'key-round')}</div>` : ''}
      ${
        mcpJson
          ? `<p>${L.firstExport}</p>${code('first-json', mcpJson)}
        <button type="button" class="inline" id="first-download">${icon('download')} serverus-mcp.json</button>`
          : ''
      }`,
      btn('close', L.close) + btn('first-go', title, 'arrow-right', 'primary', pageId),
    )
    if (mcpJson)
      $('#first-download').onclick = () => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([mcpJson + '\n'], { type: 'application/json' }))
        link.download = 'serverus-mcp.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      }
  }
  async function act(op, name) {
    if (op === 'open') {
      plan = await request('first-run')
      role = plan.roles.find((r) => r.id === plan.profile.role && r.available) || plan.roles[0]
      project = plan.profile.project || overview().projects[0]?.name || 'studio'
      mcp = plan.profile.role ? overview().modules.mcp : role.modules.mcp
      allow = false
      selection = []
      return roles()
    }
    if (op === 'role') {
      const chosen = plan.roles.find((r) => r.id === name && r.available)
      if (!chosen || role === chosen) return
      role = chosen
      mcp = role.modules.mcp
      allow = false
      selection = []
      roles()
      modal.querySelector('[data-name="' + name + '"]').focus()
      return
    }
    if (op === 'roles') {
      read()
      return roles()
    }
    if (op === 'components') return components()
    if (op === 'review') {
      read()
      return review()
    }
    if (op === 'skip') {
      await request('first-run', { action: 'skip', revision: plan.profile.revision })
      modal.close()
      return refresh()
    }
    if (op === 'apply') {
      if ($('#first-consent') && !$('#first-consent').checked) throw Error(L.firstConsent)
      const msg = $('#first-status')
      msg.textContent = selection.length ? L.preparingEnv : L.wait
      const controls = [...modal.querySelectorAll('button,select,input')].filter((el) => !el.disabled)
      controls.forEach((el) => (el.disabled = true))
      try {
        const data = await request('first-run', {
          action: 'apply',
          revision: plan.profile.revision,
          role: role.id,
          install: selection,
          project: mcp ? project : null,
          allowUpdate: allow,
        })
        finish(data)
        await refresh()
      } finally {
        msg.textContent = ''
        controls.forEach((el) => (el.disabled = false))
      }
    }
    if (op === 'go') {
      modal.close()
      return go(name)
    }
  }
  return { act }
}
