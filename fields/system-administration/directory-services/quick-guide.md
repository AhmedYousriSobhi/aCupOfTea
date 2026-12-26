<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/directory-services/">Directory Services</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/directory-services/quick-guide">📍 Find in the palace</a></nav>

# Stand Up an OpenLDAP Server, and Join a Linux Node to Active Directory

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 5 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/hpc">hpc</a> <a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


> **Quick guide for** [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md).
> Use it for a first OpenLDAP server on Fedora. You will end with `slapd` running and port 389 open now and after a reboot.
>
> **Part 2, [join a node to AD](/fields/system-administration/directory-services/quick-guide.md?id=join-a-linux-node-to-active-directory):** quick guide for [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md).

## Before you start

- A Fedora server (on RHEL 8 and later `openldap-servers` is gone: use IdM or 389 Directory Server).
- Root on the server, and a second machine to test from.
- firewalld running on the server.

## Steps

1. Install and start the server.

   ```bash
   yum install -y openldap openldap-servers
   systemctl start slapd
   systemctl enable slapd
   ```

   **Expect:** `systemctl status slapd` shows `active (running)`. **If not:** read `journalctl -u slapd`.

2. Check it listens.

   ```bash
   ss -ltnp | grep 389
   ```

   **Expect:** `slapd` on port 389.

3. Open the port, saved and loaded.

   ```bash
   firewall-cmd --permanent --add-port=389/tcp
   firewall-cmd --reload
   ```

   **Expect:** `firewall-cmd --list-ports` shows `389/tcp`. **If not:** the rule is only in `firewall-cmd --permanent --list-ports`, so run `--reload` again.

4. Test from a client, not from the server.

   ```bash
   ldapsearch -x -H ldap://SERVER -b dc=example,dc=org uid=laila
   ```

   **Expect:** an answer (entries, or none if the tree is still empty). **If not:** `Can't contact LDAP server (-1)` means the port is closed between you, or the host name is wrong.

5. Look at the configuration tree, read-only.

   ```bash
   ls /etc/openldap/slapd.d/cn\=config
   ```

   **Expect:** LDIF files. Change them with `ldapmodify`, never by hand.

## Tips and tricks

- `--permanent` saves; `--reload` loads. Always both.
- Compare `firewall-cmd --list-ports` with `firewall-cmd --permanent --list-ports`.
- A DN reads leaf to root: `uid=laila,ou=people,dc=example,dc=org`.
- LDAP is 389/tcp; LDAP over TLS is 636/tcp.

## Warnings

> [!WARNING]
> A single directory server is the login for every node that uses it. Plan a replica and client caching before the cluster depends on it.

- A test from the server itself skips its own firewall and proves nothing about clients.

## If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `Can't contact LDAP server (-1)` from clients only | Port saved but not loaded | `firewall-cmd --reload` |
| Same, from the server too | `slapd` not running | Step 1 |
| `No package openldap-servers available` on RHEL 8+ | Removed from RHEL | IdM or 389 Directory Server |

## Roll back

`firewall-cmd --permanent --remove-port=389/tcp` then `firewall-cmd --reload`; `systemctl disable --now slapd`. **Don't:** edit the `cn=config` files by hand.

**Why it works:** [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md).

---

## Join a Linux node to Active Directory

You will end with an Ubuntu node joined to AD, users with the same UID as on every other node, and logins limited to one group. Tested on Ubuntu 26.04 against a Samba 4.23 AD DC.

### Before you start

- The node's `/etc/resolv.conf` points at an AD DNS server, and its clock is synced.
- An AD account allowed to join computers.
- Users in AD carry `uidNumber`/`gidNumber` (RFC 2307), or you accept computed UIDs on **every** node.

### Steps

1. Install the tools.

   ```bash
   apt install -y realmd sssd sssd-tools libnss-sss libpam-sss adcli samba-common-bin krb5-user
   ```

2. Find the domain.

   ```bash
   dig SRV _kerberos._tcp.hpc.internal +short
   realm discover hpc.internal
   ```

   **Expect:** `0 100 88 dc01.hpc.internal.`, then `server-software: active-directory`. **If not:** DNS is wrong; stop here.

3. Join, and watch it.

   ```bash
   realm join -v -U Administrator hpc.internal
   ```

   **Expect:** `Successfully enrolled machine in realm`, and `klist -k /etc/krb5.keytab` lists `host/<node>@HPC.INTERNAL`.

4. Make UIDs the same everywhere: in `/etc/sssd/sssd.conf`, set `ldap_id_mapping = False` (RFC 2307 users) and `use_fully_qualified_names = False` if your scripts use short names. Then:

   ```bash
   systemctl stop sssd
   rm -f /var/lib/sss/db/*.ldb      # SSSD keeps old IDs in its cache; only with the DC reachable
   systemctl start sssd
   id ahmed
   ```

   **Expect:** `uid=10001(ahmed) gid=10000(hpc-users)`, the AD numbers. **If you see** `uid=704401104(...)`: mapping is still on.

5. Allow one group to log in, and test it without a password.

   ```bash
   realm permit -g hpc-users
   sssctl user-checks ahmed -a acct
   ```

   **Expect:** `pam_acct_mgmt: Success`.

6. Get a ticket.

   ```bash
   kinit ahmed@HPC.INTERNAL && klist
   ```

   **Expect:** a `krbtgt/HPC.INTERNAL@HPC.INTERNAL` ticket, valid 10 hours.

### If it fails

| What you see | Likely cause | Fix |
|---|---|---|
| `realm discover` finds nothing | DNS not pointing at a DC | Fix `/etc/resolv.conf` |
| `id ahmed`: no such user, `id ahmed@hpc.internal` works | Fully qualified names on | `use_fully_qualified_names = False` |
| Different UID on two nodes | Different `ldap_id_mapping` | Same `sssd.conf` everywhere |
| `id` works, login refused | PAM account phase | `sssctl user-checks <u> -a acct`, then `realm permit -g` |
| `Clock skew too great` | Clock drift | Sync time with the DC |

### Roll back

`realm leave hpc.internal` removes the node's setup (add `-U <admin> --remove` to delete the computer account too; not run in the test). **Don't:** copy one node's `/etc/krb5.keytab` to another: each node has its own.

**Why it works:** [Whose File Is This?](/fields/system-administration/directory-services/join-linux-to-ad.md), and [Four Protocols in a Trench Coat](/fields/system-administration/directory-services/active-directory.md) for the Kerberos side.

<!-- related-block -->
<div class="see-also">

**See also**

- [The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree](/fields/system-administration/directory-services/ldap.md) — Install OpenLDAP on Fedora or CentOS, start slapd, open port 389 so it really opens, and read the directory tree of entries, object classes and attributes.
- [Whose File Is This? Joining Linux and HPC Nodes to Active Directory](/fields/system-administration/directory-services/join-linux-to-ad.md) — Build a domain, join a Linux node with realm and SSSD, and keep UIDs the same on every node, with the real join log, the ID-mapping trap and a debug playbook.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [The Directory Nobody Could Reach: OpenLDAP, Its Port and Its Tree](/fields/system-administration/directory-services/ldap.md) — Install OpenLDAP on Fedora or CentOS, start slapd, open port 389 so it really opens, and read the directory tree of entries, object classes and attributes.
- [Whose File Is This? Joining Linux and HPC Nodes to Active Directory](/fields/system-administration/directory-services/join-linux-to-ad.md) — Build a domain, join a Linux node with realm and SSSD, and keep UIDs the same on every node, with the real join log, the ID-mapping trap and a debug playbook.

</div>
