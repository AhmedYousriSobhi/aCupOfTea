<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/directory-services/">Directory Services</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/directory-services/active-directory">📍 Find in the palace</a></nav>

# Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In

<!-- related-block -->
<div class="reading-time">Intermediate · Concept · 14 min read · Updated 17 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>
<!-- related-block -->
<div class="related-strip">

**Read next:** [Whose File Is This? Joining Linux and HPC Nodes to Active Directory](/fields/system-administration/directory-services/join-linux-to-ad.md)

</div>


> Scope: history and motivation → internals → Kerberos, watched from both ends → PAM and NSS. Part 2, [joining Linux and HPC nodes](/fields/system-administration/directory-services/join-linux-to-ad.md), builds a domain and joins a node to it.
> Assumes: no prior PAM/NSS knowledge, a solid Linux admin background.
>
> The logs on this page are real: a **Samba Active Directory domain controller** (Samba 4.23) and an Ubuntu 26.04 client joined to it, built in throwaway VMs and destroyed afterwards. Samba speaks the same protocols as Windows AD; the Windows-only commands are marked untested.

---

## Why any of this exists

Understanding *why* LDAP and AD look the way they do is worth more than memorizing their syntax. Every strange design choice below is scar tissue from a real problem.

Picture the 1980s: telecom giants and international standards bodies dreaming of one global digital telephone book for every person, server and toaster on Earth.

### The X.500 disaster (1980s)

- The ITU/ISO designed **X.500**: a grand, formally specified global directory standard, "DNS for *everything about every person and object on Earth*."
- Its access protocol was **DAP** (Directory Access Protocol), riding on the full OSI network stack, not TCP/IP.
- Running OSI took specialised, enterprise-grade gear and networking wizardry most organisations didn't have or want. X.500 was enormous, over-engineered, too heavy to fly and too expensive to keep. It mostly died in production: a glorious disaster.

### LDAP, the "lightweight" escape hatch (1993, University of Michigan)

- **LDAP = Lightweight Directory Access Protocol.** "Lightweight" is not marketing: it means *X.500's data model, spoken over plain TCP/IP instead of OSI, with a simpler encoding.*
- It kept X.500's tree-shaped data model (the DN, `CN=` / `OU=` / `DC=` hierarchy you see today) and threw out the transport baggage.
- LDAP is **only a protocol**: a wire format and a set of operations (`bind`, `search`, `add`, `modify`, `delete`, `compare`). It doesn't say *how* a server stores data, *how* it replicates, or *how* it authenticates beyond simple bind and SASL. That matters a lot below.

### What was missing before AD, on both sides of the fence

| Problem (before 1999) | Unix world's answer | Windows world's answer |
|---|---|---|
| Central user database across many machines | **NIS** ("Yellow Pages"): flat maps of `/etc/passwd`, broadcast over the LAN | **NT domains**: one PDC plus BDC replicas, flat namespace |
| Security of that database | NIS sent password hashes essentially in the clear, no real access control, trivially spoofed | NTLM: password-equivalent hash auth, no ticket expiry, open to relay and pass-the-hash |
| Scaling to thousands of objects, sites, org units | No hierarchy: one flat map per domain | NT4 domain size capped in practice (~40,000 objects), no OU concept, one write master (the PDC) |
| Delegated administration | Essentially none | Essentially none |

Both ecosystems hit the same wall at the same time: **flat, single-master, weakly secured directories don't scale to a multinational company or a large campus.**

### Microsoft's answer: a product built on other people's protocols

This is the crux of most confusion, so plainly:

> **Active Directory is not a protocol. It is Microsoft's directory *server product*, and LDAP is merely the interface it exposes for reading and writing objects.** AD bolts LDAP together with Kerberos (from MIT, not invented by Microsoft), DNS (as the service locator), and a proprietary multi-master replication engine (DRS/RPC) that LDAP itself has no opinion about.

Released with Windows 2000 Server, AD set out to:

1. Replace NT4's flat, single-master domains with a **hierarchical, multi-master** model (any DC accepts writes).
2. Replace NTLM with **Kerberos**: real ticket expiry, mutual authentication, no password-equivalent secrets on the wire.
3. Use **DNS**, an open standard then spreading everywhere, so clients *find* a domain controller by name instead of NetBIOS broadcast or WINS.
4. Expose everything over **LDAP**, so non-Windows tools and scripts can query it without Microsoft-only APIs.

So **LDAP is the "SQL" of directories**: a protocol many products implement (OpenLDAP, 389 Directory Server, AD, Oracle Internet Directory...). AD is one commercial, Windows-native implementation that happens to speak LDAP as one of its four faces.

### LDAP versus AD, side by side

| | **LDAP (the protocol)** | **Active Directory (the product)** |
|---|---|---|
| What it is | An open protocol spec (RFC 4511 and friends) | A Microsoft server product |
| Who "owns" it | The IETF, open standard | Microsoft |
| Implementations | OpenLDAP, 389DS, ApacheDS, AD, Oracle Unified Directory... | Windows Server AD DS (and Samba, which re-implements it) |
| Authentication | Simple bind (plaintext-ish) or SASL | Kerberos first; LDAP simple bind supported too |
| Replication | **Not defined by LDAP** at all; up to the implementer | Proprietary multi-master DRS/RPC replication |
| Schema | Extensible, implementation-specific | Extensible, but changes are forest-wide and largely irreversible |
| Client discovery | You must be told the server address | Self-discovering via **DNS SRV records** |
| Group Policy, SYSVOL, computer objects | Not an LDAP concept | Core AD features |
| Can you run AD without LDAP? | N/A | No: LDAP is how almost everything reads and writes AD objects |
| Can you use LDAP without AD? | Yes: most LDAP deployments (OpenLDAP on Linux, see [the LDAP page](/fields/system-administration/directory-services/ldap.md)) | N/A |

**In one line:** querying AD with `ldapsearch` works because AD *speaks* LDAP, not because AD *is* LDAP, the same way you can `curl` a REST API on almost any web server without that server "being" HTTP.

---

## What AD is under the hood

Active Directory is four protocols wearing a trench coat:

| Layer | Protocol / port | Job |
|---|---|---|
| Directory store | LDAP (389/636) | Object read and write: users, groups, computers, GPOs |
| Authentication | Kerberos (88) | Ticket-based, mutual auth, no password on the wire |
| Locator service | DNS (53), **SRV records** | How clients *find* a DC in the first place |
| Replication | RPC/DRS (135 + dynamic, or 445 SMB) | Multi-master sync between domain controllers |
| File replication | SYSVOL via DFS-R | GPOs and login scripts copied to every DC |

![Active Directory as four protocols in a trench coat. A client asks DNS on port 53 for the SRV record of the domain's Kerberos and LDAP services, gets a ticket from Kerberos on port 88, and reads directory objects over LDAP on port 389; behind them, domain controllers replicate to each other over RPC, and SYSVOL carries group policy files.](images/ad-trench-coat.svg)

*Find the DC with DNS, prove who you are with Kerberos, read the directory with LDAP. Replication is the DCs' business.*

The locator is easy to see. On the test domain `hpc.internal`, straight after provisioning:

```text
# dig SRV asks DNS where a service lives; +short prints only the answers. Each
# answer reads: priority weight port host.
$ dig SRV _ldap._tcp.hpc.internal +short
0 100 389 dc01.hpc.internal.
$ dig SRV _kerberos._tcp.hpc.internal +short
0 100 88 dc01.hpc.internal.
$ dig SRV _gc._tcp.hpc.internal +short
0 100 3268 dc01.hpc.internal.
```

Priority, weight, port, host: "the LDAP service for this domain is on port 389 of `dc01`." Every client, Windows or Linux, starts here.

### The database itself

- Backing store: `NTDS.dit`, an ESE ("Jet Blue") database, the same engine family as Exchange. (Samba keeps its own: `sam.ldb`.)
- Every object gets a **GUID** (never changes) and a **DN**, Distinguished Name (changes if the object is moved or renamed).
- The schema is itself stored as objects in the `CN=Schema,CN=Configuration,...` partition. That is why extending it (for example with RFC 2307 `uidNumber`/`gidNumber`) is a *replicated, forest-wide, irreversible* operation.
- Three naming contexts (partitions) on every DC: **Schema**, **Configuration** (forest-wide topology) and **Domain** (the actual objects), plus optional **application partitions**, used by DNS.

The test DC lists exactly that:

```text
namingContexts: DC=hpc,DC=internal
namingContexts: CN=Configuration,DC=hpc,DC=internal
namingContexts: CN=Schema,CN=Configuration,DC=hpc,DC=internal
namingContexts: DC=DomainDnsZones,DC=hpc,DC=internal
namingContexts: DC=ForestDnsZones,DC=hpc,DC=internal
```

---

## Kerberos: the part that actually breaks

Named after Cerberus, the three-headed dog guarding the underworld: three parties in every exchange, the client, the KDC and the service. Invented at MIT in the 1980s for Project Athena, long before AD; Microsoft adopted it wholesale (adding extensions such as the **PAC** for authorization data) instead of inventing a new protocol.

```text
 Client                     KDC (=DC)                    Service (e.g. sshd)
   |--- AS-REQ (I'm ahmed) ----->|
   |<-- AS-REP (TGT, encrypted) -|      Step 1: prove identity, get TGT
   |
   |--- TGS-REQ (TGT + SPN) ---->|
   |<-- TGS-REP (service ticket)-|      Step 2: exchange TGT for a service ticket
   |
   |--- AP-REQ (service ticket) -------------------------->|
   |<-------------------------- AP-REP (mutual auth) ------|
```

- **AS** = Authentication Service: proves who you are and issues a **TGT**, a Ticket Granting Ticket.
- **TGS** = Ticket Granting Service: swaps a TGT for a ticket to one *specific* service, named by an **SPN** (Service Principal Name), for example `host/gpu209-06.hpc.internal`.
- **Why this beats sending passwords:** the password never crosses the network, not even encrypted. It is used locally to derive a key.

### Watch step 1 happen

`KRB5_TRACE` makes the MIT Kerberos client narrate. A real `kinit ahmed@HPC.INTERNAL` from the joined client (timestamps and hex trimmed):

```text
Getting initial credentials for ahmed@HPC.INTERNAL
Sending unauthenticated request
Initiating TCP connection to stream 10.250.99.10:88
Received error from KDC: -1765328359/Additional pre-authentication required
Processing preauth types: PA-PK-AS-REQ (16), PA-PK-AS-REP_OLD (15), PA-ENC-TIMESTAMP (2), PA-FX-FAST (136), PA-ETYPE-INFO2 (19), PA_AS_FRESHNESS (150)
Selected etype info: etype aes256-cts, salt "HPC.INTERNALahmed", params "\x00\x00\x10\x00"
AS key obtained for encrypted timestamp: aes256-cts/388E
Preauth module encrypted_timestamp (2) (real) returned: 0/Success
Sending request (257 bytes) to HPC.INTERNAL
Received answer (1616 bytes) from stream 10.250.99.10:88
Decrypted AS reply; session key is: aes256-cts/2898
Storing ahmed@HPC.INTERNAL -> krbtgt/HPC.INTERNAL@HPC.INTERNAL in MEMORY:...
```

Read it as a conversation:

1. The client asks for a TGT **without proof** first. The KDC answers "pre-authentication required" and tells it which salt and cipher to use.
2. The client turns the password plus the salt `HPC.INTERNALahmed` into an AES-256 key, and encrypts **the current time** with it (`PA-ENC-TIMESTAMP`). That encrypted timestamp is the proof.
3. The KDC decrypts it with its copy of the key. Right key and a fresh time: here is your TGT, encrypted so only your key opens it.

The domain controller logs the same moment from its side:

```text
Auth: [Kerberos KDC,ENC-TS Pre-authentication] user [(null)]\[ahmed@HPC.INTERNAL] ... with [aes256-cts-hmac-sha1-96] status [NT_STATUS_OK] ... remote host [ipv4:10.250.99.20:41400] became [HPC]\[ahmed] [S-1-5-21-...-1104].
```

> [!NOTE]
> Earlier notes said that with the wrong password, decrypting the TGT "produces garbage and you silently fail". With pre-authentication (the default in AD) the failure comes earlier and is not silent: the KDC can't open the encrypted timestamp, refuses, and logs it. During a node's join ([part 2](/fields/system-administration/directory-services/join-linux-to-ad.md)), the DC logged `NT_STATUS_WRONG_PASSWORD` for the new machine account twice before `NT_STATUS_OK`. Nothing secret is sent either way, which was the point.

![The Kerberos login from the trace. The client sends an AS-REQ with no proof and the KDC replies that pre-authentication is required, with the salt and cipher. The client derives an AES key from the password and salt, encrypts the current time, and sends it. The KDC decrypts it, checks the time is fresh, and returns a TGT. The password itself never leaves the client.](images/kerberos-as-exchange.svg)

*Two round trips, and the password never travels. What travels is the time, locked with a key made from it.*

### Clock skew, and what the client quietly does about it

> ⚠️ **Everything here is time-stamped, and encrypted with symmetric keys derived from passwords.** The KDC rejects an encrypted timestamp that is too far from its own clock; the usual limit is **5 minutes** (to make replaying a stolen request harder). Skew causes more AD outages than any other single thing.

The test turned up a detail most guides miss. With the client's clock pushed **10 minutes ahead**, `kinit` still worked. The trace shows why: the client's clock read `1796249143`, but it sent its timestamp "for `1796248543`", about 600 seconds earlier. `kdc_timesync = 1` is MIT's default (Ubuntu's `/etc/krb5.conf` also sets it), so the MIT client learned the KDC's time from the first reply and corrected itself.

Turn that off, same clock:

```text
$ KRB5_CONFIG=/tmp/krb5-nosync.conf kinit ahmed@HPC.INTERNAL      # kdc_timesync = 0
kinit: Clock skew too great while getting initial credentials
```

and the DC logs `status [NT_STATUS_TIME_DIFFERENCE_AT_DC]`. So: `kdc_timesync` can hide a drifting clock from `kinit`, but not from everything else. A service checking tickets with its own clock (an `sshd` taking Kerberos logins, [NFS](/references/glossary?id=nfs "Network File System: One computer keeps the files, and many others use them over the network as if the folder were their own. If that one computer stops, everybody waits.") with `sec=krb5`) still sees the skew. That case was not tested here. Keep the clocks in sync and don't let a working `kinit` reassure you.

### FSMO roles: multi-master, except for five things

Any DC accepts writes, which is efficient but unsafe for operations that must never happen twice at once (two DCs handing out the same unique ID). So exactly five narrow operations get a single owner, a "Flexible Single Master Operation":

| Role | Scope | Why it can't be multi-master |
|---|---|---|
| Schema Master | Forest | Schema changes must be serialized: two DCs adding conflicting definitions at once would corrupt the schema |
| Domain Naming Master | Forest | Adding and removing domains: prevents colliding domain names |
| RID Master | Domain | Hands out blocks of RIDs (Relative IDs, the tail of a SID) so no two DCs mint the same SID |
| PDC Emulator | Domain | Time-sync root for the domain, password-change authority, legacy NT4 compatibility target |
| Infrastructure Master | Domain | Fixes stale cross-domain group references (matters only in multi-domain forests) |

```powershell
# Verify which DC holds which role (Windows; not run here)
# Lists which DC holds each FSMO role.
netdom query fsmo
```

On Samba, `samba-tool fsmo show`. On the single test DC every role, plus Samba's two DNS-zone roles, is held by `dc01`:

```text
SchemaMasterRole owner: CN=NTDS Settings,CN=DC01,CN=Servers,CN=Default-First-Site-Name,...
RidAllocationMasterRole owner: CN=NTDS Settings,CN=DC01,...
PdcEmulationMasterRole owner: CN=NTDS Settings,CN=DC01,...
DomainNamingMasterRole owner: CN=NTDS Settings,CN=DC01,...
InfrastructureMasterRole owner: CN=NTDS Settings,CN=DC01,...
DomainDnsZonesMasterRole owner: ...   ForestDnsZonesMasterRole owner: ...
```

---

## PAM and NSS, from the ground up

Everything on the Linux side depends on these two, so build the mental model before touching SSSD.

### The problem they each solve

Before PAM and NSS, every program that checked a password (`login`, `su`, `sshd`, `passwd`...) had its own hardcoded logic for reading `/etc/passwd` and `/etc/shadow`. A new authentication source, a fingerprint reader or a remote directory, meant **recompiling every program** that authenticated. Untenable.

**PAM and NSS split identity into two separate questions**, each answered by a pluggable framework:

| Question | Subsystem | Example |
|---|---|---|
| "**Who** is `ahmed`: UID, GID, home, shell?" | **NSS** (Name Service Switch) | `getent passwd ahmed` |
| "**Is** this really `ahmed`, does the password or ticket check out, and is he *allowed* in here right now?" | **PAM** (Pluggable Authentication Modules) | `sshd` calling PAM during login |

They are genuinely separate. NSS can resolve a user from AD while PAM authenticates against something else (or the reverse); in practice SSSD serves both, but the split is why the configuration lives in two places.

### NSS: Name Service Switch

glibc offers calls like `getpwnam()`, `getgrnam()`, `gethostbyname()`. NSS decides **at runtime, without recompiling anything**, *where* to look for the answer, from `/etc/nsswitch.conf`. On the joined Ubuntu 26.04 node:

```text
# Order NSS asks for users: local files, then systemd, then SSSD.
passwd:         files systemd sss
group:          files systemd sss
shadow:         files systemd sss
```

(A common form elsewhere is `passwd: files sss`, `group: files sss`, `shadow: files sss`, `hosts: files dns`.)

Read left to right: `passwd` lookups check local `/etc/passwd` (**files**) first, then systemd's dynamic users, then **sss** (SSSD, which asks AD). So a *local* account with the same name as an AD account wins and hides the AD identity, a classic gotcha. Part 2 shows it happening, with a twist.

Each backend (`files`, `sss`, `dns`, `nis`...) is a shared library such as `libnss_sss.so.2`: the plugin in "Name Service Switch". NSS itself does no networking; it dispatches.

```bash
# See which entry NSS returns (it doesn't say which module answered, or how long it took)
getent passwd ahmed
# Ask one module only: which source holds this user?
getent -s files passwd ahmed
getent -s sss passwd ahmed
# Confirm the shared library actually exists
ls /lib/x86_64-linux-gnu/libnss_sss.so.2
```

> [!NOTE]
> Earlier notes suggested `ldd $(which getent) | grep nss`, marked "illustrative". It prints nothing: glibc loads NSS modules at run time with `dlopen`, so they never appear in `ldd`. `getent -s <module>` is the real check. On a desktop, `getent -s files passwd root` and `getent -s systemd passwd root` return two different `root` lines, one from each source.

### PAM: Pluggable Authentication Modules

PAM sits *underneath* login-capable programs (`login`, `sshd`, `sudo`, `su`, `gdm`...), configured per service in `/etc/pam.d/<service>`, for example `/etc/pam.d/sshd`. Each line has a **type**, a **control flag** and a **module**:

```text
auth     required     pam_sss.so
account  required     pam_sss.so
password sufficient   pam_sss.so
session  optional     pam_sss.so
```

| Type | Question it answers |
|---|---|
| `auth` | Is the credential (password or ticket) valid? |
| `account` | Is the account allowed in *right now*? (expired, locked, outside allowed hours, group-restricted...) |
| `password` | Handles password *changes* |
| `session` | Setup and teardown around the session (home directories, login records, the Kerberos credential cache...) |

| Control flag | On failure |
|---|---|
| `required` | Must succeed; the rest of the stack still runs, but the result is failure (so an attacker can't tell *which* module said no) |
| `requisite` | Must succeed; fails at once, the stack stops |
| `sufficient` | If it succeeds, stop and grant; skip the rest |
| `optional` | Result mostly ignored, unless it is the only module |

**This is why `id ahmed` can work (NSS is happy) while `ssh ahmed@host` fails** (PAM's `account` phase rejects him, or GSSAPI never reaches PAM). On the test node, the same moment, two answers:

```text
# The UID, GID and groups the system resolves for the user.
$ id ahmed
uid=10001(ahmed) gid=10000(hpc-users) groups=10000(hpc-users)
# -a acct runs only the PAM account phase (may this user log in?).
$ sssctl user-checks ahmed -a acct
pam_acct_mgmt: Permission denied
```

"AD login doesn't work" always starts with: which of the two is failing?

### Where SSSD fits

**SSSD** (System Security Services Daemon) is **one daemon that provides both an NSS module and a PAM module**, does the Kerberos and LDAP talking to AD, and caches, so logins survive a short DC outage. Before it, people ran `pam_krb5` + `pam_ldap` + `nss_ldap`: three uncoordinated pieces. SSSD unified them and added the offline cache, which is why it is the standard now.

```text
 login/sshd
     │
   PAM  ──────────────►  pam_sss.so   (authentication: "auth" and "account" phases)
     │
   NSS  ──────────────►  nss_sss.so   (getpwnam/getgrnam resolution)
     │
   SSSD daemon ─────────► caches, talks Kerberos + LDAP to the DC, handles offline mode
```

**Next:** build a domain and join a node to it, with every step logged: [Joining Linux and HPC nodes to AD](/fields/system-administration/directory-services/join-linux-to-ad.md).

---

## 📜 The Scroll (keep this)

```text
AD = LDAP (389/636) + Kerberos (88) + DNS SRV (53) + DRS replication (+ SYSVOL)
dig SRV _ldap._tcp.<domain> / _kerberos._tcp.<domain>   -> where the DCs are
Partitions: Domain, Configuration, Schema (+ DomainDnsZones, ForestDnsZones)
Kerberos: AS (TGT) -> TGS (service ticket for an SPN) -> AP (to the service)
KRB5_TRACE=/dev/stdout kinit user@REALM   -> see it happen; DC logs "Auth: [Kerberos KDC,...]"
Proof = the current time encrypted with a key from your password (PA-ENC-TIMESTAMP)
Skew limit usually 5 min; MIT kdc_timesync=1 hides it from kinit, not from services
FSMO: Schema, Domain Naming (forest); RID, PDC Emulator, Infrastructure (domain)
NSS = who (getent passwd); PAM = may they (auth/account/password/session); SSSD = both
```

## References

- [RFC 4511: LDAP](https://www.rfc-editor.org/rfc/rfc4511) and [RFC 4120: Kerberos V5](https://www.rfc-editor.org/rfc/rfc4120)
- [krb5.conf(5): `kdc_timesync`, `clockskew`](https://web.mit.edu/kerberos/krb5-latest/doc/admin/conf_files/krb5_conf.html) and [MIT Kerberos: `KRB5_TRACE`](https://web.mit.edu/kerberos/krb5-latest/doc/admin/troubleshoot.html)
- [Samba wiki: Setting up Samba as an Active Directory Domain Controller](https://wiki.samba.org/index.php/Setting_up_Samba_as_an_Active_Directory_Domain_Controller)
- [Microsoft: FSMO roles](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/fsmo-roles)
- [nsswitch.conf(5)](https://man7.org/linux/man-pages/man5/nsswitch.conf.5.html), [pam.conf(5)](https://man7.org/linux/man-pages/man5/pam.conf.5.html), [sssd.conf(5)](https://man.archlinux.org/man/sssd.conf.5)

<!-- related-block -->
<div class="see-also">

**See also**

- [The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree](/fields/system-administration/directory-services/ldap.md) — Install OpenLDAP on Fedora or CentOS, start slapd, open port 389 so it really opens, and read the directory tree of entries, object classes and attributes.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory](/fields/system-administration/directory-services/quick-guide.md) — Quick guide: install OpenLDAP's slapd and open port 389 for good, then join a Linux node to AD with realm and SSSD, with the same UIDs on every node.
- [The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree](/fields/system-administration/directory-services/ldap.md) — Install OpenLDAP on Fedora or CentOS, start slapd, open port 389 so it really opens, and read the directory tree of entries, object classes and attributes.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [Whose File Is This? Joining Linux and HPC Nodes to Active Directory](/fields/system-administration/directory-services/join-linux-to-ad.md) — Build a domain, join a Linux node with realm and SSSD, and keep UIDs the same on every node, with the real join log, the ID-mapping trap and a debug playbook.

</div>
