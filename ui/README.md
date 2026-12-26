# Serverus UI

The browser client uses plain HTML, CSS and JavaScript. The distributed UI includes the editor bundle. Editing the panel itself requires no build step. `index.html` loads `i18n.js`, `services.js`, `commercial.js`, `workspace.js`, `ops.js`, `hosting.js`, `features.js`, `first-run.js`, `runtime.js`, `assets/editor.js`, `control.js` and `panel.js` in that order. The client calls the REST API on the same origin. See `assets/base.css` for shared colors, typography, buttons and dialogs. Panel layout lives in `panel.css`.

## Initial setup

`first-run.js` and `first-run.css` implement the owner wizard. It opens for new interactive profiles or from Settings. The wizard uses the owner-only `first-run` endpoint. In the demo use `demo/#setup` to simulate the flow in browser storage. The exported MCP configuration contains the local executable and profile paths.

## Runtime manager

`runtime.js` renders the component catalog, project settings, log viewer and certificate download. The owner panel requests the current catalog from `GET /api/v1/environments`. Local extension manifests can prefill the editor. The owner reviews the selection before creation. Keep all manifest strings escaped and preserve the revision when submitting settings. Demo mode simulates installation, saves, restoration and lifecycle operations in browser storage.

## Section directory and editor

The owner can open **All sections** and focus the search field with Ctrl+K or Cmd+K. `control.js` filters entries by role, module and available host programs. Each `assets/sections.svg` symbol has its own illustration. Set the theme variables in `control.css`. The catalog opens a built-in page or fills in the runtime form. The registry does not execute package code.

The CodeMirror sources are in [the editor directory](https://github.com/iStark/Serverus/tree/main/editor). Run `npm ci` and `node build.mjs` there to regenerate both the browser bundle and the notices in `ui/assets`. Commit both outputs. CodeMirror runs locally. A plain textarea remains available when the bundle cannot load.

## Edit locally

Use a separate test profile via `SERVERUS_HOME`. Set `SERVERUS_UI` to the absolute path of this directory before starting Serverus. Change `--green` or edit the markup and refresh the browser. Serve trusted public assets only. UI scripts can read the browser session token.

## Translate

Each UTF-8 file in `lang/` contains the same keys. English (`en.json`) is the default and supplies missing translations. The other files cover Simplified Chinese, Russian, German, French, Polish and Japanese. Use the globe menu or add `?lang=ja` to the URL. The browser remembers the choice per origin.

Add a key to every file, then use `data-i18n` for static text or `L.key` in a template after `serverusI18n.ready` resolves. Keep values as plain text without markup, angle brackets or straight double quotes. Format dates and numbers with the selected locale. Preserve API field names, resource IDs and CLI syntax. The server reads its own copy of these dictionaries at build time. UI overrides affect the browser only.

## Demo

For the simulated panel, set `data-mode="demo"` on the HTML element and load `demo.js` before `panel.js`. The demo generates sample monitoring data and simulates infrastructure actions. It never submits VM jobs or deploys public services. The demo keeps file editor changes in browser storage and records only metadata from folder uploads. It simulates databases, customer roles, subscriptions, DNS, node links and grants. File backups and Linux deployment downloads require the running executable. Use sample data and placeholder codes. The demo never executes submitted code.

The client code is available under the MIT license. See `assets/` for the separate Onest and Lucide licenses.


The Services screen uses the commerce and payments endpoints. `services.js` also renders the node summary, DNS review, Docker setup and the local assistant. A client sees Services only when the authenticated overview reports a buyer grant. The API enforces the same restriction. Keep credentials and supplier configuration outside the UI folder.

## Files, access and hardware

The workspace script handles sign-in, TOTP enrollment, local S3, mounted drives and GPU allocation. It also provides the binary transfer helpers used by the static file editor. The panel stores a session token in the current tab. Never put passwords, TOTP seeds or gateway secrets in browser storage. Render resource names as text. Use the same-origin API for every change and check access on the server.

The demo shows an enrolled account and uses sample objects. Uploads to the simulated drive and file manager record names with placeholder contents. The demo never needs an authentication code or real files.

## Isolation and IP management

The owner can open `?page=isolation` and `?page=addresses`. The two pages in `hosting.js` share the current revision from `GET /api/v1/tenancy`. Reload after a conflict. The customer dashboard reads only the quota summary in the authenticated overview. The public demo simulates changes in browser storage. Never enter private keys.

## Customer portal and applications

The dedicated HTTPS portal uses the same scripts with the portal mode set on the root element. It omits local owner instructions and only accepts a named account. The application catalog, enrollment queue, Mailcow controls and license information live in commercial.js. Keep the portal and owner API on separate listeners. Do not copy secret files into the UI directory.

The demo uses a fixed sample email for simulated requests. It never needs a mailbox password, payment token or signing key.
