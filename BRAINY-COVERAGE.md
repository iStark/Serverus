# Hosting feature coverage in Serverus 0.22.0

This checklist tracks the 73 tasks visible in the reference [BrainyCP](https://brainycp.com/) section directory. The scope is that directory, including integrations that depend on a particular operating system. Other versions of BrainyCP may have additional functions.

**25 available, 48 partial, 0 missing.** Available means an operator can perform the listed task within the stated scope. Partial means an important operation is missing, including cases with read-only diagnostics. Missing means there is no corresponding workflow. None of these labels certifies production readiness.

The sidebar and status strip are navigation aids. Serverus provides a searchable section directory, a system dashboard, host reports and linked panels. Continuous TCP state counts, individual port indicators and a single cluster-wide dashboard remain open. Local web rules and file scans apply to the embedded listener. External Caddy deployments have a separate configuration.

## Control

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 1 | Server configuration | Partial | Settings, edition presets, service status and opt-in systemd actions. Add host provisioning, time and hostname management. |
| 2 | Host accounts | Partial | Organizations, subscription changes, site members, invitations and roles. Complete OS-level account lifecycle. |
| 3 | Host account groups | Partial | Organizations group sites and users. Add reusable resource and permission groups. |
| 4 | Host account packages | Partial | Plan changes enforce site count, static storage and file count by organization. Per-site CPU, memory, process and SFTP file ceilings apply through Compose. Add aggregate SFTP disk, mail, database and transfer quotas. |
| 5 | Manage Jail | Partial | Configure SFTP chroot access, read-only mounts and PHP container limits per domain. Two-customer SFTP isolation is tested. Add OS account and interactive shell isolation. |
| 6 | IP address manager | Available | Import an IPv4 pool, reserve, assign, bind SFTP to a configured local address and release. OS interface provisioning and IPv6 allocation remain external. |
| 7 | Update | Available | Verify a signed update feed, check the installed version, apply a verified replacement and retain a backup. Requires a configured publisher. |

## Webserver

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 8 | Install web server | Available | The runtime manager prepares Nginx or Apache with a supported native environment or Docker. |
| 9 | Install and configure PHP | Available | Choose PHP 8.3, 8.4 or 8.5, extensions, OPcache, memory, execution time and upload limits per workspace. Add Memcached as a separate optional Docker service. |
| 10 | Remove web server and PHP | Partial | Stop or archive a workspace. Add dependency-aware removal of shared runtime packages. |
| 11 | Directory password | Available | Protect one static path or the entire local site with a password over HTTPS. |
| 12 | HTTP redirect | Available | Redirect local HTTP requests to the matching HTTPS listener. |
| 13 | Site redirects | Partial | Temporary path redirects within a local site. Add permanent rules, wildcard hosts and external targets. |
| 14 | Website optimization | Available | Enable gzip, private cache expiry and variant ETags per local static site. Measure compression savings and conditional cache hits. |
| 15 | Error pages | Partial | Choose a custom local 404 file. Add configurable handling of other HTTP error codes. |
| 16 | Individual virtual host configuration | Partial | Configure the document root, index order, fallbacks, Nginx limits, PHP-FPM and TLS per domain. Apply a reviewed deployment. Automatic rollback after a failed reload remains open. |
| 17 | Configure user.ini | Partial | Set selected PHP options per workspace and domain. Add per-directory overrides and effective configuration inspection. |
| 18 | ModSecurity | Partial | Save and export an Apache VirtualHost policy with detection, blocking and numeric CRS exclusions. Tested on Linux x64 with Apache, ModSecurity 2 and OWASP CRS. Add live installation, reload and event review. |
| 19 | Sites | Available | Create, deploy, edit, stop, start, roll back and remove local sites. Linux hosting uses a separate reviewed deployment. |
| 20 | Cloudflare | Partial | Preview and update a single DNS-only A record or add missing A, AAAA, CNAME, MX and TXT sets in a reviewed batch. Add proxy settings, replacement and cache operations. |
| 21 | Banned domains | Partial | Block a single static site. Add a global domain policy covering registration and deployed virtual hosts. |

## Database

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 22 | MySQL and MariaDB management | Partial | Manage instances, databases, logins, grants, tables, sessions and logical backups. Server tuning, full backups of routines and events, and replication remain open. |
| 23 | Manage phpMyAdmin | Available | Start or reopen phpMyAdmin on loopback for a running managed MySQL or MariaDB instance. Stop it in Docker. |
| 24 | MySQL database | Available | Create and drop managed databases, create and inspect tables, grant read or write access, rotate credentials and transfer data on MySQL 8.4. |
| 25 | PostgreSQL database | Available | Manage PostgreSQL 17 databases, public schema tables, login roles, grants, rotation and custom-format dumps. |

## Mail

Mailbox operations require a configured Mailcow API with access to the selected domains. Linux x64 tests used a local HTTPS adapter, TLS fixtures, a mock DNS resolver and simulated installation commands. An isolated Dovecot Maildir test verified local backups, checksum rejection, non-destructive import and seven-copy retention. The upstream Compose model resolved to 18 services with 13 ports published on loopback. Full deployment and public mail delivery remain unverified.

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 26 | Outgoing mail service | Partial | Inspect Postfix or Exim, control supported Linux units, toggle SMTP login per Mailcow account and check TLS on 465 and STARTTLS on 587. Add relay and retry policies. |
| 27 | Incoming mail service | Partial | Stage a loopback Mailcow installation, check IMAPS, inspect Dovecot and set individual IMAP, POP3 and Sieve access. Add public inbound provisioning and TLS policy management. |
| 28 | Bulk service installation | Partial | Preview and stage pinned Mailcow from the panel or CLI on a dedicated Linux Docker host. Check prerequisites, stop, restart and request teardown on failed first startup. Validate the complete deployment, public DNS and TLS. |
| 29 | Configure mail service | Partial | Check four managed containers, manage mailbox permissions and spam thresholds in Mailcow, inspect local Postfix settings and test service TLS. Add server-wide editing, validation and reload. |
| 30 | Queue control | Available | Inspect, hold, release, retry deferred entries and confirm deletion of held messages in Mailcow Postfix for managed recipients only. Local Postfix and Exim reports remain read-only. |
| 31 | SPF control | Partial | Generate a suggested SPF policy and preserve existing policies in revisioned DNS drafts. Compare public TXT answers with the suggestion. Add sender evaluation and publication. |
| 32 | Mail accounts | Available | List, create, enable, disable and remove Mailcow accounts. Change quotas, reset local passwords and verify individual protocol settings. Assign named members, link SOGo and back up individual mailboxes on the managed stack. Removal requires a disabled, unassigned mailbox and typed confirmation. |
| 33 | Mail forwarding | Partial | Create, edit, toggle and delete Mailcow aliases to managed mailboxes. External destinations still need dedicated safeguards. |
| 34 | OpenDKIM control | Partial | Check local service state and manage supported Linux units. Generate a missing DKIM key through Mailcow and draft its public TXT record. Check published DNS answers. Add rotation and message signature tests. |
| 35 | ClamAV control | Partial | Inspect local ClamAV and Mailcow container state. Stage Mailcow with ClamAV enabled, run a scan check and restart the managed scanner. Add mail scanner configuration and signature updates. |
| 36 | SpamAssassin control | Partial | Inspect and control supported SpamAssassin units. Manage Mailcow Rspamd thresholds and review quarantined messages. Add SpamAssassin-specific configuration. |
| 37 | Mail filtering | Available | Preview, enable, edit or remove an ordered Mailcow Sieve postfilter. Match up to 12 header conditions and file the first match into Archive, Junk or INBOX. |
| 38 | Mail statistics | Partial | Show quota, usage, message counts and scoped incoming, outgoing, marked, deferred and rejected counts from the last 100 Rspamd scans. Add historical delivery and bounce data. |
| 39 | Check server in blacklists | Available | Check one configured IPv4 address against an authorized DNSBL. Validate control responses, enforce an hourly limit and keep 30 results. |
| 40 | Mailing lists | Partial | Deliver a group address to up to 50 existing managed mailboxes. Named clients request subscriptions, cancel or unsubscribe. Owners moderate membership. Message moderation, bounce handling and campaigns remain open. |

## Name Server

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 41 | Name server | Partial | Read BIND status, validate installed configuration and control discovered units. Add authoritative server deployment. |
| 42 | DNS zone management | Partial | Edit local A, AAAA, CNAME, MX, NS and TXT records, check conflicts and export BIND files. Publish missing sets through Cloudflare. Add remote import, replacement and rollback. |
| 43 | Nameservers | Partial | Manage NS records in drafts and derive SOA from the first apex NS. Add delegation and glue verification. |
| 44 | DNS cluster | Partial | Pull read-only snapshots between paired panels with separate zone keys. Validate serials, recheck records and export BIND. Add scheduled authoritative replication, notifications and failover. |

## Applications

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 45 | Application manager | Available | Install, start, stop and remove supported CMS stacks. Manage signed runtime presets and shortcuts in the module catalog. |
| 46 | CMS autoinstaller | Partial | Provision WordPress or Joomla with a database using Compose. Complete CMS setup in its browser wizard. |
| 47 | Install CMS for user | Partial | Assign WordPress or Joomla to one customer site with separate volumes, generated database credentials and container limits. Customers see the state. Finish CMS administrator setup and public routing separately. |
| 48 | File manager | Available | Browse, edit, upload, download, copy, rename and delete static site files. Managed workspaces allow edits to existing public text files. |
| 49 | SSH server | Partial | The SFTP deployment enforces public-key authentication and allows key replacement. Add separate SSH shell accounts, session audit and server policies. |
| 50 | CRON | Available | Create, edit, pause, run and remove scoped UTC jobs. View the last 20 results. Supported tasks cover local backups, file integrity and origin TLS checks. Host crontabs remain read-only and arbitrary commands are excluded. |
| 51 | FTP server | Partial | Run explicit passive FTPS for versioned static sites. Issue expiring site credentials, enforce read or edit access and quotas, check certificate fingerprints and revoke accounts. Docker domains use SFTP. Third-party certificates and persistent FTPS service configuration remain open. Plaintext FTP is intentionally disabled. |
| 52 | Web shell | Partial | Inspect a release in an owner-only read-only console with bounded sessions and command logging. Interactive OS shells and delegated customer terminals remain outside this scope. |

## Statistics

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 53 | Process manager | Partial | Inspect CPU and memory for the busiest processes. Add process details and scoped lifecycle controls. |
| 54 | TOP | Partial | Snapshot of up to 80 processes sorted by CPU and memory. Add continuous refresh, filtering and sorting. |
| 55 | Traffic usage | Partial | Show per-interface totals and rates plus file and 404 response bytes per local site. Add interval history and customer attribution. |
| 56 | Load average | Available | Display one, five and fifteen minute load averages where supported by the host. |
| 57 | Statistics processing tools | Available | Aggregate per-site HTTP and HTTPS counters by UTC hour. Retain 90 dates, chart five metrics and export CSV or JSON. Embedded static sites only. |
| 58 | Logging | Partial | Site events, runtime logs and supported service journals. Add access logs, search, retention and export. |
| 59 | Service monitoring | Partial | Show systemd unit state, startup mode and logs. Add health probes, alerting and recovery policies. |
| 60 | MySQL Processlist | Available | Choose a running MySQL or MariaDB instance to list up to 100 sessions with IDs, database names, users, state and elapsed time. SQL text is excluded. |
| 61 | Webserver status | Partial | Runtime state, service checks and configuration diagnostics. Add request, worker and connection statistics. |
| 62 | Server information | Available | Host, OS, kernel, uptime, CPU, memory, filesystems and network activity. |
| 63 | S.M.A.R.T. monitoring | Partial | Discover devices through smartctl. Add health attributes, self-tests, history and alerts. |

## SSL certificates

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 64 | Service certificates | Partial | Select public or internal Caddy issuance per domain and check origin trust and expiry manually, daily or through CRON. Add central service assignment, renewal controls and replacement. |
| 65 | User certificates | Partial | Download local public certificates and show the latest origin check to each customer. Add customer import, ACME management and external alerts. |

## Backup

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 66 | Configure backups | Partial | Schedule local and S3 backups per site or customer. Retain a configurable customer history, retry uploads and review or schedule an isolated restore of sites, settings and linked SQL dumps. Mailboxes, container volumes and development workspaces remain outside these backups. |
| 67 | Transfers between servers | Partial | Link panels or transfer customer bundles, verify local or S3 copies and stage SQL dumps for reviewed import into new databases. Add resumable transfer, external services and cutover. |

## Network

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 68 | Manage IPTables | Partial | Read supported firewall rules. Add rule changes, validation and timed rollback to prevent lockout. |
| 69 | Monitor connections | Available | Inspect current sockets using host diagnostics where available. |
| 70 | CSF Firewall | Partial | Inspect the current CSF rules. Add configuration, controlled changes and recovery. |
| 71 | Server channel speed | Partial | Report sampled receive and transmit rates. Add a controlled throughput benchmark. |

## Security

| # | Operator task | State | Scope and remaining work |
| --- | --- | --- | --- |
| 72 | Antivirus | Available | Scan local static releases on demand or on a schedule through a Unix clamd socket. Inspect history and block or unblock a detected file by path and digest. Tested with a local signature on Linux x64. External alerts and signature management remain separate. |
| 73 | Hash sum control | Available | Set a SHA-256 baseline for a local static site and report changed, added or removed files. |

## Release criteria for provider use

1. Extend the two-customer rootless container tests to separate Linux hosts. Exercise cgroup enforcement, IP routing and recovery. Include a restore of a whole customer, including permissions and secrets, in an isolated environment.
2. Stage DNS changes with a real primary and secondary. Test SMTP delivery, TLS renewal, SPF and DKIM verification, failed deliveries and spam filtering on disposable test domains.
3. Validate firewall and service changes with a recovery channel. Verify access controls, rollback and retained audit events for each privileged action.
4. Test customer self-service and delegated administration for every resource. Record the platform, service versions and evidence for each completed task before promoting a partial row.

## Related DirectAdmin workflows

The [DirectAdmin feature list](https://www.directadmin.com/features_list.php) includes reseller administration and support tickets. Serverus currently has organization owners, plans and scoped site users. Reseller delegation and a ticket queue remain open. The [Git Manager](https://docs.directadmin.com/other-hosting-services/git/index.html) also covers hosted repositories and webhook deployment. Serverus polls linked repositories for committed static assets. [Account backup and migration](https://docs.directadmin.com/directadmin/backup-restore-migration/index.html) still extends beyond the static sites, settings and linked SQL dumps handled by Serverus customer backups.
