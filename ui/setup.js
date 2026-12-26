window.serverusI18n.ready.then(async ({ L, picker, code }) => {
  const $ = (s) => document.querySelector(s)
  const key = location.hash.slice(1)
  $('#locale').innerHTML = picker
  const alert = $('[role=alert]')
  const submit = $('#submit')
  const cancel = $('#cancel')
  const label = $('#submit span')
  const shortcut = $('#shortcut')
  const buttons = [submit, cancel, shortcut, $('[data-language]')]
  let installed = false
  let busy = false
  async function send(action) {
    if (busy) return
    busy = true
    alert.hidden = true
    buttons.forEach((b) => (b.disabled = true))
    const previous = label.textContent
    if (action === 'install') label.textContent = L.setupBusy
    try {
      const response = await fetch('/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({ action, lang: code, shortcut: shortcut.checked }),
      })
      const data = await response.json()
      if (!response.ok) throw Error(data.error || L.failed)
      $('#version').textContent = data.version
      const os = { windows: 'Windows', linux: 'Linux', macos: 'macOS' }
      $('#system').textContent = os[data.system] + ' · ' + (data.arch === 'aarch64' ? 'ARM64' : 'x64')
      if (action === 'close' || action === 'open') {
        $('h1').textContent = data.installed ? L.setupDone : L.setupCancelled
        $('#intro').textContent = L.setupClosed
        for (const id of ['#options', '#result', 'footer', '#locale']) $(id).hidden = true
        history.replaceState(null, '', '/')
        return
      }
      installed = data.installed
      $('#path').textContent = data.path
      $('#shortcut-row').hidden = !data.shortcut
      shortcut.checked = data.shortcut
      $('#options').hidden = installed
      $('#result').hidden = !installed
      $('code').textContent = data.command
      $('h1').textContent = installed ? L.setupDone : L.setupTitle
      $('#intro').textContent = installed ? L.setupReady : L.setupIntro
      label.textContent = installed ? L.openPanel : data.exists ? L.setupReplace : L.setupInstall
      cancel.textContent = installed ? L.close : L.cancel
      $('footer').hidden = false
    } catch (e) {
      label.textContent = previous
      alert.textContent = e instanceof TypeError || e instanceof SyntaxError ? L.setupExpired : e.message
      alert.hidden = false
    } finally {
      buttons.forEach((b) => (b.disabled = false))
      busy = false
    }
  }
  cancel.onclick = () => send('close')
  submit.onclick = () => send(installed ? 'open' : 'install')
  await send('plan')
})
