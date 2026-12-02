---
id: directory-services-quick
title: "Stand Up an OpenLDAP Server and Reach It From a Client"
sidebar_label: "Quick guide: directory services"
summary: "Quick guide: install and start OpenLDAP's slapd, open port 389 so it survives and takes effect, and test it from a client, not the server."
level: beginner
type: [guide, reference]
domains: [system-administration, security]
tags: [hpc, quick]
relations:
  related: [ldap-openldap-first-server]
---
# Stand Up an OpenLDAP Server and Reach It From a Client

> **Quick guide for** [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md).
> Use it for a first OpenLDAP server on Fedora. You will end with `slapd` running and port 389 open now and after a reboot.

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
   ldapsearch -x -H ldap://SERVER -b dc=example,dc=org uid=alice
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
- A DN reads leaf to root: `uid=alice,ou=people,dc=example,dc=org`.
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

**Why it works:** [The Directory Nobody Could Reach](/fields/system-administration/directory-services/ldap.md). Next: [Active Directory](/fields/system-administration/directory-services/active-directory.md).
