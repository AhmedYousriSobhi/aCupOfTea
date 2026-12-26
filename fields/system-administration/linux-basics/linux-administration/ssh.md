<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/fields/">Fields</a> / <a href="#/fields/system-administration/">System Administration</a> / <a href="#/fields/system-administration/linux-basics/">Linux Basics</a> / <a href="#/fields/system-administration/linux-basics/linux-administration/">Linux Administration</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=fields/system-administration/linux-basics/linux-administration/ssh">📍 Find in the palace</a></nav>

# Chapter 9: Configuring and Securing OpenSSH Service

<!-- related-block -->
<div class="reading-time">Intermediate · Guide · 4 min read · Updated 23 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/networking">networking</a></div>


Most servers are never touched by hand. Here is how you work on one from somewhere else, and how you keep others from doing the same.

![Section title card with the prompt line configuring_and_securing_openssh_service](images/linux-administration-i-38.webp ':size=1241x333')

Tuesday, 22:10. Sam is on a train, and the server he has to fix is in a rack three cities away. Between the two sits the one door every Linux machine leaves open on purpose: [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it."). It is also the door strangers try first, so the question is not whether to open it, but how to lock it properly.

OpenSSH is the critical component of remote access and management. This chapter covers four things: reaching a remote command line with SSH, logging in with keys instead of passwords, customizing the SSH service, and restricting who may log in.

## The pieces

| Name | What it is |
|---|---|
| `ssh` | the command that connects to a remote system using SSH |
| `ssh-keygen` | the tool that generates SSH key pairs |
| `sshd` | the OpenSSH server daemon |
| `sshd_config` | the main configuration file of the OpenSSH server (`/etc/ssh/sshd_config`) |
| `authorized_keys` | the file that stores the public keys allowed to log in (`~/.ssh/authorized_keys`) |

## Four steps to key-based login

Key-based authentication is the common security practice. It is more secure than a password: it relies on cryptographic keys, which are hard to guess and resistant to brute-force attacks, and you can protect a key with a passphrase for another layer. You get rid of the passwords altogether. Four steps:

**1. Generate the key pair.** `ssh-keygen` makes a private key (which stays with you) and a public key (which you give away):

```bash
# ssh-keygen creates a key pair; -t is the key type, -b the size in bits
ssh-keygen -t rsa -b 2048
# This command generates an RSA key pair with a key length of 2048 bits.
```

(Ed25519, with `-t ed25519`, is the modern alternative to RSA.)

**2. Copy the public key to the server.** Use `ssh-copy-id`, or copy the contents of the public key file into `~/.ssh/authorized_keys` on the remote server yourself.

**3. Turn passwords off.** So far the key is only a second way in: the password still works, for you and for anyone who guesses it. First check, in a new terminal, that the key logs you in. Then set these two lines in `/etc/ssh/sshd_config`:

```text
PasswordAuthentication no
KbdInteractiveAuthentication no
```

Keep the session you have open until you have logged in once more. If something is wrong, it is your way back. (The same file is where you change the port and other security settings.)

**4. Restart the service**, to apply the change: `systemctl restart sshd`. (The service is `sshd` on Red Hat systems and `ssh` on Debian and Ubuntu.)

After these four steps a password no longer opens the door, so nobody can guess one. Someone without a key gets `Permission denied (publickey)`.

## Locking the door further

The same `sshd_config` is where you adapt the service to your organization's security policies:

- **Restrict who may log in.** The `AllowUsers` and `AllowGroups` directives name the users or groups that are allowed. Everyone else is refused, even with the right password. They are still asked for it, and see an ordinary `Permission denied`; only the server's log says why: `not allowed because not listed in AllowUsers`.
- **Change the default port (22).** It makes your SSH service harder to find for unauthorized users, which minimizes exposure to common attacks. It is a basic measure, not a replacement for keys.
- **Customizing the service** also lets you control access, enforce security settings and improve the service's performance.

Sam's train is nearly at the station, and the door now opens for exactly one person. Next chapter: when something does go wrong in the night, the machine keeps a diary, and it is worth knowing how to read it.

## Questions about SSH

| Question | Answer |
|---|---|
| Why is key-based authentication more secure than passwords? | It relies on cryptographic keys, which are difficult to guess and resistant to brute-force attacks. Keys can also be protected with passphrases. |
| Why customize the SSH service configuration? | To adapt it to your organization's security policies and requirements: control access, enforce security settings, improve performance. |
| How do you restrict SSH logins to certain users or groups? | In `sshd_config`, with the `AllowUsers` or `AllowGroups` directives. |
| Why change the default port? | Port 22 is where everyone looks first. Moving it makes the service harder to find, a basic practice to minimize exposure to common attacks. |

<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.

</div>
