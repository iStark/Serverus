import { basicSetup } from 'codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { EditorState, Prec } from '@codemirror/state'
import { indentWithTab, undo, redo } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { html } from '@codemirror/lang-html'
import { php } from '@codemirror/lang-php'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import { json } from '@codemirror/lang-json'
import { python } from '@codemirror/lang-python'
import { sql } from '@codemirror/lang-sql'
import { markdown } from '@codemirror/lang-markdown'
import { yaml } from '@codemirror/lang-yaml'
import { oneDark } from '@codemirror/theme-one-dark'
const languages = {
  html,
  htm: html,
  svg: html,
  php,
  css,
  json,
  js: javascript,
  cjs: javascript,
  mjs: javascript,
  ts: () => javascript({ typescript: true }),
  tsx: () => javascript({ jsx: true, typescript: true }),
  jsx: () => javascript({ jsx: true }),
  py: python,
  sql,
  md: markdown,
  yaml,
  yml: yaml,
}
window.serverusCode = (field, path, L, save) => {
  const parent = document.createElement('div')
  parent.className = 'code-view'
  field.after(parent)
  const keys = [
    'Find',
    'Replace',
    'next',
    'previous',
    'all',
    'match case',
    'regexp',
    'by word',
    'replace',
    'replace all',
    'close',
  ]
  const phrases = Object.fromEntries(keys.map((k, i) => [k, L.codePhrases.split('¦')[i] ?? k]))
  const ext = path.split('.').pop().toLowerCase()
  const info = document.createElement('span')
  const tools = document.createElement('div')
  tools.className = 'code-tools'
  parent.append(tools)
  const editable = !field.readOnly
  const status = (v) => {
    const pos = v.state.selection.main.head,
      line = v.state.doc.lineAt(pos)
    info.textContent = `${ext.toUpperCase()}  ·  ${line.number}:${pos - line.from + 1}  ·  UTF-8`
  }
  const view = new EditorView({
    doc: field.value,
    parent,
    extensions: [
      basicSetup,
      EditorState.phrases.of(phrases),
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ 'aria-label': path, spellcheck: 'false' }),
      EditorState.readOnly.of(!editable),
      EditorView.editable.of(editable),
      Prec.highest(
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              if (editable) save()
              return true
            },
          },
          indentWithTab,
        ]),
      ),
      Object.hasOwn(languages, ext) ? languages[ext]() : [],
      document.documentElement.dataset.theme === 'dark' ? oneDark : [],
      EditorView.updateListener.of((u) => {
        if (u.docChanged) field.value = u.state.doc.toString()
        status(u.view)
      }),
    ],
  })
  status(view)
  tools.append(info)
  const actions = [
    [phrases.Find, openSearchPanel],
    ...(editable
      ? [
          [L.undo, undo],
          [L.redo, redo],
        ]
      : []),
  ]
  for (const [text, op] of actions) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    b.addEventListener('click', () => {
      view.focus()
      op(view)
    })
    tools.append(b)
  }
  field.hidden = true
  return () => view.destroy()
}
