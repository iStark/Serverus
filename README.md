# Serverus Local 0.22.0

Run PHP, Nginx, Apache or Node.js locally, publish a static site, update it from the browser or CLI, and give an AI assistant access to one project over MCP. The executable includes SQLite, a responsive web panel and seven languages. It runs under your OS account and binds to IPv4 loopback.

Open **All sections** in the owner panel to search for tools with Ctrl+K or Cmd+K. The [hosting checklist](BRAINY-COVERAGE.md) maps 73 reference tasks to the current controls and remaining gaps. See the [REST API](openapi.json) for the local owner endpoints.

## New in 0.22.0

- **Development environments** now support OPcache and execution time limits per PHP workspace. Choose Memcached when creating a project.
- **Domains, SFTP and FTPS** includes a virtual host editor for each Linux deployment. Review settings before applying the deployment.
- **Server diagnostics** includes an owner-only CRON scheduler. Search for CRON in **All sections**.

## Graphical installer

Choose a build for your computer. Each wizard includes the panel and opens locally in a browser window. You can install for the current account, add a shortcut and open the panel without using a terminal.

| System | Installer | Open |
| --- | --- | --- |
| Windows x64 | [EXE](https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/Serverus-Setup-Windows-x64.exe) | Serverus-Setup-Windows-x64.exe |
| macOS | [Apple Silicon](https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/Serverus-Setup-macOS-arm64.zip) · [Intel](https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/Serverus-Setup-macOS-x64.zip) | Unzip and open Serverus Setup.app |
| Linux desktop | [x64](https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/Serverus-Setup-Linux-x64.tar.gz) · [ARM64](https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/Serverus-Setup-Linux-arm64.tar.gz) | Extract and run ServerusSetup |

Preview builds lack a publisher signature and Apple notarization. Your OS may block a download. Linux ARM64 and both macOS builds still need testing on target hardware. Review the [SHA-256 checksums](releases/SHA256SUMS.txt) before running downloaded files.

## Install from a terminal

**Windows x64, PowerShell**

```powershell
irm https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/install.ps1 | iex
```

**Linux or macOS**

```sh
curl -fsSL https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/install.sh | sh
```

Inspect the [PowerShell](releases/install.ps1) or [shell](releases/install.sh) script first. These commands execute code from this repository. Each script selects a build, verifies the archive against the embedded SHA-256 digest and runs `serverus install`. Unix hosts need curl, tar, gzip and sha256sum or shasum. No package manager, Docker daemon or root account is needed for the panel.

The command prints the installed path and launch command. It leaves shell profiles and PATH unchanged. On Windows, run `& "$env:LOCALAPPDATA\Programs\Serverus\serverus.exe" desktop`. On Linux and macOS, use `~/.local/bin/serverus desktop` or `~/.local/bin/serverus serve --no-open` on a headless server. Forward port 8787 through SSH to use a remote panel. Keep its private login URL to yourself.

For a Linux node with an active systemd user session, use `curl -fsSL https://raw.githubusercontent.com/iStark/Serverus/v0.22.0/releases/install.sh | sh -s -- --agent` to install and start the user service. Link the node separately from **Nodes**.

### Installation options

- From an extracted archive, use `serverus install --gui` to open the wizard or `serverus install --dry-run` to print the destination. Use `--prefix DIRECTORY` for a separate installation without shortcuts. Use `--start` to launch the desktop panel after installation.
- Quit Serverus before reinstalling. The installer stores a `.serverus-install.sha256` receipt beside the binary. It refuses to overwrite an unrelated file. Project data, accounts and settings remain in the current profile.
- To remove an installation, first stop the panel and any user service. Remove only its binary, receipt and any shortcut you installed. The shortcuts are the Start menu entry on Windows, `~/Applications/Serverus.app` on macOS and the `applications/serverus.desktop` entry plus `icons/hicolor/scalable/apps/serverus.svg` under the Linux user data directory. Keep the profile to retain sites and configuration.

## First launch

Start the installed panel and open the owner page. A new interactive profile opens the setup wizard. Existing installations and projects started with `serverus up` keep their current settings. To run setup later, open **Settings → Set up Serverus**.

1. Choose [Local, Server, Hosting, Provider or Node](#choose-an-edition). Setup previews which modules will be enabled or disabled.
2. Select optional packages. Local and Hosting can prepare PHP, Nginx and Apache. Docker is optional in every preset except Node. Leaving the boxes empty skips downloads. Windows checks pinned runtime archives and uses WinGet for Docker Desktop. macOS requires Homebrew. Linux uses APT or DNF when available. Package availability depends on the configured repositories. System commands can request administrative access, install dependencies and start network services. Review them before confirming. Desktop Linux can use pkexec. A headless session needs sufficient privileges for the displayed commands. Manual installation is also supported.
3. Choose an MCP project or disable the connector. Confirm the settings. Download `serverus-mcp.json` or copy it to a local MCP client on this computer. The configuration contains absolute paths and the panel port. It includes no session credentials. The connector can read the specified project and create it if missing. Allow updates only if the assistant should also edit or replace the site and control its state. Keep the panel running.
4. For Node, issue a private code and connect from **Nodes** on the controlling panel via the existing SSH or loopback forwarding options. Changing the preset does not revoke previous node connections.

With the panel running under the same OS account, `serverus configure` prints the current profile, available roles, package plans and MCP transport. Use the full path to the executable if needed. These are separate examples.

```sh
serverus configure --role local --project studio --install php,nginx
serverus configure --role hosting --project client-site
serverus configure --role provider --no-mcp
serverus configure --role node --enroll
```

The CLI applies the selected role immediately. The optional `--install` flag authorizes installation of the listed packages. The CLI enables MCP by default for all roles except Node. Pass `--project NAME --allow-update` for a connector with update rights. With `--enroll` the command prints a private agent key once and preserves any existing grant. Keep terminal output private. If setup fails, retry from Settings. System packages already installed remain on disk.

## Portable quick start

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

## Desktop and browser sign-in

Start the panel with `.\serverus.exe desktop` on Windows or `./serverus desktop` on Linux and macOS. Start from a stopped panel to enable the tray. On Windows this opens an Edge app window if available. Click the tray icon to reopen the panel or right-click it to exit. Linux and macOS use the default browser and an optional tray helper. The helper needs Python 3 with pystray, Pillow and a compatible graphical session. If the tray is unavailable, use the browser and stop the process with Ctrl+C.

1. Open the private link from the executable. Named members can use their own invitation. Temporary site links cannot enroll.
2. Open **Security** and choose **Configure**. Enter the secret manually in a trusted authenticator using [TOTP](https://www.rfc-editor.org/rfc/rfc6238) with SHA-1, six digits and a 30-second period. Keep the secret private.
3. Choose a unique lowercase login and a password of at least 12 characters and at most 256 UTF-8 bytes. Enter the current code within ten minutes. Retry with a new secret if enrollment fails.
4. Save the normal panel URL. Enrollment revokes that account's link. The browser session lasts up to eight hours and ends on logout or server restart. Wait for a fresh code before signing in again. The API accepts each time step once per account.

While the panel is running, `serverus login` prints the current address. If the owner loses access, run `serverus reset-login LOGIN` from the same OS account and profile, then run `serverus login` to get a new setup link. Removing and inviting a member again resets that member's access. Recheck the new role and buyer grant.

**Protect the OS account.** The session file continues to authorize owner CLI and MCP operations. The database contains password hashes, TOTP secrets and other credentials. Protect backups with the same care. This preview keeps the management interface on loopback.

## Runtime manager

Create a project with an installed PHP version, or let Windows fetch the pinned packages. Use `.\serverus.exe` in place of `serverus` in an extracted Windows archive.

```sh
serverus create shop --php 8.4 --nginx --mysql --redis
```

The web server and PHP run natively by default. Databases, Redis and Memcached require a running local Docker engine. Omit the service flags for a native site without Docker. Add `--docker` to put the web stack in containers as well. If the panel is closed, this command starts it in the foreground. With a running panel, the command uses its owner session.

Open the HTTP URL or the HTTPS URL such as `https://shop.localhost:49152/`. The high port and self-signed certificate change after restart. Serverus leaves the OS trust store unchanged. A browser can show a certificate warning. Use the certificate button to save the public PEM for a local client.

In **Dev servers → Runtime manager**, inspect components and installation commands. You can also use the following examples while the panel is running.

```sh
serverus runtime list
serverus runtime install php83
serverus runtime install redis --docker
serverus create blog --php 8.3 --apache --extensions curl,mbstring --autostart
serverus create api --node
serverus runtime status shop
serverus runtime config shop > shop.json
serverus runtime config shop --file shop.json
serverus runtime restart shop
serverus runtime logs shop
serverus runtime restore shop
serverus runtime stop shop
serverus runtime start shop
```

Save the settings file as UTF-8. Edit `php`, `engine`, `extensions`, `memoryMb`, `uploadMb`, `executionSeconds`, `opcache`, `opcacheMb`, `displayErrors` and `autostart` using the settings button or JSON. The editor checks the revision before saving, retains one previous configuration and tries a replacement before switching a running site. Stop a project with databases before changing its engine. The journal keeps up to 32 KiB of process output and HTTPS request events in memory. The UI refreshes it every two seconds. The HTTPS gateway buffers up to 32 MiB per request and 64 MiB per response. Use HTTP for larger development transfers.

The PHP selector supports 8.3, 8.4 and 8.5. Override detection with `SERVERUS_PHP_83`, `SERVERUS_PHP_84`, `SERVERUS_PHP_85` or set `SERVERUS_NODE` to an absolute executable path. Native PHP checks that the requested extensions load successfully. Container PHP can use modules present in its image. Docker reuses local images by tag.

For a local PHP site with both caches, start the Docker engine and run the following command.

```sh
serverus create cachelab --php 8.4 --nginx --opcache --opcache-mb 64 --execution-seconds 45 --memcached
```

[OPcache](https://www.php.net/manual/en/opcache.configuration.php) is off by default for local workspaces. When enabled, Serverus requests 32–256 MiB and checks file timestamps on each request. Restart the workspace after rapid edits that preserve timestamps. Native PHP must provide [the extension](https://www.php.net/manual/en/opcache.installation.php). Use 1–600 seconds for PHP execution time. MCP runtime creation accepts `opcache`, `opcache_mb`, `execution_seconds` and `services` with `--allow-runtime`.

Choose service flags at creation. Use `--mysql`, `--mariadb`, `--postgres`, `--redis` and `--memcached`. The site process receives the private connection file path in `SERVERUS_SERVICES`. Use each record's `address` on the host or `internal` on the Docker network. Keep `services.json` private. Stopping a project stops its managed services but retains containers, networks and volumes. Archive keeps these resources too. Back up the data separately.

[Memcached](https://docs.memcached.org/serverguide/configuring/) is an ephemeral TCP cache with 64 MiB for items, UDP disabled and no password. Only use it on a trusted development machine. Other local users may reach the published port. Read its dynamic loopback address from the private file or use `memcached:11211` in the workspace network. Stopping the container clears the cache. Use a client library in your application. This option does not install a PHP client extension.

### Virtual hosts and automatic HTTPS

Open a domain and choose **Virtual host**. The document root is relative to the SFTP user's `public` directory. Choose `/`, `/public` or `/web`, upload files to that directory, select index priority and decide whether missing paths go to `index.php` or return 404. The editor generates Nginx and PHP-FPM settings including version, memory, upload size, execution time and OPcache. PHP memory is capped by the effective container ceiling. Leave headroom for FPM workers, temporary uploads and cache memory. Custom profiles disable per-directory PHP INI overrides. Reset the profile to return to the original deployment template.

Choose Let's Encrypt for a public domain with DNS and ports 80 and 443 ready, or the [Caddy internal issuer](https://caddyserver.com/docs/caddyfile/directives/tls) for a private environment. Distribute only the public CA certificate to trusted clients. The origin checker also needs that trust chain. Review and apply the new deployment digest on Linux. Caddy handles issuance and renewal while the edge is running. Preserve its data volume. A saved profile or a scheduled TLS check alone does not issue a certificate.

### Scheduled tasks

Open **Server diagnostics** and select **New job**. Use five numeric UTC fields for minute, hour, day of month, month and day of week. Ranges, lists and steps are supported. Sunday is 0 or 7. When both day fields are restricted, either can match. For example, `0 3 * * 1-5` runs at 03:00 UTC on weekdays.

- Local backups share the seven-copy retention pool with other static site backups. Enable snapshots first.
- Integrity checks compare the local static site to its saved reference checksums. Create the baseline in the site's file integrity controls.
- TLS checks inspect a linked domain's origin using OpenSSL. They preserve the independent daily check setting.

Jobs begin on the next matching minute while the agent runs. Missed minutes are skipped. The owner can edit a schedule, pause it, run a test while paused, inspect the last 20 runs or delete it. A profile holds up to 128 jobs. Site reassignment removes its jobs and history. Scheduled actions do not run user-supplied shell commands or back up live SFTP volumes.

### Add a runtime preset

Create `extensions/storefront/serverus.json` under `SERVERUS_HOME` and refresh the component catalog. Each folder supplies one declarative template. The example opens a prefilled form, and you still choose the name and confirm creation.

```json
{
  "schema": 1,
  "title": { "en": "Storefront", "de": "Onlineshop" },
  "edition": "local",
  "runtime": "nginx-php",
  "config": { "php": "8.4", "engine": "native", "extensions": ["pdo_mysql"] },
  "services": ["mysql", "redis"]
}
```

Use a lowercase project slug for the folder and provide an English title. Optional translations use panel language codes. The catalog reads up to 256 entries and accepts manifests up to 16 KiB. Invalid entries are skipped. The edition field uses the existing local, server or provider preview policy. Presets can combine the built-in tools and settings. The format excludes scripts, custom executable paths, container tags and package sources.

## Run a development server

In the owner panel, open **Dev servers → New server**. Select a configuration, give it a name and choose **Create and start**. Open the local URL and use the folder button to edit the generated `public` directory. Reload the page to see your changes. A native web server can run without Docker.

To run the bundled PHP example in the foreground on Windows, use PowerShell in the extracted folder.

```powershell
.\serverus.exe dev .\example-php --runtime nginx-php
```

On Linux or macOS use `./serverus dev ./example-php --runtime nginx-php`. Use the URL printed in your terminal. Press Ctrl+C to stop the server. To use your own project, replace `example-php` with your public directory. The optional `--port 8080` sets a fixed local port. By default Serverus picks a free one. A standalone `dev` process runs independently of the panel.

| Preset | Server |
| --- | --- |
| `php` | PHP development server |
| `node` | Node.js serving `server.cjs` with `HOST` and `PORT` |
| `nginx` or `apache` | Static files only |
| `nginx-php` or `apache-php` | Nginx or Apache in front of the PHP development server |

**Windows x64** downloads missing components on first start. The catalog pins [PHP for Windows](https://www.php.net/downloads.php?os=windows), [Nginx for Windows](https://nginx.org/en/download.html) and the [Apache Lounge Windows build](https://www.apachelounge.com/download/). Serverus uses the system `curl.exe` and `tar.exe`, checks the SHA-256 digest before extraction and caches each version under `packages` in the Serverus data directory. No system service is installed. A working Visual C++ runtime is required. If a pinned archive is unavailable, you can specify your own installed executable.

**Linux and macOS** use installed tools. Use the wizard or install PHP CLI, Nginx or Apache with the required modules for your chosen preset. On all platforms, override detection with absolute executable paths in `SERVERUS_PHP`, `SERVERUS_NGINX` and `SERVERUS_APACHE` before launch.

**Development use only.** Use trusted projects with a dedicated public directory. Native PHP runs under your OS account with `-n` and validated settings. Native applications have your OS permissions. Keep secrets out of the web root. Anyone on this computer can request a local site. The owner API creates workspaces under `workspaces/<name>/public`. Client links and static uploads have no runtime access. Only grant MCP runtime access for trusted code.

Stopping a server keeps its files. Use Archive on a stopped project to move its whole folder under `archive`. Closing the panel stops the dev servers it manages. Enable autostart per workspace to start it with the panel. Back up `workspaces` and `archive` separately from the SQLite database.

## Publish a committed static site from Git

Install Git and start the panel. Open **Git repositories** or run these commands from a trusted repository in a second terminal. The first command publishes a new site. Use a unique name.

```sh
serverus git link studio . --auto
serverus git list
serverus git pause studio
serverus git sync studio
serverus git resume studio
serverus git unlink studio
```

An explicit `--branch main --directory public` selects the branch and directory. Without these flags Serverus uses the current local branch or remote `main` and looks for a committed `index.html` in `dist`, `public`, `build` and the repository root in order. The API accepts absolute local repository paths and public HTTPS URLs on GitHub, GitLab, Bitbucket and Codeberg. Review public build output before enabling publication. Use small trusted repositories. A shallow fetch can require substantially more storage than the published files.

Only committed, allowlisted browser assets are published, up to 1,000 files and 16 MiB. Hidden paths, arbitrary JSON, PHP source and dependency directories are excluded. Serverus runs no build scripts, does not discover unrelated repositories on disk and does not push edits back to Git. Build the site separately and commit the artifacts. The panel checks linked automatic sites every 60 seconds while running. Set `SERVERUS_GIT_INTERVAL` in seconds from 5 to 86,400 to change this. A manual edit or a rollback blocks automatic replacement. Review the current revision before authorizing a replacement with `serverus git sync studio --revision N`. Unlinking preserves the deployed files.

## Edit a static site

**Files** includes the offline CodeMirror editor with syntax highlighting, find and replace, undo and Ctrl+S or Cmd+S. The owner can also select `dev:NAME` to edit existing UTF-8 text files in the public directory of a managed workspace up to 512 KiB. Saving checks the original content digest. Runtime files can contain executable code. Give access only to trusted operators.

### Website rules

Choose a local static site in **All sections → Website rules**. Configure HTTPS redirection, path redirects such as `old.html -> new.html`, a custom 404 file or a blocked site. One protected path can be a file, directory or `/`. Set a username and a password of 12 to 256 bytes. Protected requests use HTTPS. A blank password keeps the existing hash. Clearing the directory removes protection. These rules apply to the embedded HTTP and HTTPS listeners only. They are separate from file backups, Git, workspace servers, SFTP and external Linux deployments. Customer file access is independent of visitor passwords.

**Traffic report** displays requests, body bytes, HTTP errors (4xx and 5xx), conditional hits (304) and HTTPS requests. Select a metric and switch between 24 hours and 7, 30 or 90 calendar days. Hover over a bar or focus it with the keyboard for its UTC value. Download **CSV** for the selected site and period. The current bucket is incomplete. An empty bucket means there were no recorded responses. The embedded listener counts accepted site requests including redirects and denied responses. This is separate from the lifetime file delivery counters. The report excludes external servers, unknown hosts, invalid paths, protocol overhead and requests answered by a browser cache. Serverus stores hourly totals for up to 90 UTC dates without individual visits. For JSON use `GET /api/v1/reports/{name}/{days}` with 1, 7, 30 or 90.

**Site console** is a read-only prompt for the selected release. Use `ls`, `cd assets`, `pwd`, `cat main.css`, `wc main.css`, `sha256 main.css`, `help` and `exit`. Commands operate on the published file snapshot, including files with visitor passwords. Only the owner can open the console. It cannot run OS commands or access the host filesystem. Each site has one session for up to ten minutes or 100 commands. Opening another session supersedes the first. Commands require the original login and release. The event log contains command names or a denial marker. Close the session when done. Text output is limited to 64 KiB.

**ModSecurity** prepares a configuration snippet for a separate Apache virtual host. Start with detection only. Review any exclusions against your installed [OWASP Core Rule Set](https://coreruleset.org/docs/2-how-crs-works/2-3-false-positives-and-tuning/). Enter at most 32 distinct six-digit IDs in the range 900000 through 999999. Save the draft, download the file, and include it inside the intended VirtualHost after loading CRS. Run Apache configuration validation and test the policy on a staging host before reloading. The panel does not install rules, edit the live configuration, or protect its embedded listener with ModSecurity. See the [ModSecurity 2 reference](https://github.com/owasp-modsecurity/ModSecurity/wiki/Reference-Manual-%28v2.x%29).

Save a SHA-256 baseline after reviewing the deployed files. Subsequent comparisons list changed paths. The optional [ClamAV scanner](https://docs.clamav.net/manual/Usage/ClamdProtocol.html) uses a running local daemon on Unix. Set `SERVERUS_CLAMD_SOCKET` to its absolute Unix socket path before starting the panel. The scan streams one static release to the daemon, reports detections and leaves files untouched. Configure signature updates and scanner limits separately.

Run a scan on demand or every 1, 6, 24 or 168 hours while the agent is running. Enabling a schedule makes the first scan due immediately. The panel retains the latest 20 results and shows finding details for the latest scan. A failed scan leaves the site's status unverified. Review the current release and choose a detected file to deny HTTP access. A block matches one path and one SHA-256 digest. Replacing the content serves the replacement. Restoring the flagged bytes restores the denial until you unblock the file or replace the block at that path. Remove the cause in your source files and republish. Blocking cannot recall cached copies or revoke file manager access.

For public static assets, turn on gzip and choose a private browser cache lifetime from 0 to 86400 seconds. The default of 0 keeps `no-store`. Start with a short lifetime if files change under the same name. The listener compresses eligible text, JSON, XML, SVG and WebAssembly responses of at least 512 bytes when the browser accepts gzip and the result is smaller. Cache validators are specific to the actual representation. Check compressed responses, bytes saved and conditional cache hits in the site view. Protected paths, requests with Authorization and error pages skip these optimizations.


Open **Files**, select the site and edit a UTF-8 file up to 512 KiB. To create a folder, include it in the new path, for example `css/main.css`. Upload multiple files into a destination folder without overwriting existing names. Download any file, including binary assets. Copy or rename individual files, or rename a folder to move all its contents. Deleting a folder removes all descendants after confirmation. Empty folders have no separate record. Keep `index.html` at the root. Saving publishes a complete version in SQLite. It leaves the original source folder alone. If someone deployed a newer version, copy your draft before refreshing and apply it to the latest file.

Open the site card for its HTTP and HTTPS addresses. The HTTPS address uses `<site>.localhost` and a local port. Serverus issues a self-signed certificate for this listener, keeps the private key in memory and leaves the system trust store unchanged. Expect a browser warning. Use **Download certificate** to verify this site with a client such as curl. Replace the port below with the HTTPS port on the studio card.

```sh
curl --cacert studio.localhost.pem --resolve studio.localhost:9443:127.0.0.1 https://studio.localhost:9443/
```

Refresh the address and certificate after restarting the panel. Local TLS and the editor apply to static sites only.

## Install Docker on demand

Run `serverus install-stack` to see the exact commands. To execute the plan, use `.\serverus.exe install-stack --apply` on Windows or `./serverus install-stack --apply` on Unix. The installer uses the host package manager. Review the commands and use the necessary OS privileges. Changes can outlive a failed installation.

- Windows uses WinGet to install Docker Desktop. macOS uses the [Homebrew cask](https://formulae.brew.sh/cask/docker-desktop). Complete any prompts and start Docker Desktop separately.
- On [Ubuntu](https://docs.docker.com/engine/install/ubuntu/) and [Debian](https://docs.docker.com/engine/install/debian/) configure the official Docker apt repository first. With administrator privileges and systemd, the installer requests Docker Engine, Compose, Buildx, curl, rclone and CA certificates, enables the engine and checks Compose. It refuses package removals. Grant the intended operator access to the engine separately.

## Start a database

With Docker running locally in Linux container mode, open **Databases** as the owner. Choose MySQL 8.4, MariaDB 11.4, PostgreSQL 17 or Redis 7. Name the instance and save the connection details immediately. The panel shows the generated password once. Docker administrators can inspect the container environment. Wait for the database to finish initializing before connecting.

Each instance uses a loopback port, one CPU, up to 1 GiB RAM and its own named Docker volume. Check the address again after restarting a container. Stopping or removing the container keeps its volume. Creating another instance with the same name allocates a fresh volume. Back up the data before removing any volume in Docker.

For a running MySQL or MariaDB instance, select **phpMyAdmin** in **Databases**. The first start downloads [phpMyAdmin](https://docs.phpmyadmin.net/en/latest/setup.html#installing-using-docker) into a separate container on a per-database network. Open the loopback link on the Docker host and enter the database credentials. Stop the temporary web container under **Docker** when finished. Its network can remain attached to the database.

### Manage SQL databases

Choose **Databases → Manage** on a running Serverus MySQL 8.4, MariaDB 11.4 or PostgreSQL 17 container. The initial `app` database is protected from removal. **Create database** creates an independent logical database. Choose a name of up to 24 lowercase ASCII letters and digits beginning with a letter. The panel lists the initial database and the additional databases it created. Keep separate containers for customers who require separate server or network boundaries.

- **Tables** lists up to 1,000 columns, types and nullability. Create a table with an automatic `id` primary key and 1–32 columns. Choose text, integer, decimal, boolean or timestamp. PostgreSQL uses the `public` schema.
- **Add user** creates a unique login. Copy the generated password immediately. Read access grants SELECT. Write access adds INSERT, UPDATE and DELETE. PostgreSQL also grants sequence access and sets [default privileges](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html) for future objects created by the panel owner. Existing grants to PUBLIC and privileges assigned outside the panel are independent. Treat the initial PostgreSQL `serverus` account as an administrator.
- Change a login's access, rotate its password or revoke it with the controls beside the login. Disconnect existing sessions separately if immediate revocation is needed. **Processes** shows up to 100 connections with the current database, user, state and elapsed seconds. It omits query text.
- **Assign site** includes this database in the customer's next manual backup. Named site members see only the database name and engine. Issue login credentials separately. Disconnect the database before detaching its site, cancelling the subscription or deleting the container. Remove all panel logins and assignments before dropping a database.

### Transfer a database

**Export** downloads a native backup of up to 16 MiB. MySQL and MariaDB use SQL with table definitions and data. Triggers, routines and events are excluded. PostgreSQL uses a custom-format dump of the public schema without owners or grants. Check complex views, extensions and other external dependencies separately.

Choose **Import dump** on the matching engine and enter a fresh database name. Review the destination, file size and SHA-256 before confirming. Dumps can contain executable database instructions. Only restore trusted files and keep a separate copy. See the [PostgreSQL restore warning](https://www.postgresql.org/docs/17/app-pgrestore.html) and [MySQL noninteractive client options](https://dev.mysql.com/doc/refman/8.4/en/mysql-command-options.html). A failed import attempts to remove the new database. If cleanup fails, inspect the instance before retrying. Existing databases cannot be selected as import destinations.

## Link two panels

On the target computer start Serverus Local and open **Server nodes → Issue code** as the owner. A code is valid for one hour and covers all static sites on that panel. Share it privately only with a trusted operator. It permits listing sites, creating new ones and starting, stopping or rolling back existing ones.

For a direct connection, configure a trusted alias such as `node-eu` in the controller user's SSH configuration. Verify the host key independently and set up non-interactive key authentication. Choose **Server nodes → Connect node**. Enter a name, the SSH alias and the code. Serverus uses [OpenSSH stream forwarding](https://man.openbsd.org/ssh#W) to the target's loopback port. The local port field is ignored. The SSH server must allow this destination. Unknown host keys are rejected.

To manage your own tunnel instead, leave the alias blank and keep the following command running on the controlling computer.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:18787:127.0.0.1:8787 user@server
```

For this manual tunnel, enter a name, local port `18787` and the code. Use **View sites** to check the destination. **Copy site to node** sends the current static files once. An existing site with the same name blocks the copy. The new site remains local to the destination computer.

Disconnecting removes the connection on this computer. Revoke the code on the target to end access immediately. Issuing another code invalidates the first one. Restarting a panel clears its temporary connections and one-hour grant. For two instances on the same machine, start the second with a different `SERVERUS_HOME` and `SERVERUS_PORT`, then use that port directly. Match these variables in the corresponding CLI and MCP clients.

## Set up customers and subscriptions

1. Open **Billing → New plan**. Set a unique name, a site count, the total storage allowance in MiB and a monthly price in USD. Use zero for a free plan. Create another plan if you need different terms.
2. Open **Customers → Add organization** and choose a plan. The subscription starts immediately. The ledger records a full first calendar month, then one entry per UTC calendar month. Serverus checks hourly and catches up on startup. It skips free plans and keeps paid invoices after cancellation.
3. Publish a static site and choose **Assign site**. Each site belongs to at most one organization. The quota counts current static files across all assigned sites. An individual version still has the 16 MiB and 1,000 file limits. Deployment, edits, restore and rollback must fit the plan.
4. Choose **Add user**. Select a site and a role. Copy the private sign-in link immediately. It authorizes one named user on this computer and survives restarts until enrollment or revocation. Anyone with the link can act as that user. Open it in a separate browser profile to try the client view.

Use **Customers → Change plan** to switch an active organization to another plan. The panel checks the site's file count, storage and slot totals across the organization before committing. A rejected downgrade leaves the original plan intact. The new limits apply immediately in the panel. Redeploy the hosting stack to update container settings. A paid plan creates a charge for the current UTC month only if it has no invoice yet. Previously issued invoices and free months are preserved. There is no proration.

| Role | Site permissions |
| --- | --- |
| Viewer | See status, events and static files |
| File editor | Viewer permissions plus deploy, create, edit, rename and delete files |
| Site operator | Editor permissions plus start, stop and rollback |

Only the owner manages accounts, grants, plans, payments, backups and infrastructure. Remove the user to revoke a permanent link. Assigning or detaching a site clears any temporary client link. Detaching a site, canceling its subscription or deleting the site removes the associated users and domain settings. Canceling keeps the local sites. A saved Compose deployment runs independently and requires separate deprovisioning.

**Mark paid** records an external payment once. For hosted payment pages, configure Stripe below. The ledger is an operational record. It does not calculate tax, issue fiscal documents or suspend service for unpaid balances.

## Client portal and registration

The owner interface stays on its private listener. The client portal is disabled until you set `SERVERUS_PORTAL_HOST`. Choose a dedicated hostname, a free loopback port and a provider account with access to the profile. Test locally before directing production traffic to the portal.

1. In **Billing**, create a plan. Assign a site to an organization on that plan under **Customers**. For a new registration choose an empty site with no existing members.
2. Start the server with the portal settings. The following example uses a separate reverse proxy.

```sh
SERVERUS_PORTAL_HOST=clients.example.org SERVERUS_PORTAL_PORT=8788 ./serverus agent
```

3. Open **Client portal** in the owner panel. Apply the generated [Caddy reverse proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) configuration on the same host. Preserve Host, set X-Forwarded-Proto to https and proxy only the client port. Never forward port 8787 or the owner interface. Use one TLS terminator per public address and port.
4. Alternatively, with Caddy on PATH and ports 80 and 443 available, set `SERVERUS_PORTAL_CADDY=1` before launch. This explicitly starts a public Caddy process with the panel. Set DNS first, allow HTTP and HTTPS and persist Caddy's certificate storage. The generated configuration uses [automatic HTTPS](https://caddyserver.com/docs/automatic-https) with the Let's Encrypt production directory. Verify issuance from another machine. An existing shared hosting edge can occupy these ports.
5. Enable only the plans you want displayed. At `https://clients.example.org/` the visitor chooses **Request access**, enters a contact address and picks a plan. The request queue deduplicates addresses, limits new records and expires requests after 30 days. Put rate limiting and abuse controls at the reverse proxy before opening registration.
6. Verify the contact independently. The request does not prove email ownership. Review the site and organization carefully, choose a unique username and issue the invitation. Deliver the private URL through the verified channel. Serverus sends no email automatically.
7. The invitation expires after 24 hours or enrollment. The client sets a login, password and TOTP. The new editor can change the selected site's static files. Billing and ordering rights require a separate named operator grant. Removing the member revokes access.

The portal uses the same localized UI with a restricted route list. Browser access requires the configured HTTPS host. Local preview URLs and owner administration are hidden. The editor manages static snapshots. Public PHP, CMS and SFTP files have separate volumes.

## Application catalog

Enable Docker and open **Applications**. Choose [WordPress](https://hub.docker.com/_/wordpress) or [Joomla](https://hub.docker.com/_/joomla), enter a unique name and install. The application uses the local Docker engine with Compose, a separate MySQL 8.4 service, internal database network and persistent volumes. First start downloads the required images. Allow up to ten minutes.

For a client installation select **Customer site** instead of the default owner option. Choose an active allocation under **Customers** first. A Provider installation can bind one application per allocated site. Each stack has separate content and database volumes, a generated database password and its own Compose project. The app and MySQL each receive half the effective CPU, memory and process allowance at installation and on start. Check the combined requirements of the images and increase the hosting limits before installation if needed. Static file and byte quotas do not cover Docker volumes. The limits apply to this stack independently of other services.

Named members of that site see the app name, type and last state on their dashboard. Deployment controls and database secrets stay with the owner. To detach a site, cancel its subscription or delete it, remove the assigned CMS first, including any failed installation. Back up the volumes before removal.

Use **Open** on the host and complete the CMS administrator setup immediately. The web port binds to 127.0.0.1. Use a trusted host where other local users cannot claim the setup page. Configure the CMS site URL, TLS and reverse proxy separately before publishing. The displayed state is the last deployment result. Verify live health and patches separately.

Stopping keeps both containers. Removing a stack runs `docker compose down` without volume deletion. Record the displayed Compose project before removal and back up the content and database volumes independently. The profile stores a generated database password and Docker administrators can inspect the environment. The catalog accepts only the built-in templates.

## Mailboxes

### Stage a new mail server

Open the installation tool under **Mailboxes** to review the plan or prepare a CLI command. Preview works on any platform without downloading anything.

```sh
serverus install-mail --hostname mail.example.org
```

Applying the plan requires a dedicated Linux host and a trusted account with access to the local Docker socket and the installation directory. Review the [upstream requirements](https://docs.mailcow.email/getstarted/install/) and [Mailcow 2026-12a](https://github.com/mailcow/mailcow-dockerized/releases/tag/2026-12a) first. Use Docker Engine 28 or later, Compose with `--wait-timeout`, Git, Bash, jq, curl and OpenSSL. Allow at least 6 GiB of RAM, 7 GiB of RAM plus swap in total and 20 GiB free on the installation filesystem. Check Docker storage separately. Use an unused absolute directory below a trusted parent. The default is `/opt/serverus-mail`.

**Applying the plan starts privileged services with host firewall and Docker access.** Upstream setup contacts external services, including a network provider lookup. Use an isolated machine with a recovery channel. Confirm the network settings and keep untrusted users off this host.

```sh
serverus install-mail --hostname mail.example.org --apply
serverus install-mail --hostname mail.example.org --action status --apply
serverus install-mail --hostname mail.example.org --action stop --apply
```

The installer checks the upstream Git revision, generates private configuration, disables automatic ACME and IPv6 and verifies every published Compose port binds to `127.0.0.1`. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/). If the initial startup fails, it requests Compose teardown while preserving volumes. Inspect the installation directory after any failure. Running the installation command again starts a matching configuration. Existing unrelated directories and edited configurations are rejected. Manage subsequent customizations and upgrades through Mailcow.

Before making the installation public, change the administrator password through a trusted local connection, review firewall rules, configure TLS, domains, DNS and backups, and verify delivery. Public exposure and API credentials require separate setup. The installer has been tested with simulated Docker operations and a resolved upstream Compose configuration. Full deployment and external delivery still require validation on a dedicated host.

### Connect a running server

Use an existing [Mailcow API](https://docs.mailcow.email/manual-guides/mailcow-UI/u_e-mailcow_ui-api/) with a dedicated, IP-restricted read/write key. Provision the server and its domains before connecting. Store the following configuration in `mailcow.json` in the private profile, restricted to the service account. Use mode 0600 on Unix.

```json
{"host":"mail.example.org","key":"REPLACE_WITH_MAILCOW_KEY","domains":["example.org"]}
```

**Mailboxes** is an owner-only view of the configured domains. It uses an existing server. Install curl with HTTPS, SMTP, SMTPS and IMAPS support. Check the [Mailcow API contract](https://github.com/mailcow/mailcow-dockerized/blob/master/data/web/api/openapi.yaml) and grant only the needed endpoints. Protect the connector like an administrator password. Some read endpoints return data across the installation to the connector. Serverus filters these results before returning them to the panel.

- Create a mailbox, set or change its quota in MiB, toggle access or reset a local Mailcow password. Copy the generated password immediately. Protocol controls change SMTP, IMAP, POP3 or Sieve access individually and read back the result. To permanently delete a mailbox, back it up, disable it, remove referring aliases and type the full address. Deletion also removes messages.
- Create, edit, disable or delete a forwarding address. Choose one to 50 distinct existing mailboxes in configured domains. Check dependencies in Mailcow before deleting an alias. External targets, catch-all rules and subscription management are outside this workflow.
- **SMTP · IMAP** checks the configured host on ports 587 (STARTTLS), 465 and 993 (TLS). No sign-in or test email is sent. **Mail statistics** summarizes matching messages among the latest 100 Rspamd scans. Authenticated senders in managed domains count as outgoing. Other messages with a managed envelope recipient count as incoming. Marked, deferred and rejected counts can overlap the direction totals. Use delivery logs for final outcomes.
- **Mail queue** shows envelope details for Mailcow Postfix entries with up to 100 recipients, all in managed domains. Hold, release or retry a deferred message. Deletion requires placing a message on hold first. Each action asks for confirmation and rechecks the ID, state, time, size and addresses. A remote queue may change between the check and command. There is no bulk flush or purge. Local Postfix and Exim reports remain read-only.
- **Quarantine** shows metadata for managed recipients and reports container state when available. Review one entry at a time. Releasing a message can train the upstream spam filter as legitimate mail. The panel refuses release if the virus flag is positive or unknown. Deletion is permanent. Both actions recheck the entry before sending the command. Neither the message body nor attachments are exposed through this view.
- **Spam and filters** adjusts Rspamd thresholds and manages one Serverus Sieve postfilter. Choose a header, text to match and destination folder. The first matching rule wins. Use the local preview with sample header values, then explicitly enable the filter. Preview uses ASCII case folding and does not parse a full MIME message. An active external postfilter blocks activation. Save an empty rule list to delete the Serverus filter. The server must support `fileinto` and `mailbox`.
- **SPF · DKIM · DMARC** suggests an MX target, an MX-based SPF policy, a monitoring-only DMARC record and a public DKIM record when available. Creating a missing DKIM key changes Mailcow immediately. Review the actual mail host and all legitimate senders. Saving only adds missing records to a local zone draft, preserving existing policies. Supply an authoritative NS for a new draft. Export and review the zone separately before publishing.

The API exposes `GET /api/v1/mail`, `POST /api/v1/mail` and `POST /api/v1/mail/tools`. For example, submit `{"action":"queue"}` to the tools endpoint. Reuse an entry's exact `id` and `revision` for `{"action":"message","command":"hold","id":"…","revision":"…"}`. See [OpenAPI](openapi.json) for all operations. These routes are absent from the customer portal.

### Manage mail from the panel in 0.20.0

On a dedicated Linux host, enable Docker and open **Mailboxes → Install Mailcow on Linux**. Review the hostname, network access and system requirements. Confirm the plan to stage the stack under the private profile in `mail-stack`. Use **Refresh** to see the last job in the current agent session. The panel can start or stop this stack, check Postfix, Dovecot, Rspamd and ClamAV, and restart ClamAV. A check can fail while a service is warming up. The installation marker identifies a managed configuration and does not indicate service health. The CLI uses a separate directory by default.

1. Connect the running server using the instructions above. For public access, configure DNS, TLS and network routing independently. The panel installation keeps published ports on loopback.
2. Open **SPF · DKIM · DMARC** and select **Check public DNS**. The domain, selector and record types go to the configured resolver over HTTPS. The default is [Google Public DNS](https://developers.google.com/speed/public-dns/docs/doh/json). Set an optional `resolver` hostname in `mailcow.json` for a compatible `/resolve` endpoint. Compare the returned MX, SPF, DKIM and DMARC values with the suggestions. A different policy may be intentional. Check message authentication and delivery separately.
3. Assign an active mailbox to a named member. Their overview links to [SOGo](https://docs.mailcow.email/manual-guides/Nginx/u_e-nginx_webmail-site/) on the configured host. The member signs in with the mailbox credentials. Unassigning removes the panel link and pending requests. Revoke mailbox access separately in Mailcow.
4. Publish an active group address to accept requests from members with assigned mailboxes in that domain. Approve or decline individual requests. Members can cancel a request or leave a list with another recipient. Hiding a list preserves existing recipients. Delivery uses Mailcow aliases with up to 50 managed addresses. The panel does not moderate messages or process bounces.
5. On the matching managed stack, open mailbox settings and choose **Back up mailbox**. Keep enough free space for staging. The latest seven successful local archives per address are kept under `mail-copies`, with a 1 GiB limit per archive. Treat them as sensitive. Preserve the [Mailcow encryption keys](https://docs.mailcow.email/manual-guides/Dovecot/u_e-dovecot-mail-crypt/) and maintain independent off-host backups. Restore verifies SHA-256, then runs [Dovecot import](https://doc.dovecot.org/main/core/admin/import.html) into a unique `Serverus-…` folder for the same mailbox. Each archive can be restored once successfully. Check the folders before retrying an interrupted operation.

For automation, send `{"task":{"action":"install","host":"mail.example.org"}}` to `POST /api/v1/mail/host`. Review the preview and submit the same task with the returned top-level `digest` to execute. Poll `GET /api/v1/mail/host` for the job. Owners manage links and requests at `/api/v1/mail/lists`. Named clients use `/api/v1/mail/subscriptions` on the agent or customer portal.

### Check mail IP reputation

This optional owner tool works independently of the Mailcow connector. Configure `mail-reputation.json` in the private profile, restricted to the service account (0600 on Unix). Replace the documentation values below with your sending IPv4 address, an authorized DNS-over-HTTPS resolver, the provider's DNSBL zone and its exact listing codes.

```json
{"address":"192.0.2.10","resolver":"dns.example.org","zone":"dnsbl.example.org","codes":["127.0.0.2"]}
```

Choose a resolver with the JSON endpoint `https://<resolver>/resolve?name=...&type=A`. Check the provider's access terms and query limits. Each manual run can disclose the address and zone to the resolver in up to three queries. Serverus checks the [RFC 5782 test addresses](https://www.rfc-editor.org/rfc/rfc5782) before looking up the configured IP. Inconclusive replies produce an unknown result. A clear result applies only to that zone at that time. The profile allows one check per hour and retains 30 results. Submit `{"action":"reputation","check":false}` to `POST /api/v1/mail/tools` to read history without making a query.

## Signed extension catalog

Open **Module store → Extensions**. Choose a built-in template or a signed local package, then install, open, disable, enable, update or remove it. Installed templates prefill the runtime form for review. Removing a template keeps environments created with it. The catalog accepts declarative settings and shortcuts to supported pages. It has no remote checkout or arbitrary executable plug-ins.

A publisher can sign a manifest such as the following on an offline machine.

```json
{"kind":"serverus-extension-v1","id":"studio-web","version":1,"title":{"en":"Studio web"},"description":{"en":"PHP application with Redis"},"runtime":"nginx-php","config":{"php":"8.4"},"services":["redis"],"priceCents":0}
```

Store the trusted publisher's public key in `market.pub` in the private profile. Put the signed envelope in `market/studio-web.json`. English text is required and other interface languages are optional. The ID must match the filename. A new release increments the numeric version. For a paid package, a positive USD price in cents requires a signed grant in `market-studio-web.license` for this instance, package ID and expiry. Keep signing keys off the server. Installing or updating stores a snapshot. Enabling or opening a paid template requires a valid grant.

## Signed editions and updates

**Applications → License** shows the instance ID and the current edition grant. The public preview works without an issuer. A distributor can pin an Ed25519 verification key at build time or install the Base64 public key in `license.pub` and the signed instance grant in `license.json`. With an issuer configured, Server covers the Server preset, CMS installation and deployment. Provider also enables the Provider preset, Proxmox administration and Mailcow changes. Existing workloads are left running when a grant expires. A profile-supplied key is operator policy and can be changed by its owner. No payment is collected for editions in this preview.

Updates are opt-in. Accept the feed URL and Base64 public key from a trusted publisher independently. Put `updates.json` in the private profile. Use a dedicated update key. Never copy a private signing key to a panel.

```json
{"base":"https://updates.example.org/serverus","key":"REPLACE_WITH_BASE64_PUBLIC_KEY","automatic":false}
```

Back up the profile and executable first. Run `serverus update` to check for a newer signed version for the current OS and architecture. Run `serverus update --apply` to verify the binary digest, preserve the old executable under the reported filename and replace it. Restart the panel to load the new version. Setting `automatic` to true installs verified updates at server startup for the next launch. Keep the executable directory private and writable by the service account. To roll back, stop the panel, restore the previous executable and restore a compatible profile backup. The preview has no default live feed, OS code signature or Apple notarization.

## Local S3 storage and drive

Install [rclone with S3 server support](https://rclone.org/commands/rclone_serve_s3/) on the panel user's PATH. In **Cloud drive**, choose **Start**. Save the displayed endpoint and keys immediately. Use a local S3 client with path-style requests and region `us-east-1`. The pair grants access to every bucket on this gateway. Stopping the gateway invalidates the credentials. The next start selects a new port and issues new keys.

Select **+** to create a bucket with 3 to 48 lowercase letters, digits or internal hyphens. Choose a bucket and upload a file with an optional folder prefix. The panel supports individual transfers up to 16 MiB. Choose an unused object name. Only empty, disconnected buckets can be removed. Objects persist under `objects` in the Serverus profile. Include this directory in your backup plan. Scheduled off-machine backups use their own rclone configuration.

To mount one bucket, install the [rclone mount prerequisites](https://rclone.org/commands/rclone_mount/) for your platform. Use WinFsp on Windows or a compatible FUSE installation on Linux and macOS. Choose **Mount as drive**. Open the displayed drive letter or the `drive` directory in the profile. The mount uses streaming writes without a disk cache. Some applications require random writes. Save locally first in that case. Close files and disconnect the drive before stopping S3 or exiting Serverus.

This is a local, single-owner gateway. Keep it private. There are no separate customer keys, per-bucket quotas or replication.

## Allocate a GPU

Open **GPU hosting** on the machine with the GPU. Serverus reads NVIDIA inventory and telemetry through `nvidia-smi`. Create an organization, then assign an available card. Only the owner can assign or release a device. Named operators with a buyer grant can control their organization's assigned jobs. A reservation is exclusive within this Serverus profile. Other software on the host can still use the hardware.

For jobs, enable Docker with [NVIDIA GPU support](https://docs.docker.com/engine/containers/resource_constraints/#gpu). Preload a trusted, self-contained Linux image and use `docker image inspect --format '{{.Id}}' IMAGE` to retrieve its immutable ID. Create private `gpu.json` in the profile with a short name and the full local image ID. Restrict it to the owner, using mode 0600 on Unix.

```json
{"name":"inference","image":"sha256:REPLACE_WITH_64_HEX_DIGITS"}
```

The job runs the image's default command with the assigned UUID, two CPUs, 4 GiB RAM, a read-only root filesystem, a temporary /tmp and no container network. The panel accepts no extra command or host mounts. Use **Stop** and delete the stopped job before releasing the card or ending its subscription. This preview does not meter GPU time or provide isolation for untrusted workloads.

## Choose an edition

Open **Module store** in an owner session. Select individual modules or review the changes for a preset before confirming. The executable includes all eight modules. Changing presets keeps the profile and uses the same binary. For optional distributor grants, see [signed editions](#signed-editions-and-updates).

| Preset | Dev servers | Client access | Linux deployment | Proxmox |
| --- | --- | --- | --- | --- |
| Local | On | Off | Off | Off |
| Server | Off | On | On | Off |
| Hosting | On | On | On | Off |
| Provider | Off | On | On | On |
| Node | Off | Off | Off | Off |

All five presets enable monitoring and scheduled backups. The Node preset disables Docker management and MCP by default. The other four enable them. A new profile starts with both development servers and client access enabled, with Linux deployment and Proxmox disabled. Switching off development servers stops managed processes. Switching off client access revokes temporary links and suspends named accounts. Switching off a management module leaves deployed services and VMs running.

Open **Monitoring** to see CPU usage, RAM, network rates, disk space and uptime for the computer running this panel. CPU and network rates need two samples. Updates arrive every two seconds, with a disk refresh approximately every 15 seconds. The chart shows recent activity while the page is open.

## Back up and recover a site

Open **Backups → Download backup** and store the JSON file privately on a separate device. It contains the current static release, including binary assets. Use **Restore** to publish a new version under the same name or recover a deleted site. Changes made after opening the page block the restore until you refresh. Review the backup source before importing. The SHA-256 digest detects damage but cannot prove who made the file.

These backups exclude account settings, earlier versions, PHP workspaces, database containers, SFTP volumes and credentials. Stop Serverus and back up the entire profile separately for disaster recovery. Protect the profile like a password store.

### Move a customer's sites and linked databases

1. On the source panel open **Backups → Customer site backups**. Download one organization's JSON file and store it privately. It can contain up to 32 sites, 48 MiB in total across both releases and all dumps, and 80 MiB of JSON. The per-release limits still apply.
2. On the destination panel create an empty organization or select one with a suitable plan. Under **Customer site backups → Restore**, choose the export and review the proposed sites, SFTP keys, domains, DNS counts and database dumps. Verify the source separately. The checksum detects damage and offers no proof of origin.
3. Confirm only after reviewing the data. A conflicting site, address reservation, port, domain, DNS draft or quota aborts the entire restore. Restored sites stay stopped. Review protections and reset directory passwords before starting sites. Reissue invitations to the intended users.
4. Open **Databases → Databases awaiting restore**. Select a running instance of the same engine for each pending dump. Review the checksum and choose a new database name. Confirmation imports and associates the database with the restored site. Issue fresh database logins and update the application settings. A pending dump remains in the panel profile until successfully imported or explicitly discarded.

A site can carry up to 32 linked and pending dumps within the shared size limit. Start all linked database servers before exporting. A failed export stops the backup so it cannot silently omit an assigned database. Quiesce writes when a consistent point in time across multiple databases and site files matters. Archives with database dumps require Serverus 0.18.0 or later. This version still accepts earlier static site archives.

Each site includes its current and optional previous release, local web rules, integrity baseline, blocked paths, ModSecurity draft, domain and site-specific limits. Only DNS drafts matching the configured domain exactly travel with the site. Nothing publishes DNS or deploys a container. Usernames and roles are a reference for invitations. The archive excludes login credentials, billing, provider keys, scheduled jobs, Git links, mail, unassigned databases, CMS volumes and SFTP volume contents. Site files and database contents can still contain private data. Transfer these files over a trusted channel.

### Schedule customer backups and recovery

Open **Backups → Customer site backups** as the owner. Choose **Schedule** beside an active organization with assigned sites. Select a daily UTC hour, keep 1–30 recent local copies and optionally enter a bucket. Use the private rclone configuration below. **Back up now** adds an entry to **Customer backup history**. The download icon beside the customer exports a one-off JSON file outside that history.

Every run captures the assigned static sites and their linked or pending SQL dumps. The limits and exclusions above apply. A missing database server stops capture. No incomplete bundle is added. A local file is synced to disk before upload. If the upload fails, fix the configuration and select **Retry S3 upload** on the saved copy. New objects use `serverus/<instance>/accounts/<organization>/<id>.json` inside the bucket. Downloads and restores verify the recorded SHA-256 digest.

The local window defaults to seven without a schedule. Rotation occurs on the next saved copy and includes manual runs. Pending recovery jobs keep their source in history through rotation. S3 lifecycle rules are independent. Retain the remote object until a remote recovery has finished. The panel does not delete remote objects. If the profile or its history is lost, download the trusted JSON from storage and use the customer file import.

1. Choose **Restore** on a saved copy. Select local storage or a successful S3 upload and choose an active organization with no sites.
2. To rehearse on the source panel, enter a prefix such as `trial`. The site `shop` becomes `trial-shop`. This mode omits domains, SFTP details, site-specific hosting limits and DNS drafts. Leave the prefix empty to keep the original names and settings. Existing names cannot be overwritten.
3. Leave the date empty for immediate recovery or choose one local date and time within the next 30 days. Review the proposed names, settings and SQL dumps before confirming. You can cancel a pending restore from **Restore jobs**.
4. Keep the agent running. When restarted, it catches up once per overdue daily rule and processes overdue restores. Disabling scheduled backups pauses both. Each restore rechecks the approved archive, plan, limits and conflicts. A failed job needs a fresh review. Refresh the page to see the result.
5. Restored sites stay stopped. Import pending databases separately, issue new credentials, verify the files and start the sites when ready. Backup archives contain private data and are not encrypted by Serverus. Restrict access to local storage and the bucket.

The [API](openapi.json) exposes these controls at `GET` and `POST /account-archives`. The owner submits the same restore destination twice, first for review and then with the returned digest.

### Schedule local and S3 copies of individual sites

In **Backups**, select a static site and choose **Back up now** or set a daily UTC hour. Keep the bucket field empty for local storage only. Leave Serverus running for scheduled jobs. On restart it catches up once per overdue rule. **Stop schedule** removes the rule. Disabling scheduled backups in the module store preserves the rules and pauses execution.

The profile keeps the seven latest runs per site in `backups/`, including manual runs from this section. S3 retention is independent. Configure the bucket lifecycle separately. The panel only lists retained runs. A failed transfer can leave a valid local copy. Check the history and retry an upload by starting another run.

For a second copy, install `rclone` on the service user's PATH. Create a private `rclone.conf` in the [Serverus profile](#access-and-data) with an [S3 remote](https://rclone.org/s3/) named `serverus`. For example, use the following template with settings from your provider.

```ini
[serverus]
type = s3
provider = Other
endpoint = https://storage.example.org
access_key_id = REPLACE_WITH_ACCESS_KEY
secret_access_key = REPLACE_WITH_SECRET
```

Restrict the file to the service account (mode 0600 on Unix). Use a noninteractive configuration and grant access only to the intended bucket and prefix. Enter the bucket name in the panel. Each upload gets a unique key under `serverus/<instance>/<site>/`. Download a local or S3 copy from history to check its recorded digest, then use **Restore** to publish it. Keep independent copies of the profile and recovery credentials.

## Connect to a static site over FTPS

Open **All sections → FTPS** or **Domains, SFTP & FTPS** in the owner panel. Use FTPS for files shown by the built-in static site file manager. Docker hosting keeps its PHP files in separate volumes and uses SFTP with SSH keys.

1. Enable **Client access** in the module store and create a static site. Start FTPS on an unused port, such as 2121. Review the displayed IPv4 address first. Only the owner can start the listener or issue credentials.
2. Select **New FTPS account**. Pick one site, an unused login, viewer or file editor rights, and an expiry of 1–90 days. Copy the generated password immediately. Grant editor access only to someone authorized to change published content.
3. In the FTP client select [explicit FTP over TLS](https://www.rfc-editor.org/rfc/rfc4217), passive mode and TLS session reuse for data connections. Use the displayed address and port. Compare the certificate's SHA-256 fingerprint with **Connection and certificate** over a trusted channel before sending the password. Plaintext logins, clear data transfers and active mode are disabled.
4. The FTP root is the selected site. Binary downloads, uploads, listings, directory navigation, rename and deletion operate on its current release. Empty folders exist for the session. A stored file makes its parent folders persistent. Uploads create a new revision. If another edit wins, refresh and check the file before retrying. A site must keep its root `index.html`. Each version is limited to 1,000 files and 16 MiB. Organization quotas also apply.
5. Revoke individual logins under **FTPS accounts**. Access is checked again for file operations and upload commits. Changing the customer allocation or deleting the site removes its accounts. **Stop** disconnects clients and keeps issued accounts until expiry or revocation.

FTPS starts only on request and listens on `127.0.0.1` by default. Each start creates a fresh self-signed certificate. After restarting Serverus, start FTPS again and verify the new fingerprint. To use a private network, explicitly set `SERVERUS_FTPS_BIND` to an IPv4 address assigned to the host before launching Serverus. Restrict access to trusted clients on the control port and passive TCP ports 40000–40031. Keep the owner panel private. Wildcard binds, NAT address translation, third-party certificate import and automatic FTPS startup are outside this release.

The owner API at `GET /api/v1/ftps` lists the address, listener state, certificate fingerprint and accounts. Use `POST /api/v1/ftps` for `start`, `stop`, `create` and `revoke`. See [OpenAPI](openapi.json) for the request bodies. Keep the one-time password out of logs.

## Hosting isolation and quotas

Open **Isolation and quotas** as the owner. Create a plan in Billing if needed. Use the settings button on a plan to set the current static file count allowed per organization. Zero disables this extra limit. Existing site and storage quotas still apply. The customer list shows file usage. Counts include files in current static versions and exclude retained backups. Assignment, uploads, edits, Git publication, restore and rollback must fit the plan. These checks take effect immediately.

Set the following per-site limits under the plan. The same form on a domain can restrict the values further. **Use plan limits** removes the override. A named customer sees the assigned site's policy and the organization's plan ceilings.

| Setting | Range | Application |
| --- | --- | --- |
| PHP-FPM CPU | 10 to 1600 percent | 100 percent represents one CPU |
| PHP-FPM memory | 64 to 32768 MiB | Container memory ceiling |
| PHP-FPM processes | 16 to 4096 | Container process limit |
| SFTP file size | 0 to 65536 MiB | Zero disables the extra limit on each file |
| SFTP read-only | On or off | Enforced if either the plan or the domain requires it |

Use **Replace SFTP key** with an Ed25519 public key. Review and apply the new Linux deployment to change PHP limits, mounts or access keys. The status label compares the generated [Compose configuration](https://docs.docker.com/reference/compose-file/container-spec/) to the last deployment recorded by this panel. It cannot verify current host health or an external manual deployment. Existing external services continue with their previous settings until redeployed.

Each domain has a separate SFTP container and data volume. The [OpenSSH policy](https://man.openbsd.org/sshd_config) restricts the session to internal SFTP inside the user's home, disables forwarding and uses public keys only. The optional [read-only mode](https://man.openbsd.org/sftp-server) is paired with a read-only data mount. A failed transfer can leave a partial file. A file-size cap does not enforce total disk use. Apply filesystem quotas separately. Check Docker resource support on the target host before selling capacity.

## IPv4 address pool

1. Open **IP address pool** and add an IPv4 address or aligned network from `/24` to `/32`. Import skips the network and broadcast addresses for networks larger than two addresses. The inventory holds up to 4096 entries. An overlapping range is rejected as a unit.
2. Choose a shared address for multiple customers or reserve a dedicated address for one active organization. Importing an existing dedicated address with one owner reserves it automatically. Addresses outside the pool can still be entered manually.
3. Choose **Assign IP** for an existing domain or specify the address when adding a domain. Check DNS and publish the record separately. To restrict SFTP to one interface, enable binding when adding an address already configured on the Linux deployment host. Otherwise SFTP keeps its previous published port behavior. Caddy uses its existing HTTP and HTTPS bindings.
4. Move or remove all domains using an address before releasing it. Canceling an organization clears its reservations locally. Verify that old external services, DNS records and port assignments have been retired before reusing addresses. The panel does not add or delete host network interfaces.

The [REST API](openapi.json) documents `GET /api/v1/tenancy` and the revision required for each owner update. Fetch the state again after another operator changes it.

## Export shared hosting for Linux

This optional preview generates deployment files for a separate Linux host. It uses a Caddy gateway and a separate Nginx server, PHP-FPM process pool, SFTP service and data volume per site. The PHP container reads the public files through a read-only mount and uses an internal network. Static uploads remain in SQLite. They never run as PHP.

1. Assign a site under **Customers**. Open **Domains, SFTP & FTPS → Add domain** and enter a hostname you control, the server IPv4 address, an unused SFTP port above 1023 and the customer's OpenSSH Ed25519 **public** key. Keep private keys outside Serverus.
2. Download **DNS** and apply the A records at your DNS provider. Use **Check DNS** to compare addresses returned by the local resolver. Check any AAAA records separately. DNS records alone do not identify the domain owner.
3. Download **Docker Compose**. Copy `compose.yaml` to a dedicated directory on the intended Linux host. The file is JSON, a valid YAML subset. Use a current Docker Compose plugin supporting inline config content. Review the images, public ports, resource limits and firewall rules. Pin trusted image digests before production use.
4. After confirming the deployment target, validate the configuration and bring it up. Caddy requests certificates from Let's Encrypt for the configured domains. The gateway needs public reachability on TCP ports 80 and 443. Limit the SFTP ports to authorized clients.

```sh
docker compose config -q
docker compose up -d
docker compose ps
```

5. Verify the SSH host key through a trusted channel, then connect as `client` with the customer's private key. Upload the site to `/public`. For an example domain and SFTP port, run `sftp -P 2222 client@shop.example.org`. Test the HTTPS address and back up the Docker volumes separately.

Re-export and reconcile changes on the deployment host. Removing a local domain or canceling a subscription leaves existing external services running. A new domain registration gets fresh volume identifiers. Local storage and aggregate file quotas cover SQLite sites only. Apply independent filesystem quotas, monitoring, image updates and backup policies on the Linux host before serving customers. Cloudflare A records can be applied separately. Other DNS providers and external container cleanup require manual work.

### Deploy from the Linux panel

On the target Linux host, enable **Docker** and Linux deployment under **Module store**. Complete steps 1 and 2 above. Make sure the service account can access the intended local Docker engine and a recent Compose plugin. In the owner's panel open **Domains, SFTP & FTPS → Review deployment**. Review all domains, port bindings, images, DNS records and the Compose project name. **Deploy on Linux** validates and applies that configuration for the whole profile. Changes to the reviewed configuration require a fresh review.

The panel runs Compose with a startup wait. Verify DNS, certificates, SSH host keys and the external site separately. A failed run can leave running resources. Inspect them using `docker compose -p <project> ps` with the displayed name. Old services and volumes are never automatically pruned. The managed project is separate from a manual export. Plan data migration and resolve port conflicts before switching. The node bridge does not grant deployment rights. Windows and macOS can preview the configuration and export it for Linux.

## Run a persistent node

On a Linux host with a running systemd user session, extract the matching archive and run this command as the intended user.

```sh
./serverus install-agent
```

Use `./serverus install-agent --dry-run` to print the target paths without writing files. Installation copies the binary and unit, enables the service and checks that it is active. It refuses to overwrite different files. For an upgrade, stop the service and review and replace the installed files yourself. To stop and disable automatic startup, run `systemctl --user disable --now serverus-agent.service`. This leaves the profile intact.

Run `serverus agent` under the intended user account. This starts the same loopback service without opening a browser or printing the private owner link. Use `serverus login` from a second terminal under the same profile to retrieve it. On Linux the archive includes an optional systemd user unit. Install it under the intended user with the executable in `~/.local/bin` and the unit in `~/.config/systemd/user`. The unit uses `~/.local/share/Serverus` and port 8787. Run `systemctl --user daemon-reload` followed by `systemctl --user enable --now serverus-agent.service`. This starts the service with that user's systemd session.

Use **Server nodes → Persistent agent** on the target to issue a long-lived key. Connect using the SSH forward described above. The same static-site permissions apply. Both panels remember this enrollment across restarts. The controlling profile stores the outbound key in SQLite. The target stores a digest. Protect the local forwarding port and verify its destination before reconnecting. SSH setup and reconnection are managed separately.

Revoke persistent access on the target or issue a replacement key. Disconnect the stale entry on the controller. Temporary codes and persistent keys are independent. Never expose the owner panel on a public network.

## Connect Proxmox VE

Enable Proxmox in **Module store**. Install `curl` on the host. Create `proxmox.json` in the [Serverus profile](#access-and-data) with access limited to the service account (mode 0600 on Unix). Use a dedicated API token with only the required permissions.

```json
{
  "origin": "https://pve.example.org:8006",
  "token": "user@pve!serverus=REPLACE_WITH_TOKEN_SECRET"
}
```

Use an HTTPS origin without a path. To trust a private CA, place its certificate in `proxmox-ca.pem` in the same profile. Keep the token out of the web directory and source control.

Open **Virtual machines** to inspect QEMU guests. Start a stopped guest, shut down or reboot a running guest, or clone a template with a unique ID and name. A full clone consumes storage. The returned Proxmox task ID confirms submission. Check its result in Proxmox and refresh the inventory. Use Services below to assign new clones to customers. VM deletion, migration and LXC management remain external.

## Customer services and VPS orders

1. Configure Proxmox above and enable the module. Prepare a stopped QEMU template with a cloud-init drive, unique host keys at first boot, a known cloud user and suitable networking. Remove inherited passwords, secrets, customer data and custom user-data overrides. Test a clone privately.
2. Open **Services → New offer** as owner. Supply a short name, node, template ID and one-time USD price. The panel reads CPU and memory from the template. Hiding an offer stops new orders. Existing orders retain their price.
3. Create a named operator under **Customers**. In **Services → Ordering access**, grant that operator organization-wide access to orders, VM power controls and invoices. Site access alone does not grant these rights. Removing the operator removes the grant. Use a separate browser session for the customer link.
4. The buyer selects a published offer, enters an Ed25519 public key and confirms the order. The API accepts a request UUID for safe retries. Each organization can have up to ten unpaid orders. A pending order without live checkout can be canceled.
5. The owner can record a verified offline payment with **Mark paid**. This can allocate real infrastructure even if Stripe uses a test key. A verified live Stripe payment also queues provisioning. Keep the panel running. It checks work about every 15 seconds. **Refresh** in the owner order list requests an immediate provisioning check.
6. The panel rechecks the template configuration, requests the next VM ID and tracks the full clone task. It verifies the stopped guest before setting the public key. **Ready** means that Proxmox accepted the configuration. Verify network isolation, address, host key and cloud-init login on first boot. Supply the IP and cloud username separately. Buyers can start, shut down or reboot their organization's assigned guests.

If an order needs review, inspect the task and inventory in Proxmox before taking action. Ambiguous submissions are never cloned again automatically. The panel does not automatically remove resources or issue refunds on cancellation. VPS orders are separate from monthly hosting invoices.

### Stripe Checkout

Install curl. Keep the following optional files in the [private profile](#access-and-data), outside UI and project directories. Limit them to the operator (mode 0600 on Unix). Example `stripe.json` for testing:

```json
{"key":"sk_test_REPLACE_ME","live":false}
```

Under **Services**, open a [Stripe Checkout session](https://docs.stripe.com/api/checkout/sessions/create). Use **Check payment** or leave the panel running to poll the [session API](https://docs.stripe.com/api/checkout/sessions/retrieve). Only the provider response can confirm the payment. Serverus checks the session, mode, amount, USD currency and reference. A test payment leaves the balance outstanding. Live mode requires both `"live":true` and a matching live secret key. A live checkout locks manual settlement. If a link expires, request another. Do not change accounts while a session is open.

The local preview uses polling and a loopback return URL. It has no public webhook receiver, automated refunds, disputes or tax processing. Reconcile against provider records before enabling real payments. Use staging first.

### Cloudflare DNS

Example `cloudflare.json` with a token scoped to DNS access for one zone:

```json
{"zone":"REPLACE_WITH_ZONE_ID","token":"REPLACE_WITH_API_TOKEN"}
```

Open **Domains, SFTP & FTPS → Cloudflare DNS**. Review the previous IPv4 address and the requested one before confirming. The panel [lists records](https://developers.cloudflare.com/api/dns/records/methods/list/) again and rejects a stale preview. It can create or update a single DNS-only A record. Multiple or proxied A records require manual review. Use **DNS zones** for batches.

Open **DNS zones → Cloudflare** on a saved draft. The token must allow zone details, DNS reads and DNS writes for the exact zone. Review the proposed A, AAAA, CNAME, MX and TXT records before confirming a [Cloudflare batch](https://developers.cloudflare.com/dns/manage-dns-records/how-to/batch-record-changes/). Only wholly absent record sets are created. A proxy, conflicting record, partial set or incompatible TTL prevents publication. Use TTLs of 60 to 86400 seconds. The apex NS stays with the provider. Handle delegated subdomains manually. Only zones with at most 1,000 remote records are supported. The panel checks the draft and remote state again before sending and reads records back afterwards. If verification fails, inspect Cloudflare before retrying. Other writers can change records during a request. DNS propagation is separate from API verification.

### Origin certificate checks

Open **Domains, SFTP & FTPS → Origin certificates**. Install [OpenSSL 3](https://docs.openssl.org/3.0/man1/openssl-s_client/) on the panel service's PATH with a configured CA trust store. Choose **Check TLS** to verify the configured domain on its origin IPv4 address at port 443. Enable **Daily check** to repeat the check while the panel runs. A verified result shows the expiry and SHA-256 fingerprint. The warning window is 30 days. A failed result can indicate an unavailable origin, invalid chain, wrong hostname or missing tool. Named users see their own site's latest result. A check neither replaces certificates nor inspects a CDN edge. Caddy manages issuance for a deployed stack.

## DNS zones and host diagnostics

**DNS zones** manages local drafts. Add at least one NS record for `@`, use relative owner names and full DNS target names. MX values include a priority such as `10 mail.example.org`. Enter TXT values directly for SPF and DKIM. Save, inspect **BIND**, then download and validate the exported zone before publishing it on your authoritative server. The first apex NS supplies the SOA primary. Review the SOA serial against any existing zone. Changing or deleting a draft leaves live DNS untouched. Use a separate Cloudflare preview to publish changes.

### Read-only DNS replicas

1. On the primary panel create a zone draft and choose **Issue zone key**. Copy the key immediately. A key grants read access to that zone only when accompanied by a persistent agent credential.
2. On the receiving panel connect the primary as a persistent node over a trusted connection. Persistent node access also grants the normal site operations on that node. Only connect trusted administrators. Temporary node codes cannot transfer DNS data.
3. Open **DNS zones → Add replica**, choose the primary, and supply the zone name and key. The receiving panel validates the records, enforces name uniqueness and retains a read-only snapshot. Use **Sync now** for subsequent transfers. A lower serial, or a different record set with the same serial, is rejected.
4. Export the replica as BIND and validate it before publication. This workflow synchronizes Serverus drafts. Authoritative DNS updates, AXFR, IXFR, notifications and automatic failover require separate DNS infrastructure.

The primary stores a digest of the zone key. The receiving profile stores the key to pull future versions. Protect both profiles. Revoking the grant or deleting the primary draft stops new transfers. The last received copy remains available. Removing a replica or disconnecting its peer deletes the local copy. Export it first if needed.

Open **Diagnostics** in the sidebar to see the server summary, report categories, service states, network counters and processes. Each report has its own row. Enable monitoring first. Processes, load and network statistics depend on the host. Reports run fixed local commands when their tools are installed. Access can still be denied by the OS. Logs and network addresses may contain sensitive data. On Linux, supported systemd services can be started, stopped, restarted, enabled or disabled with explicit confirmation when `SERVERUS_SERVICE_CONTROL=1`. This option is off by default. Keep the owner panel private and use narrowly scoped host privileges.

## Node status and local AI

Open **Server nodes** to query connected peers concurrently through SSH aliases or existing local forwards. Offline nodes remain visible. Persistent agents from 0.6 onward with monitoring enabled can report CPU, RAM and uptime. Temporary grants only provide site and version information in this summary.

Start Ollama locally with an installed local model. In **AI assistant**, enter its model name and a question. The owner-only endpoint sends the question, OS, aggregate site counts, failed schedule count and memory and CPU totals to the [local chat endpoint](https://docs.ollama.com/api/chat) on port 11434. Use a trusted local-only Ollama configuration. Avoid secrets in prompts. Responses are plain text and cannot trigger panel actions.

## Languages

English is the default. Use the globe menu to select English (`en`), Simplified Chinese (`zh`), Russian (`ru`), German (`de`), French (`fr`), Polish (`pl`) or Japanese (`ja`). Your browser saves the choice for this origin. You can also add `?lang=fr` to the panel address before the URL fragment. Keep any access fragment private.

Set `SERVERUS_LANG` before starting the process to change the language of Serverus messages in the terminal. Use `$env:SERVERUS_LANG = 'ru'` in PowerShell or `SERVERUS_LANG=ru ./serverus` on Unix. Command names, flags and protocol fields stay the same. See [the language files](ui/lang/) and [UI development guide](ui/README.md).

## Features

- Create a static site in the HTML editor or upload a ready-to-serve directory. Include `index.html` at the root. Each version can hold up to 1,000 files and 16 MiB before Base64 encoding. Folder uploads skip dotfiles, `node_modules` and `target`. The CLI rejects symbolic links.
- Switch between two versions. Each deployment atomically replaces the whole site. Keep separate backups. The event log shows the last 50 site events.
- Use light or dark mode. The local panel is accessible on the computer running Serverus. Other devices cannot connect over the network.
- Manage eight included modules in the [module store](#choose-an-edition). Container management and remote integrations require their respective tools.
- With a local Docker Engine running Linux containers, launch `nginx:stable-alpine` or `httpd:2.4-alpine`. Docker downloads missing images on demand. Each template serves the image's own default page on a local port with limits of 1 CPU, 256 MiB RAM and 128 processes. Your uploaded sites are stored separately. Serverus manages only its own labeled containers.
- Use the [REST API](openapi.json) at `http://127.0.0.1:8787/api/v1`. Use `Authorization: Bearer <session>` for panel requests. Use `/signin` without a bearer for password and TOTP login. The `/bridge` endpoint accepts only a node code. Use the optional `X-Serverus-Lang` header to select a language for application errors.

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

`deploy_site` accepts an `html` string and an optional `assets` object mapping relative paths to UTF-8 text. By default an assistant can create a site, check its status, list its files with `list_files` and read its text with `read_file`. Treat the returned content as untrusted. Enable `--allow-update` only if the assistant may replace the whole site, edit it with `save_file` or use `site_action` to start, stop and roll it back. Pass the current `revision` to `save_file` and set `create` to true for a new file. These six static-site tools are limited to the configured project. They provide no shell or database credentials. Separate terminal or file permissions granted to an assistant still apply.

The separate `runtime` tool requires `--allow-runtime`. It supports `create`, `status`, `start`, `stop`, `restart` and `version` for the configured workspace. The `install` action can prepare catalog components across the computer, including OS package manager operations. Grant this permission only to trusted agents. The connector does not return the service file, application logs or an arbitrary command interface. Static site files and development workspaces are separate.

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

Docker management requires a running engine. The CMS, Mailcow and GPU workflows have been checked with test adapters. Production mail delivery and public certificate issuance need staging tests. The drive has been checked with Linux FUSE. WinFsp, macOS mounting and remote multi-host deployments still require testing. Test providers, deployment and recovery on staging before production.
