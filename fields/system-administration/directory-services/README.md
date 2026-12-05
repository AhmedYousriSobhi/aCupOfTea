# Directory Services - Overview

> Who is allowed to log in, and how every node agrees on it: LDAP, Active Directory, and joining Linux and HPC nodes to them.

A cluster with a thousand nodes cannot keep a thousand `/etc/passwd` files in sync. A directory service is the one place they all ask.

## Contents

| File | Description |
|------|-------------|
| [active-directory](/fields/system-administration/directory-services/active-directory.md) | What Active Directory is inside, and how a Kerberos login really works, with real traces |
| [join-linux-to-ad](/fields/system-administration/directory-services/join-linux-to-ad.md) | Joining Linux and HPC nodes to AD: the real join log, the UID trap, a debug playbook |
| [ldap](/fields/system-administration/directory-services/ldap.md) | A first OpenLDAP server: slapd, port 389, firewalld's two configurations and the directory tree |
| [quick-guide](/fields/system-administration/directory-services/quick-guide.md) | Just the steps: slapd with an open port, and joining a node to AD |
