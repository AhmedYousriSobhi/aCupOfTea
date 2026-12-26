<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/directory-services/">Directory Services</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/directory-services/ldap">📍 Find in the palace</a></nav>

# The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree

<!-- related-block -->
<div class="reading-time">Beginner · Concept · 5 min read · Updated 25 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a></div>


> Monday 08:00, forty new compute nodes boot and ask the new directory server who `laila` is. Nobody answers. By 08:20 no job in the new partition has started, and the server is up, healthy and listening.
>
> Nadia, the cluster and the host names are invented, a composite of a classic first-LDAP mistake. The commands are real; the firewall behaviour is from the firewalld documentation, and the outputs shown are the well-known messages, not re-run for this page.

---

## Up, healthy, and unreachable

Nadia set up the cluster's first directory server, `ldap01`, on a Friday. On the server everything looked right: `slapd` running, port 389 listening, a test search answering. On a compute node, Monday morning:

```text
# ldapsearch: -x simple bind (no SASL), -H server URL, -b search base, then the
# filter uid=laila.
$ ldapsearch -x -H ldap://ldap01 -b dc=example,dc=org uid=laila
ldap_sasl_bind(SIMPLE): Can't contact LDAP server (-1)
```

`id laila` on the node: `no such user`. Every job that needed `laila`'s files sat in the queue.

---

## Checking the wrong half

She restarted `slapd`. Still fine on the server, still silent from the nodes. She checked that it was listening:

```bash
# Is anything listening on TCP 389? ss: -l listening, -t TCP, -n numeric, -p
# show the process.
ss -ltnp | grep 389
```

It was, on all addresses. So the daemon was not the problem, and the network between them was. The server was answering everyone who asked from inside the server, and nobody else. That points at one thing standing in the doorway.

---

## OpenLDAP in one server

**LDAP** is a protocol for reading a directory: users, groups, hosts, anything stored as a tree of entries. **OpenLDAP** is the open-source implementation, and its server daemon is **`slapd`**.

On Fedora (and on CentOS 7, which these notes were first written for), install it and start it:

```bash
yum install -y openldap openldap-servers      # the server package brings the slapd daemon
# Start the daemon now.
systemctl start slapd
# Start it at every boot.
systemctl enable slapd
```

> [!NOTE]
> Red Hat removed `openldap-servers` from RHEL 8 and later; its supported paths are Identity Management (IdM) or Red Hat Directory Server, built on 389 Directory Server ([Red Hat KB 3816971](https://access.redhat.com/solutions/3816971)). On RHEL-family systems such as Rocky or Alma, plan for IdM/389 or a third-party OpenLDAP build. Fedora still ships `openldap-servers`.

### The port, and the firewall's two lives

LDAP listens on **389/tcp** (LDAP over TLS on 636/tcp). With firewalld, open it:

```bash
# Open port 389 in the saved (permanent) firewall rules.
firewall-cmd --permanent --add-port=389/tcp
# Load the saved rules into the running firewall.
firewall-cmd --reload
```

firewalld keeps **two configurations**:

| | Runtime | Permanent |
|---|---|---|
| What it is | The rules active right now | The rules saved on disk |
| Changed by | `firewall-cmd --add-port=...` | `firewall-cmd --permanent --add-port=...` |
| Survives a reboot or reload | No | Yes |
| Takes effect | At once | Only after `--reload`, a restart or a reboot |

![firewalld's two configurations. A rule added with --permanent is written to the saved configuration on disk but does not reach the running firewall, so clients are still refused. firewall-cmd --reload copies the permanent configuration into the runtime one, and port 389 opens.](images/firewalld-two-lives.svg)

*`--permanent` saves the rule for later. `--reload` is what loads it now.*

So `--permanent` alone writes the rule down and changes nothing yet ([firewall-cmd(1)](https://firewalld.org/documentation/man-pages/firewall-cmd)). Check what is really loaded with `firewall-cmd --list-ports`, and what is saved with `firewall-cmd --permanent --list-ports`.

> [!NOTE]
> Earlier notes wrote the reload as `firewall-cmd reload`. The option is `--reload`.

### The tree

The directory is a tree of entries, the **DIT** (Directory Information Tree):

```text
Tree -> Collection of Entries
Entry -> ObjectClass -> Attribute -> Name/Value
Each Entry has a unique Identifier called *DN* (Distinguished Name)
```

- An **entry** is a collection of **attributes**; each attribute is a name/value pair, such as `uid: laila`.
- Each entry's attributes are defined by its **objectClass** (for example `posixAccount` for a Unix user, from [RFC 2307](https://www.rfc-editor.org/rfc/rfc2307)).
- The **DN** names an entry by its path from the leaf to the root, like a file path written backwards.

![A directory information tree. The root dc=example,dc=org has two branches, ou=people and ou=groups. Under ou=people sits the entry uid=laila, whose distinguished name is uid=laila,ou=people,dc=example,dc=org; the entry holds attribute name and value pairs such as uid laila and uidNumber, defined by its objectClass posixAccount.](images/ldap-tree.svg)

*Read a DN from left to right as leaf to root: `uid=laila,ou=people,dc=example,dc=org`.*

### Its own configuration is a tree too

Modern OpenLDAP stores its configuration inside a directory as well, the `cn=config` tree, kept on disk under:

```bash
# List the cn=config tree, the server's own configuration stored as files.
ls /etc/openldap/slapd.d/cn\=config
```

Look, don't edit. The OpenLDAP admin guide warns against editing those LDIF files by hand; change the configuration with `ldapmodify` against `cn=config` while `slapd` runs ([OpenLDAP Admin Guide, slapd-config](https://www.openldap.org/doc/admin26/slapdconf2.html)).

---

## One flag short

Nadia had typed the rule with `--permanent` and closed the window. The saved file was right; the running firewall had never heard of it. Her test search worked because it came from the server itself, which a host firewall does not block.

```bash
firewall-cmd --list-ports                 # empty: nothing open right now
firewall-cmd --permanent --list-ports     # 389/tcp: saved, never loaded
# Load the saved rules into the running firewall.
firewall-cmd --reload
```

The next `ldapsearch` from a compute node returned `laila`'s entry, and the queue started moving.

---

## Never again...

- **Every `--permanent` gets a `--reload`.** Or add the rule twice, once with and once without `--permanent`.
- **Test from a client, not from the server.** A local test skips the firewall entirely.
- **Compare runtime and permanent** with the two `--list-ports` commands before you call it done.
- **One directory server is one login for the whole cluster.** Plan a replica, and client-side caching on the nodes (SSSD, see [Active Directory](/fields/system-administration/directory-services/active-directory.md)) before forty nodes depend on it.
- **On RHEL 8 and later, start from IdM or 389 Directory Server**, not from a package that is no longer there.

**Next:** the same ideas at enterprise scale, with Kerberos, PAM, NSS and SSSD on the nodes: [Four Protocols in a Trench Coat](/fields/system-administration/directory-services/active-directory.md).

**Just the steps:** [quick guide](/fields/system-administration/directory-services/quick-guide.md).

---

## 📜 The Scroll (keep this)

```text
slapd = the OpenLDAP server daemon        yum install -y openldap openldap-servers
systemctl start slapd; systemctl enable slapd
LDAP 389/tcp, LDAPS 636/tcp
firewall-cmd --permanent --add-port=389/tcp  then  firewall-cmd --reload
--list-ports (runtime) vs --permanent --list-ports (saved)
DIT: tree of entries; entry = attributes (name: value) defined by objectClass
DN = leaf to root: uid=laila,ou=people,dc=example,dc=org
cn=config lives in /etc/openldap/slapd.d: read it, change it with ldapmodify
RHEL 8+: no openldap-servers; use IdM / 389 Directory Server
test from a client: ldapsearch -x -H ldap://SERVER -b BASE uid=NAME
```

## References

- [OpenLDAP Software Administrator's Guide](https://www.openldap.org/doc/admin26/) and its [slapd-config chapter](https://www.openldap.org/doc/admin26/slapdconf2.html)
- [firewall-cmd(1): runtime and permanent configuration, `--reload`](https://firewalld.org/documentation/man-pages/firewall-cmd)
- [Red Hat: what to use instead of openldap-servers in RHEL 8 and later](https://access.redhat.com/solutions/3816971)
- [RFC 4511: LDAP protocol](https://www.rfc-editor.org/rfc/rfc4511), [RFC 4514: string form of a DN](https://www.rfc-editor.org/rfc/rfc4514), [RFC 2307: posixAccount](https://www.rfc-editor.org/rfc/rfc2307)

<!-- related-block -->
<div class="see-also">

**See also**

- [Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In](/fields/system-administration/directory-services/active-directory.md) — Why LDAP and Active Directory look the way they do, how AD works inside (LDAP, Kerberos, DNS, replication, FSMO), and the PAM and NSS primer every Linux admin needs, with real Kerberos traces.
- [Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory](/fields/system-administration/directory-services/quick-guide.md) — Quick guide: install OpenLDAP's slapd and open port 389 for good, then join a Linux node to AD with realm and SSSD, with the same UIDs on every node.
- [Whose File Is This? Joining Linux and HPC Nodes to Active Directory](/fields/system-administration/directory-services/join-linux-to-ad.md) — Build a domain, join a Linux node with realm and SSSD, and keep UIDs the same on every node, with the real join log, the ID-mapping trap and a debug playbook.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Four Protocols in a Trench Coat: What Active Directory Is, and How Kerberos Really Logs You In](/fields/system-administration/directory-services/active-directory.md) — Why LDAP and Active Directory look the way they do, how AD works inside (LDAP, Kerberos, DNS, replication, FSMO), and the PAM and NSS primer every Linux admin needs, with real Kerberos traces.
- [Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory](/fields/system-administration/directory-services/quick-guide.md) — Quick guide: install OpenLDAP's slapd and open port 389 for good, then join a Linux node to AD with realm and SSSD, with the same UIDs on every node.
- [The Security Journey: From Who Can Open This File to Who Can Open This Cluster](/fields/system-administration/security-journey.md) — A field told as a role, why security starts with a question about one file, the stages from permissions and identity through secrets and keys to fences around jobs, and where the work branches.
- [The Sysadmin Journey: How You End Up Keeping the GPUs Busy](/fields/system-administration/sysadmin-journey.md) — A field told as a role, why a systems administrator exists, how you reach the seat, what you learn in what order, and which other fields the work branches into.

</div>
