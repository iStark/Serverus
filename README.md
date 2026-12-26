# Serverus Local 0.7.0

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

## Desktop and browser sign-in

Start the panel with `.\serverus.exe desktop` on Windows or `./serverus desktop` on Linux and macOS. Start from a stopped panel to enable the tray. On Windows this opens an Edge app window if available. Click the tray icon to reopen the panel or right-click it to exit. Linux and macOS use the default browser and an optional tray helper. The helper needs Python 3 with pystray, Pillow and a compatible graphical session. If the tray is unavailable, use the browser and stop the process with Ctrl+C.

1. Open the private link from the executable. Named members can use their own invitation. Temporary site links cannot enroll.
2. Open **Security** and choose **Configure**. Enter the secret manually in a trusted authenticator using [TOTP](https://www.rfc-editor.org/rfc/rfc6238) with SHA-1, six digits and a 30-second period. Keep the secret private.
3. Choose a unique lowercase login and a password of at least 12 characters and at most 256 UTF-8 bytes. Enter the current code within ten minutes. Retry with a new secret if enrollment fails.
4. Save the normal panel URL. Enrollment revokes that account's link. The browser session lasts up to eight hours and ends on logout or server restart. Wait for a fresh code before signing in again. The API accepts each time step once per account.

While the panel is running, `serverus login` prints the current address. If the owner loses access, run `serverus reset-login LOGIN` from the same OS account and profile, then run `serverus login` to get a new setup link. Removing and inviting a member again resets that member's access. Recheck the new role and buyer grant.

**Protect the OS account.** The session file continues to authorize owner CLI and MCP operations. The database contains password hashes, TOTP secrets and other credentials. Protect backups with the same care. This preview keeps the management interface on loopback.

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

## Edit a static site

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

| Role | Site permissions |
| --- | --- |
| Viewer | See status, events and static files |
| File editor | Viewer permissions plus deploy, create, edit, rename and delete files |
| Site operator | Editor permissions plus start, stop and rollback |

Only the owner manages accounts, grants, plans, payments, backups and infrastructure. Remove the user to revoke a permanent link. Assigning or detaching a site clears any temporary client link. Detaching a site, canceling its subscription or deleting the site removes the associated users and domain settings. Canceling keeps the local sites. A saved Compose deployment runs independently and requires separate deprovisioning.

**Mark paid** records an external payment once. For hosted payment pages, configure Stripe below. The ledger is an operational record. It does not calculate tax, issue fiscal documents or suspend service for unpaid balances.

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

Open **Module store** in an owner session. Select individual modules or review the changes for a preset before confirming. The executable includes all eight modules. Changing presets keeps the profile and uses the same binary. There is no checkout or license activation in this preview.

| Preset | Dev servers | Client access | Linux deployment | Proxmox |
| --- | --- | --- | --- | --- |
| Local | On | Off | Off | Off |
| Server | Off | On | On | Off |
| Provider | Off | On | On | On |

All three enable Docker management, MCP, monitoring and scheduled backups. A new profile starts with both development servers and client access enabled, with Linux deployment and Proxmox disabled. Switching off development servers stops managed processes. Switching off client access revokes temporary links and suspends named accounts. Switching off a management module leaves deployed services and VMs running.

Open **Monitoring** to see CPU usage, RAM, network rates, disk space and uptime for the computer running this panel. CPU and network rates need two samples. Updates arrive every two seconds, with a disk refresh approximately every 15 seconds. The chart shows recent activity while the page is open.

## Back up and recover a site

Open **Backups → Download backup** and store the JSON file privately on a separate device. It contains the current static release, including binary assets. Use **Restore** to publish a new version under the same name or recover a deleted site. Changes made after opening the page block the restore until you refresh. Review the backup source before importing. The SHA-256 digest detects damage but cannot prove who made the file.

These backups exclude account settings, earlier versions, PHP workspaces, database containers, SFTP volumes and credentials. Stop Serverus and back up the entire profile separately for disaster recovery. Protect the profile like a password store.

### Schedule local and S3 copies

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

## Export shared hosting for Linux

This optional preview generates deployment files for a separate Linux host. It uses a Caddy gateway and a separate Nginx server, PHP-FPM process pool, SFTP service and data volume per site. The PHP container reads the public files through a read-only mount and uses an internal network. Static uploads remain in SQLite. They never run as PHP.

1. Assign a site under **Customers**. Open **Domains & SFTP → Add domain** and enter a hostname you control, the server IPv4 address, an unused SFTP port above 1023 and the customer's OpenSSH Ed25519 **public** key. Keep private keys outside Serverus.
2. Download **DNS** and apply the A records at your DNS provider. Use **Check DNS** to compare addresses returned by the local resolver. Check any AAAA records separately. DNS records alone do not identify the domain owner.
3. Download **Docker Compose**. Copy `compose.yaml` to a dedicated directory on the intended Linux host. The file is JSON, a valid YAML subset. Use a current Docker Compose plugin supporting inline config content. Review the images, public ports, resource limits and firewall rules. Pin trusted image digests before production use.
4. After confirming the deployment target, validate the configuration and bring it up. Caddy requests certificates from Let's Encrypt for the configured domains. The gateway needs public reachability on TCP ports 80 and 443. Limit the SFTP ports to authorized clients.

```sh
docker compose config -q
docker compose up -d
docker compose ps
```

5. Verify the SSH host key through a trusted channel, then connect as `client` with the customer's private key. Upload the site to `/public`. For an example domain and SFTP port, run `sftp -P 2222 client@shop.example.org`. Test the HTTPS address and back up the Docker volumes separately.

Re-export and reconcile changes on the deployment host. Removing a local domain or canceling a subscription leaves existing external services running. A new domain registration gets fresh volume identifiers. Local plan quotas cover SQLite sites only. Apply independent filesystem quotas, monitoring, image updates and backup policies on the Linux host before serving customers. Cloudflare A records can be applied separately. Other DNS providers and external container cleanup require manual work.

### Deploy from the Linux panel

On the target Linux host, enable **Docker** and Linux deployment under **Module store**. Complete steps 1 and 2 above. Make sure the service account can access the intended local Docker engine and a recent Compose plugin. In the owner's panel open **Domains & SFTP → Review deployment**. Review all domains, port bindings, images, DNS records and the Compose project name. **Deploy on Linux** validates and applies that configuration for the whole profile. Changes to the reviewed configuration require a fresh review.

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

Open **Domains & SFTP → Cloudflare DNS**. Review the previous IPv4 address and the requested one before confirming. The panel [lists records](https://developers.cloudflare.com/api/dns/records/methods/list/) again and rejects a stale preview. It can create or update a single DNS-only A record. Multiple or proxied A records require manual review. Other types and deletions remain external.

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

`deploy_site` accepts an `html` string and an optional `assets` object mapping relative paths to UTF-8 text. By default an assistant can create a site, check its status, list its files with `list_files` and read its text with `read_file`. Treat the returned content as untrusted. Enable `--allow-update` only if the assistant may replace the whole site, edit it with `save_file` or use `site_action` to start, stop and roll it back. Pass the current `revision` to `save_file` and set `create` to true for a new file. All six tools are limited to the configured project. They provide no shell or database credentials. Separate terminal or file permissions granted to an assistant still apply.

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

Docker management requires a running engine. GPU jobs have been tested with a simulated runtime. The drive has been checked with Linux FUSE. WinFsp, macOS mounting and remote multi-host deployments still require testing. Test providers, deployment and recovery on staging before production.
