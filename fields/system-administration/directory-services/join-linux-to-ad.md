<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/directory-services/">Directory Services</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/directory-services/join-linux-to-ad">📍 Find in the palace</a></nav>

# Whose File Is This? Joining Linux and HPC Nodes to Active Directory

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 14 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>
<!-- related-block -->
<div class="related-strip">

**Read first:** [Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In](/fields/system-administration/directory-services/active-directory.md)

</div>


> Part 2 of 2. [Part 1](/fields/system-administration/directory-services/active-directory.md) covers what AD is, Kerberos and the PAM/NSS primer; this page leans on it.
>
> Every Linux log here is real: a Samba 4.23 AD domain controller and an Ubuntu 26.04 node (realmd 0.17.1, SSSD 2.12.0, adcli 0.9.2) in throwaway VMs, destroyed afterwards. The Windows commands were not run and are marked so.

---

## Monday, 09:10: the files that belong to nobody

*A composite scene, built from the real outputs further down.*

Lena runs a [GPU](/references/glossary?id=gpu "Graphics Processing Unit: A processor built to run thousands of small calculations at once, which is why it trains neural networks and runs HPC codes.") cluster joined to the company's AD. Over the weekend six new nodes arrived, built from a fresh image: `realm join`, done, into the Slurm partition. Monday morning, Rafael's ticket: "my job output on `/scratch` is owned by a number."

```text
# -l long listing, -n show numeric owner and group IDs instead of names.
$ ls -ln /scratch/ahmed
-rw-r--r-- 1 704401104 704400513  out-a.h5
-rw-r--r-- 1     10001     10000  out-b.h5
```

Same user, same shared file system, two owners. (Batch jobs mostly failed outright on the new nodes, since Slurm hands them UID 10001 and nobody there has it; these files came from interactive sessions.) The old nodes say `ahmed` is UID **10001**; the new ones say **704401104**. Nothing is broken on either node. They just disagree about who `ahmed` is, and a file system only stores the number.

The rest of this page is how a node gets its answer, and how to make every node give the same one.

---

## Building the domain

### Prerequisites

- [ ] Static IP on the future DC
- [ ] DNS pointed **at itself first** (not upstream). Chicken and egg, on purpose: the DC's own DNS server *is* what will host the <span class="echo" tabindex="0" data-echo="the DNS records Linux clients will query; if they return nothing, nothing downstream will work">SRV records</span> clients need, so the DC must trust itself as authoritative before anyone else can be told where to look
- [ ] NTP source reachable (the PDC Emulator becomes the domain's time source, see [FSMO roles](/fields/system-administration/directory-services/active-directory.md))
- [ ] Server OS ≥ Windows Server 2016 for modern functional levels
- [ ] Decide the **forest/domain functional level** up front: raising it later is one-way (it gates which Kerberos encryption types, replication features and trust capabilities are available)

### Install and promote (Windows Server, not run here)

```powershell
# 1. Install the role
Install-WindowsFeature AD-Domain-Services -IncludeManagementTools

# 2. Promote to first DC in a new forest
# -DomainName: DNS name of the new domain; -DomainNetbiosName: its short name;
# -InstallDns: also install DNS; -ForestMode/-DomainMode: functional levels;
# -SafeModeAdministratorPassword: the recovery-mode password. The backticks
# continue the command on the next line.
Install-ADDSForest `
  -DomainName "hpc.internal" `
  -DomainNetbiosName "HPC" `
  -InstallDns:$true `
  -ForestMode "WinThreshold" `
  -DomainMode "WinThreshold" `
  -SafeModeAdministratorPassword (ConvertTo-SecureString "DSRM-P@ss" -AsPlainText -Force)
```

> 💡 The **DSRM password** is separate from the domain admin password. It is the *local* recovery-mode credential for that one DC, used to boot into Directory Services Restore Mode if the NTDS.dit database itself is corrupted. Write it down; it is not stored anywhere retrievable.

### The same domain on Linux: Samba (what was run)

Samba can be the DC. One command builds the whole forest, here with the RFC 2307 Unix attributes in the schema from day one:

```bash
# provision: create a new AD domain on this machine. --realm: Kerberos realm;
# --domain: short domain name; --server-role=dc: act as a domain controller;
# --dns-backend=SAMBA_INTERNAL: Samba's built-in DNS; --use-rfc2307: store POSIX
# uidNumber/gidNumber; --host-ip: this server's address.
samba-tool domain provision --realm=HPC.INTERNAL --domain=HPC --server-role=dc \
  --dns-backend=SAMBA_INTERNAL --use-rfc2307 --host-ip=10.250.99.10
# Create a group with a fixed numeric GID.
samba-tool group add hpc-users --gid-number=10000
# Create a user with fixed UID and GID, login shell and home directory.
samba-tool user create ahmed --uid-number=10001 --gid-number=10000 \
  --login-shell=/bin/bash --unix-home=/home/ahmed
```

The user it made, with both identities side by side:

```text
dn: CN=ahmed,CN=Users,DC=hpc,DC=internal
objectSid: S-1-5-21-1986903944-49834945-3178213525-1104
uidNumber: 10001
gidNumber: 10000
```

The **SID** is what Windows knows him by: the domain's <span class="echo" tabindex="0" data-echo="what Windows knows a user by: the domain&#x27;s SID plus a RID">SID</span> plus a RID, `1104`. The **uidNumber** is what Linux could know him by, *if* a node chooses to read it. Hold that thought.

### What just happened internally

1. NTDS.dit created at `%SystemRoot%\NTDS` (Samba: `sam.ldb`)
2. SYSVOL share created, seeded with default GPOs (`Default Domain Policy`, `Default Domain Controllers Policy`)
3. DNS zone `hpc.internal` created and filled with **SRV records**, the part Linux clients will query:

```bash
# Verify SRV records exist: this is how any client (Linux or Windows) discovers a DC
dig SRV _ldap._tcp.hpc.internal
dig SRV _kerberos._tcp.hpc.internal
```

If those return nothing, **nothing downstream will ever work**: fix DNS before touching a single Linux box. (The real answers are in [part 1](/fields/system-administration/directory-services/active-directory.md).)

### Verification pass, before declaring victory

```powershell
# Windows DC, not run here
dcdiag /v                     # full DC health check
repadmin /replsummary         # replication health (matters once you add DC #2)
Get-ADDomainController -Filter *   # confirm DC is registered
```

On Samba, `samba-tool dbcheck` is the database check: `Checked 285 objects (0 errors)` on the fresh domain.

```bash
# From any machine, confirm Kerberos realm is answering
# nc -zv: only test that the port opens (-z), verbosely (-v). 88 = Kerberos, 389
# = LDAP.
nc -zv dc01.hpc.internal 88
nc -zv dc01.hpc.internal 389
```

---

## Joining a node

Most guides get this wrong in one of two ways: `winbind` (NTLM-era, built for Samba file-server interop, deprecated for pure Kerberos joins) or raw `pam_ldap` + `nss_ldap` (works, but reinvents caching, TTL and offline auth badly; see [where SSSD fits](/fields/system-administration/directory-services/active-directory.md)). **Use SSSD.** It is the modern standard, and `realmd` configures it for you.

```bash
# 1. Discover the domain (validates DNS + Kerberos reachability, same SRV records as above)
realm discover hpc.internal

# 2. Join (creates a computer object + keytab automatically)
# --user: the AD account used to join.
realm join --user=ahmed hpc.internal

# 3. Confirm
realm list
```

### Watch the join

`realm join -v` narrates. The real run (joined as `Administrator`, trimmed only where it repeats):

```text
 * Resolving: _ldap._tcp.hpc.internal
 * Performing LDAP DSE lookup on: 192.168.121.148
 * Performing LDAP DSE lookup on: 10.250.99.10
 * Successfully discovered: hpc.internal
 * LANG=C /usr/sbin/adcli join --verbose --domain hpc.internal --domain-realm HPC.INTERNAL --domain-controller 192.168.121.148 ...
 * Calculated computer account name from fqdn: CN01
 * Authenticated as user: Administrator@HPC.INTERNAL
 * Using GSS-SPNEGO for SASL bind
 * Looked up domain SID: S-1-5-21-1986903944-49834945-3178213525
 * Generated 120 character computer password
 * A computer account for CN01$ does not exist
 * Calculated computer account: CN=CN01,CN=Computers,DC=hpc,DC=internal
 * Encryption type [16] not permitted.
 * Encryption type [23] not permitted.
 * Encryption type [3] not permitted.
 * Encryption type [1] not permitted.
 * Created computer account: CN=CN01,CN=Computers,DC=hpc,DC=internal
 * Retrieved kvno '2' for computer account in directory: CN=CN01,CN=Computers,DC=hpc,DC=internal
 *    Added host/cn01.hpc.internal
 *    Added RestrictedKrbHost/cn01.hpc.internal
 * Discovered which keytab salt to use
 * Added the entries to the keytab: host/cn01.hpc.internal@HPC.INTERNAL: FILE:/etc/krb5.keytab
 * /usr/sbin/service sssd restart
 * Successfully enrolled machine in realm
```

That maps one-to-one onto what `realm join` does under the hood:

1. **Get a TGT** as the joining user (`Authenticated as user`). This is why you need a *human* AD account with join permission: the join itself is authenticated Kerberos, not anonymous.
2. **Create a computer object** in AD (`CN=CN01,CN=Computers,...`; on a real cluster `CN=gpu209-06,CN=Computers,DC=hpc,DC=internal`). The machine becomes a Kerberos principal of its own, `CN01$@HPC.INTERNAL` (or `gpu209-06$@HPC.INTERNAL`), with a random 120-character password nobody will ever type. Encryption types 16, 23, 3 and 1 (3DES, RC4, two DES) were refused: AES only.
3. **Write the machine keytab** at `/etc/krb5.keytab`: the node's *own* long-term Kerberos key, so the node itself can authenticate services (`sshd` with GSSAPI, [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") with Kerberos security) without a human typing a password. `klist -k` shows the entries at key version 2:

   ```text
      2 CN01$@HPC.INTERNAL
      2 host/cn01.hpc.internal@HPC.INTERNAL
      2 RestrictedKrbHost/cn01.hpc.internal@HPC.INTERNAL
   ```

4. **Write `/etc/sssd/sssd.conf`**, wiring NSS and PAM to SSSD.

The DC saw the same minute from its side. The new machine account failed twice, then worked, while `adcli` worked out which salt to use:

```text
Auth: [Kerberos KDC,ENC-TS Pre-authentication] user [(null)]\[CN01$@HPC.INTERNAL] ... status [NT_STATUS_WRONG_PASSWORD] ... remote host [ipv4:192.168.121.200:55433]
Auth: [Kerberos KDC,ENC-TS Pre-authentication] user [(null)]\[CN01$@HPC.INTERNAL] ... status [NT_STATUS_WRONG_PASSWORD] ... remote host [ipv4:192.168.121.200:37623]
Auth: [Kerberos KDC,ENC-TS Pre-authentication] user [(null)]\[CN01$@HPC.INTERNAL] ... status [NT_STATUS_OK] ... became [HPC]\[CN01$]
```

Two lines in the join log are worth a second look:

- **`192.168.121.148`.** The test DC had two network cards, a management one and the cluster one (10.250.99.10). Its DNS published both, and the join used the management address. On a cluster with a separate management network, that is a firewall ticket waiting to happen. Make the DC register only the interfaces clients should use.
- **No DNS record for the node.** Straight after the join, `dig cn01.hpc.internal` on the DC returned nothing. The machine account exists; the A and PTR records don't. Check them, because Kerberos can need them (see "it's always DNS" below).

### What realm wrote

```ini
[sssd]
# [sssd]: which domains and which SSSD services run.
domains = hpc.internal
config_file_version = 2
services = nss, pam

# One domain section: where identities and logins come from.
[domain/hpc.internal]
default_shell = /bin/bash
# Remember the password, to get a Kerberos ticket once the DC is back.
krb5_store_password_if_offline = True
# Cache credentials so users can log in while the DC is unreachable.
cache_credentials = True
krb5_realm = HPC.INTERNAL
realmd_tags = manages-system joined-with-adcli
# Identities come from AD.
id_provider = ad
# Home directory when AD gives none: %u is the user name, %d the domain.
fallback_homedir = /home/%u@%d
ad_domain = hpc.internal
# Show users as user@domain.
use_fully_qualified_names = True
# True: compute UIDs from the Windows SID; False: read uidNumber/gidNumber from
# AD.
ldap_id_mapping = True
# AD decides who may log in.
access_provider = ad
```

Three defaults decide your Monday:

| Setting | Default | What it means on a cluster |
|---|---|---|
| `use_fully_qualified_names = True` | users are `ahmed@hpc.internal` | `id ahmed` finds nothing; scripts, `sbatch` and home paths all change shape |
| `ldap_id_mapping = True` | UIDs computed from the SID | the `uidNumber` you set in AD is **ignored** |
| `access_provider = ad` | AD decides who may log in | in this run, `ahmed` was refused (below) |

---

## The UID question

Here is the same AD user on the same node, before and after one line of `sssd.conf`:

```text
# ldap_id_mapping = True (realm's default)
uid=704401104(ahmed@hpc.internal) gid=704400513(domain users@hpc.internal) groups=704400513(domain users@hpc.internal),704401103(hpc-users@hpc.internal)

# ldap_id_mapping = False (read uidNumber/gidNumber from AD)
uid=10001(ahmed@hpc.internal) gid=10000(hpc-users@hpc.internal) groups=10000(hpc-users@hpc.internal)
```

Look at the mapped number: 70440**1104**. The tail is the RID from the <span class="echo" tabindex="0" data-echo="what Windows knows a user by: the domain&#x27;s SID plus a RID">SID</span>. SSSD hashes the *domain's* SID to pick a slice of the UID space (here starting at 704400000) and adds the RID. Even the primary group changed: with mapping it is `domain users`, without it is the `gidNumber` from AD.

![One AD user, two UIDs. The same user ahmed, SID ending 1104 and uidNumber 10001, logs in on two nodes. gpu-a has ldap_id_mapping = True and computes uid 704401104 from the SID; gpu-b has ldap_id_mapping = False and reads uidNumber 10001. On the shared /scratch/ahmed, a file written on gpu-a shows owner 704401104 on gpu-b: not his. Pick one ID strategy for every node before the first join.](images/id-mapping-two-uids.svg)

*That is Lena's Monday: the new image kept realm's default, the old nodes didn't.*

> [!NOTE]
> Earlier notes said that without `ldap_id_mapping = False`, "SSSD auto-generates UIDs per-node". The mapping is not random per node: it is computed from the domain <span class="echo" tabindex="0" data-echo="what Windows knows a user by: the domain&#x27;s SID plus a RID">SID</span>, so every node with the **same** settings gets the same number. What breaks clusters is nodes with **different** settings (as above), different ID ranges, or a rebuilt domain. The test domain was built twice; the first build's SID was different, and the same user, same RID, came out as `uid=170201104` instead of `704401104`.

The minimal `sssd.conf` for an HPC compute node (RFC 2307 / POSIX attributes):

```ini
[sssd]
domains = hpc.internal
services = nss, pam

[domain/hpc.internal]
id_provider = ad
auth_provider = ad
access_provider = ad

# Critical for HPC: consistent numeric UID/GID across every node.
# With mixed settings, nodes disagree about UIDs → NFS/Weka permission chaos.
ldap_id_mapping = False
# The AD attribute that holds the UID.
ldap_user_uid_number = uidNumber
# The AD attribute that holds the GID.
ldap_user_gid_number = gidNumber

cache_credentials = True        # offline login survives a DC outage
enumerate = False               # don't bulk-cache every domain user — scale killer at HPC size
```

(Run here with `ldap_id_mapping = False` and the `uidNumber`/`gidNumber` mapping left at SSSD's defaults, which are the same attributes.)

> ⚠️ **`ldap_id_mapping = False` requires the AD schema to actually carry `uidNumber`/`gidNumber` (RFC 2307).**
> This is a legacy extension originally called "Identity Management for Unix", an add-on Microsoft shipped so AD could interoperate with Unix/Linux NSS. It is *not* present by default in a fresh AD forest; it must be deliberately schema-extended and populated per user. (Samba's `--use-rfc2307` puts it in at provision time; the test DC's schema has `uidNumber` with attributeID `1.3.6.1.1.1.1.0`.)
> If your forest was never extended this way, set `ldap_id_mapping = True` and let SSSD derive UIDs from each object's <span class="echo" tabindex="0" data-echo="what Windows knows a user by: the domain&#x27;s SID plus a RID">SID</span>, but then **every node must use the same SSSD ID-mapping algorithm/range**, or a user gets a *different* UID on different nodes → broken shared-filesystem ownership. This is the #1 cause of "my job's output files are owned by nobody" on AD-joined clusters.

A related warning from the node's SSSD log, worth knowing when you see it: with POSIX attributes requested, SSSD checked the Global Catalog and found them missing there, so it turned GC lookups off.

```text
[ad_disable_gc] POSIX attributes were requested but are not present on the server side. Global Catalog lookups will be disabled
```

---

## Who wins: local or AD

Part 1 said `files` comes first in `nsswitch.conf`, so a local account shadows an AD one. Two experiments on the joined node (with short names turned on):

```text
# Create a local user: -u UID, -M no home directory, -s login shell.
$ useradd -u 2000 -M -s /bin/bash ahmed
useradd: user 'ahmed' already exists          # exit 9
```

`useradd` asks NSS, NSS asks SSSD, and SSSD says `ahmed` exists. So you can't create the collision by accident with `useradd`. Write the line into `/etc/passwd` by hand (a config-management tool, a restored image), and the shadowing is real:

```text
# The user as NSS resolves it.
$ getent passwd ahmed
ahmed:x:2000:2000:local ahmed:/home/ahmed-local:/bin/bash
$ id ahmed
id: cannot find name for group ID 2000
uid=2000(ahmed) gid=2000(2000) groups=2000(2000),10000(hpc-users)
```

The local UID wins, and AD still adds his supplementary group. Remove the line and `getent` is back to `ahmed:*:10001:10000:ahmed:/home/ahmed:/bin/bash`.

---

## Who may log in

`id` working proves NSS. Logging in is PAM's `account` phase, and `sssctl user-checks` runs exactly that without anyone typing a password:

```text
$ sssctl user-checks ahmed -a acct          # access_provider = ad (realm's default)
pam_acct_mgmt: Permission denied

$ realm deny --all                          # writes access_provider = deny
pam_acct_mgmt: Permission denied
$ id ahmed
uid=10001(ahmed) gid=10000(hpc-users) groups=10000(hpc-users)

$ realm permit -g hpc-users                 # writes access_provider = simple, simple_allow_groups = hpc-users
pam_acct_mgmt: Success
```

Three things in that block:

- With the default `ad` access provider, `ahmed` was refused. In SSSD 2.x that provider also applies the domain's group-policy logon rights; this run didn't trace which rule said no. If a fresh join refuses everyone, look there and in `sssd_hpc.internal.log`.
- **Denied, yet `id` works.** That is the PAM/NSS split from part 1, on screen.
- `realm permit -g` is the clean way to write the group gate. It is exactly the Slurm advice below.

### Slurm

Slurm itself doesn't authenticate users: PAM and NSS do, before Slurm ever sees the job ([part 1](/fields/system-administration/directory-services/active-directory.md) covers how). What Slurm *does* care about:

- `slurmd` calls the equivalent of `getpwnam()` under the hood, so a user must resolve identically on every node (back to the UID question above).
- `MungeAuth` is independent of AD entirely; don't conflate the two. AD/SSSD gives you *who the user is* (identity and login authorization); Munge gives you *inter-node trust for Slurm's own RPC traffic between daemons*. They solve completely different problems and neither depends on the other.
- If you gate cluster access by AD group, use `access_provider = simple` in SSSD with `simple_allow_groups = hpc-users`, not a Slurm-side ACL: keep the trust boundary at the OS layer, so `ssh` itself refuses non-members before Slurm is ever involved.

### Verification pass

```bash
# Is the machine joined, and where does the config come from?
realm list                              # confirms join + config source
getent passwd ahmed                     # NSS resolution working?
id ahmed                                # UID/GID as expected, matches other nodes?
kinit ahmed && klist                    # can this node get a TGT?
sudo systemctl status sssd              # daemon healthy?
sssctl user-checks ahmed                # SSSD's own built-in diagnostic, very underused
```

The real `kinit` from the node, which also shows the default ticket lifetime and a warning worth reading:

```text
Warning: Your password will expire in 41 days on Wed Jan 13 21:55:08 2027
Default principal: ahmed@HPC.INTERNAL

Valid starting     Expires            Service principal
12/02/26 21:55:42  12/03/26 07:55:42  krbtgt/HPC.INTERNAL@HPC.INTERNAL
	renew until 12/03/26 21:55:42
```

A 10-hour ticket, renewable for a day. A job that runs longer than that and needs Kerberos (a `sec=krb5` NFS mount) needs its ticket renewed.

---

## Knowledge prerequisites (the stuff that isn't optional)

| Concept | Why you can't skip it |
|---|---|
| **DNS SRV records** | AD *is* a DNS-based service locator. No SRV records = no domain discovery, full stop. |
| **NTP / time sync** | Kerberos tickets are timestamped; >5 min skew = auth failures with misleading errors ([part 1](/fields/system-administration/directory-services/active-directory.md) shows when `kinit` hides it). |
| **LDAP DN syntax** | `CN=`, `OU=`, `DC=`: every object address, every filter, every ACL references this, inherited straight from X.500. |
| **RFC2307 schema** | The bridge between Windows SIDs and POSIX uid/gid: decide your ID-mapping strategy *before* joining 200 nodes, not after. |
| **PAM vs. NSS separation** | "Login doesn't work" is meaningless until you know whether identity resolution or authentication is failing. |
| **Kerberos realms vs. NetBIOS domains** | Realm names are UPPERCASE by convention (`HPC.INTERNAL`), domain names are not; mixing these up breaks keytabs silently. |
| **Site & Subnet topology** | Tells clients which DC is "local". Matters once you have DCs in more than one datacenter or region; a misconfigured site makes every login round-trip to a far-away DC. |

---

## Common failures and the debug playbook

### Symptom → cause → command

| Symptom | Likely cause | Diagnose with |
|---|---|---|
| `kinit: Clock skew too great` | NTP drift between node and DC | `chronyc tracking` / `ntpdate -q dc01.hpc.internal` |
| `realm discover` returns nothing | DNS not pointing at a DC, or SRV records missing | `dig SRV _kerberos._tcp.<realm>` |
| `id user` → `no such user` | SSSD not caching, or `access_provider` denying, or a *local* `files` entry shadowing it, or `use_fully_qualified_names = True` (try `id user@domain`) | `sudo sssctl user-checks <user>`, check `/var/log/sssd/sssd_<domain>.log`, check `/etc/passwd` for a colliding local entry |
| Login works, but wrong UID on this node vs. another | Inconsistent ID-mapping config across nodes | Diff `sssd.conf` across nodes; check the `ldap_id_mapping` setting matches |
| `kinit` works, `ssh` still fails | NSS is fine but PAM's `auth`/`account` stack refuses or is misordered, or GSSAPI not enabled in sshd | `sssctl user-checks <user> -a acct`; `sshd -T \| grep -i gssapi`; check `/etc/pam.d/sshd` includes `pam_sss.so` in the right position |
| Node joined, then falls off domain after weeks | Machine account password rotation missed (SSSD changes the computer password every 30 days by default, with the machine's own Kerberos principal from the join) | `sudo net ads testjoin` (or `realm list` for staleness); check `adcli`/SSSD renewal timer/cron |
| DC replication errors | Network partition, or lingering objects after a DC was force-demoted | `repadmin /replsummary`, `repadmin /showrepl` on the DC |
| Group membership not applying | **Token bloat / nested-group depth**, or Kerberos ticket cached before the group change | User must `kdestroy && kinit`: group membership is baked into the ticket at issue time, not re-checked live |

Not run here: `chronyc`/`ntpdate`, `net ads testjoin`, `sshd -T`, and the `repadmin` rows.

### "It's always DNS"

If nothing else on this page helps: 90% of AD-Linux integration failures trace back to one of:

1. The node's `/etc/resolv.conf` not pointing at an AD-integrated DNS server
2. Reverse DNS (PTR record) missing for the node: Kerberos SPN validation can depend on it (and the test join didn't create one)
3. Time not synced

Check all three **before** diving into SSSD log verbosity.

### Turning up the logs when stuck

```ini
# /etc/sssd/sssd.conf
[domain/hpc.internal]
# debug_level: log detail from 0 up to 9 (most detailed).
debug_level = 9
```

```bash
# Restart SSSD, then follow its domain log live.
sudo systemctl restart sssd
sudo tail -f /var/log/sssd/sssd_hpc.internal.log
```

For Kerberos itself, `KRB5_TRACE=/dev/stdout kinit user@REALM` on the node shows every step ([part 1](/fields/system-administration/directory-services/active-directory.md) reads one). On a Samba DC, `log level = 1 auth_audit:3` in `smb.conf` writes one `Auth:` line per attempt to `/var/log/samba/log.samba`, with the status code.

On a Windows DC (not run here):

```powershell
# Enable Kerberos event logging for the failing auth attempt
Set-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\Kerberos\Parameters" -Name LogLevel -Value 1
# Then check Event Viewer → System log, source "Kerberos"
```

---

## Never again: the cluster checklist

Lena's fix took ten minutes: one line in the new image's `sssd.conf`, SSSD stopped, its cache database removed (`/var/lib/sss/db/*.ldb`, with the DC reachable, since cached passwords live there too) and SSSD started again, then a `chown` sweep for the weekend's files. The lesson took longer:

- Decide `ldap_id_mapping` (and the ID range) **once**, write it into the image, and check it on every node: `id ahmed` must print the same numbers everywhere.
- Set `use_fully_qualified_names` the way your scripts expect, before users arrive.
- Gate logins with `realm permit -g <group>` and test with `sssctl user-checks <user> -a acct`.
- After the join, check the node's A and PTR records and that the DC advertises only reachable addresses.
- Keep the clocks synced, even when `kinit` seems fine.

### Verification summary (run this whole block after any change)

```bash
# --- DNS / discovery ---
dig SRV _ldap._tcp.hpc.internal +short
dig SRV _kerberos._tcp.hpc.internal +short

# --- Time ---
# Clock offset from NTP time (chrony).
chronyc tracking | grep "System time"

# --- Kerberos ---
# Get a Kerberos ticket, then list the ticket cache.
kinit ahmed && klist

# --- NSS/PAM/SSSD ---
getent passwd ahmed
id ahmed
# SSSD's own check of one user.
sssctl user-checks ahmed
# Is the daemon running?
systemctl is-active sssd

# --- Cross-node consistency (run on 2+ nodes, diff output) ---
id ahmed
```

```powershell
# --- DC health (Windows, not run here) ---
dcdiag /v
repadmin /replsummary
netdom query fsmo
```

> ✅ If every command above returns clean output and UIDs match across nodes, the integration is sound end-to-end: DNS discovery → Kerberos ticket → NSS resolution → PAM authorization → consistent POSIX identity.

**Next:** the short version, as numbered steps: [Directory services quick guide](/fields/system-administration/directory-services/quick-guide.md).

---

## 📜 The Scroll (keep this)

```text
realm discover <domain>  ->  realm join -v -U <admin> <domain>  ->  realm list
The join: TGT as admin -> computer object CN01$ -> /etc/krb5.keytab -> sssd.conf
realm defaults: fully qualified names, ldap_id_mapping = True, access_provider = ad
Mapped UID = slice from the domain SID + RID   (704400000 + 1104)
Cluster rule: same ldap_id_mapping and range on every node; RFC2307 -> False
files before sss: a local /etc/passwd line shadows the AD user
id works but login fails -> PAM account phase: sssctl user-checks <u> -a acct
Gate: realm permit -g hpc-users  (access_provider = simple)
Check A + PTR records and which DC addresses DNS publishes
```

## References

- [realm(8)](https://manpages.ubuntu.com/manpages/noble/man8/realm.8.html) and [adcli(8)](https://manpages.ubuntu.com/manpages/noble/man8/adcli.8.html)
- [sssd-ad(5)](https://man.archlinux.org/man/sssd-ad.5): `ldap_id_mapping`, `ad_gpo_access_control`, `ad_maximum_machine_account_password_age`
- [sssd-ldap(5): ID mapping](https://man.archlinux.org/man/sssd-ldap.5) and [sssctl(8)](https://man.archlinux.org/man/sssctl.8)
- [Samba wiki: Setting up Samba as an Active Directory Domain Controller](https://wiki.samba.org/index.php/Setting_up_Samba_as_an_Active_Directory_Domain_Controller)
- [Microsoft: Install Active Directory Domain Services](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/deploy/install-active-directory-domain-services--level-100-)

<!-- related-block -->
<div class="see-also">

**See also**

- [Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory](/fields/system-administration/directory-services/quick-guide.md) — Quick guide: install OpenLDAP's slapd and open port 389 for good, then join a Linux node to AD with realm and SSSD, with the same UIDs on every node.
- [The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree](/fields/system-administration/directory-services/ldap.md) — Install OpenLDAP on Fedora or CentOS, start slapd, open port 389 so it really opens, and read the directory tree of entries, object classes and attributes.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In](/fields/system-administration/directory-services/active-directory.md) — Why LDAP and Active Directory look the way they do, how AD works inside (LDAP, Kerberos, DNS, replication, FSMO), and the PAM and NSS primer every Linux admin needs, with real Kerberos traces.
- [Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory](/fields/system-administration/directory-services/quick-guide.md) — Quick guide: install OpenLDAP's slapd and open port 389 for good, then join a Linux node to AD with realm and SSSD, with the same UIDs on every node.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
