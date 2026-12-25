# Serverus Local 0.2.0

Run PHP, Nginx or Apache locally, publish a static site, update it from the browser or CLI, and give an AI assistant access to one project over MCP. The executable includes SQLite, a responsive web panel and seven languages. It runs under your OS account and binds to IPv4 loopback.

## Quick start

Extract the [archive for your platform](releases/). Open **serverus.exe** on Windows or run `./serverus` on Linux or macOS. If the browser stays closed, use the private sign-in link printed in the terminal.

To try a complete deployment, open a terminal in the extracted folder and run one command.

**Windows PowerShell**

```powershell
.\serverus.exe up .\example --name hello
```

**Linux and macOS**

```sh
./serverus up ./example --name hello
```

The first command starts the panel in the foreground and prints the site URL and the owner's private link. Leave the terminal open. Edit `example/index.html` and repeat the command from a second terminal to replace the site. Open its card in the panel to restore the previous version.

Press Ctrl+C in the first terminal to stop the panel and its static sites. Site ports may change at startup. Run `serverus list` to check current addresses or `serverus login` to retrieve your sign-in link. Use the full path to the executable if it is outside your PATH.

## Run a development server

In the owner panel, open **Dev servers → New server**. Select a configuration, give it a name and choose **Create and start**. Open the local URL and use the folder button to edit the generated `public` directory. Reload the page to see your changes. No Docker engine is required.

To run the bundled PHP example in the foreground on Windows, use PowerShell in the extracted folder.

```powershell
.\serverus.exe dev .\example-php --runtime nginx-php
```

On Linux or macOS use `./serverus dev ./example-php --runtime nginx-php`. Use the URL printed in your terminal. Press Ctrl+C to stop the server. To use your own project, replace `example-php` with your public directory. The optional `--port 8080` sets a fixed local port. By default Serverus picks a free one. A standalone `dev` process runs independently of the panel.

| Preset | Server |
| --- | --- |
| `php` | PHP development server |
| `nginx` or `apache` | Static files only |
| `nginx-php` or `apache-php` | Nginx or Apache in front of the PHP development server |

**Windows x64** downloads missing components on first start. The catalog pins [PHP for Windows](https://www.php.net/downloads.php?os=windows), [Nginx for Windows](https://nginx.org/en/download.html) and the [Apache Lounge Windows build](https://www.apachelounge.com/download/). Serverus uses the system `curl.exe` and `tar.exe`, checks the SHA-256 digest before extraction and caches each version under `packages` in the Serverus data directory. No system service is installed. A working Visual C++ runtime is required. If a pinned archive is unavailable, you can specify your own installed executable.

**Linux and macOS** use installed tools. Install PHP CLI, Nginx or Apache with the required modules for your chosen preset. On all platforms, override detection with absolute executable paths in `SERVERUS_PHP`, `SERVERUS_NGINX` and `SERVERUS_APACHE` before launch.

**Development use only.** Use trusted projects with a dedicated public directory. PHP runs under your OS account with `-n` and no project PHP configuration. It is not sandboxed. Keep secrets out of the web root. Anyone on this computer can request a local site. The owner API creates workspaces under `workspaces/<name>/public`. It accepts a name and preset only. Client access, MCP and static uploads cannot start a dev server or write to those folders.

Stopping a server keeps its files. Use Archive on a stopped project to move its whole folder under `archive`. Closing the panel stops the dev servers it manages. Restart them explicitly the next time you open it. Back up `workspaces` and `archive` separately from the SQLite database.

## Languages

English is the default. Use the globe menu to select English (`en`), Simplified Chinese (`zh`), Russian (`ru`), German (`de`), French (`fr`), Polish (`pl`) or Japanese (`ja`). Your browser saves the choice for this origin. You can also add `?lang=fr` to the panel address before the URL fragment. Keep any access fragment private.

Set `SERVERUS_LANG` before starting the process to change the language of Serverus messages in the terminal. Use `$env:SERVERUS_LANG = 'ru'` in PowerShell or `SERVERUS_LANG=ru ./serverus` on Unix. Command names, flags and protocol fields stay the same. See [the language files](ui/lang/) and [UI development guide](ui/README.md).

## Features

- Create a static site in the HTML editor or upload a ready-to-serve directory. Include `index.html` at the root. Each version can hold up to 1,000 files and 16 MiB before Base64 encoding. Folder uploads skip dotfiles, `node_modules` and `target`. The CLI rejects symbolic links.
- Switch between two versions. Each deployment atomically replaces the whole site. Keep separate backups. The event log shows the last 50 site events.
- Use light or dark mode. The local panel is accessible on the computer running Serverus. Other devices cannot connect over the network.
- Enable or disable dev servers, Docker, client access and MCP in Settings. All four start enabled. Disabling dev servers stops managed processes. Turning off client access revokes all client links. Containers keep running if you disable Docker management or close Serverus.
- With a local Docker Engine running Linux containers, launch `nginx:stable-alpine` or `httpd:2.4-alpine`. Docker downloads missing images on demand. Each template serves the image's own default page on a local port with limits of 1 CPU, 256 MiB RAM and 128 processes. Your uploaded sites are stored separately. Serverus manages only its own labeled containers.
- Use the [REST API](openapi.json) at `http://127.0.0.1:8787/api/v1`. Each request requires `Authorization: Bearer <session>`. Use the optional `X-Serverus-Lang` header to select a language for application errors.

## Connect an AI assistant

Start Local and open **API & MCP** in the panel. Copy the generated configuration into your MCP client or adapt [mcp.json](mcp.json). Run the client under the same OS user with the same `SERVERUS_HOME`.

```json
{
  "mcpServers": {
    "serverus": {
      "command": "E:\\Serverus\\serverus.exe",
      "args": ["mcp", "--project", "studio"]
    }
  }
}
```

Try this request in your assistant.

> Check project_status. If the project is free, create a small page titled Studio, publish it with deploy_site and return its local URL.

`deploy_site` accepts an `html` string and an optional `assets` object mapping relative paths to UTF-8 text. By default the tool can only create the site. Add `--allow-update` to permit replacement. The MCP tools expose no shell, arbitrary directory uploads or deletion. Separate terminal or file permissions granted to an assistant still apply.

## Access and data

- Static sites are accessible without authentication to other users and processes on the same computer. Upload only public build output. Static uploads do not run PHP or Node.js.
- Keep the owner link and the `session` file private. The link changes when the panel restarts. Keep port 8787 local.
- Open **Client access** in a site's card to issue a temporary link for that site. A client can replace files, start, stop and roll back the site. Test in a separate browser session. Generating a new link revokes the old one. Anyone who can read the owner's OS files could retrieve the owner token. This mode is intended for local testing.
- `serverus.db` and `session` live in `%LOCALAPPDATA%\Serverus` on Windows, `~/Library/Application Support/Serverus` on macOS and `$XDG_DATA_HOME/Serverus` (usually `~/.local/share/Serverus`) on Linux. Override the directory with `SERVERUS_HOME`. Unix requires mode 0700. Stop the program before copying the database for backup.

## Customize the interface

Set `SERVERUS_UI` before starting the panel to serve a trusted copy of [ui](ui/) from disk. Refresh the browser to see changes. The selected files can access your session token. Keep confidential files out of the directory.

```powershell
$env:SERVERUS_UI = (Resolve-Path .\ui).Path
.\serverus.exe
```

```sh
SERVERUS_UI="$PWD/ui" ./serverus
```

Unset the variable to use the embedded UI. The UI source code is available under [MIT](ui/LICENSE). Fonts and icons have separate licenses in `ui/assets`. The UI license excludes the core executable. See [third-party notices](THIRD-PARTY.txt) for core dependencies.

## Preview status

Windows x64 and Linux x64 (Ubuntu under WSL2) have had local runtime checks. Linux ARM64 and the two macOS builds are cross-compiled previews awaiting hardware tests. The binaries are unsigned and have no Apple notarization. Compare archives against [SHA256SUMS.txt](releases/SHA256SUMS.txt).

This version requires a separate Docker installation for container management. Automatic Docker installation, remote nodes, commercial hosting, VPS, GPU, S3, DNS, billing, mounted drives and native mobile or desktop clients are planned work.
