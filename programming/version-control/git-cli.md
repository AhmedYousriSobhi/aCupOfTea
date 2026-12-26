<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/version-control/">Version Control</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/version-control/git-cli">📍 Find in the palace</a></nav>

# Git CLI

<!-- related-block -->
<div class="reading-time">Guide · 5 min read · Updated 22 Dec 2026</div>


Your code is committed and pushed, and now you need a pull request. So you leave the terminal, open a browser, find the repository, find the button. `gh`, the GitHub CLI, is for people who would rather have stayed where they were.

Two tools, two jobs. `git` keeps the history of your files and works with any server. `gh` talks to GitHub about the things Git knows nothing about: issues, pull requests and releases.

If it's Git itself you came for, [Git know-how](/programming/version-control/know-how.md) covers the daily workflow, several accounts on one machine and undoing a pushed commit, and the [case study](/programming/version-control/case-study.md) covers the messy situations.

## Install it and sign in

| System | How to install `gh` |
|-|-|
| macOS | Homebrew, or the binary from the GitHub CLI website |
| Windows | Chocolatey, or the installer from the website |
| Linux | Your distribution's package manager |

Then introduce yourself, once:

```bash
# sign in to GitHub; it asks a few questions and stores the credentials
gh auth login
```

That's the whole setup. What does it buy you?

## The commands you'll type most

```bash
# open an issue in the repository you are standing in
gh issue create --title "Short title" --body "Describe the issue here"

# list the open pull requests
gh pr list

# publish a release: the tag first, then the title people will read
gh release create v1.0.0 --title "Version 1.0.0"
```

Watch the order in the last one. The first word after `create` is the tag, and a Git tag can't contain spaces. `gh release create "Version 1.0.0"` asks for a tag that can't exist.

Nobody remembers the rest, and nobody has to:

```bash
# list every command
gh help
# explain one of them, here "gh pr"
gh help pr
```

Because these are plain commands, a script can run them too: opening the same issue every Monday, or updating a pull request at the end of a build. When you catch yourself typing the same long line again, give it a short name with `gh alias`, or look for an extension that already does it.

There's one more command everybody meets early, and it has a reputation it didn't earn.

## Does gh clone faster than git?

No. Here is `gh repo clone` with Git's own tracing switched on:

```bash
# GIT_TRACE=1 makes Git print each command it is asked to run
GIT_TRACE=1 gh repo clone octocat/Hello-World
# trace: built-in: git clone git@github.com:octocat/Hello-World.git Hello-World
# (the address starts with https:// when that is your protocol)
```

It runs `git clone`. Same download, same speed, same reliability. What you get is less typing and a little help with forks:

| | `git clone` | `gh repo clone` |
|-|-|-|
| You type | The full address | `OWNER/REPO` is enough |
| Protocol | The one in the address | Your setting: `gh config get git_protocol` |
| Private repositories | Yes, once Git has your SSH key or token | Yes, once `gh auth login` is done |
| Cloning a fork | You add the original repository yourself | Adds it as a remote named `upstream` |

Want the folder to have another name? Put it at the end:

```bash
# the same repository, into a folder named hello
gh repo clone octocat/Hello-World hello
```

All of this assumes GitHub recognises you. Some mornings it doesn't.

## When GitHub stops accepting your SSH key

You push, and GitHub answers `Permission denied (publickey)`. If the key is lost, mixed up or simply not yours any more, the quickest way out is a fresh pair: remove the old key on both sides, make a new one, and show GitHub the public half.

### 1. Remove the old key

> [!WARNING]
> Check what else uses this key before you delete it.
>
> <details>
> <summary>Why, and a safer way</summary>
>
> The same key may open other servers, and deleting the private half locks you out of all of them. There is no recycle bin behind `rm`.
>
> Renaming both files instead of deleting them gives you the same clean start, and a way back.
>
> </details>

```bash
# delete the private key file
rm ~/.ssh/id_ed25519
# delete the matching public key file
rm ~/.ssh/id_ed25519.pub
```

Your files may be called `id_rsa` and `id_rsa.pub`: that was the default name before OpenSSH 9.5.

On GitHub, open **Settings**, then **[SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") and GPG keys**, find the old key and click **Delete**.

### 2. Make a new one

```bash
# create a key pair; it asks for a file name and a passphrase
ssh-keygen
```

Press Enter to accept the default name. The passphrase is optional, and worth having: without it, anyone who copies the file is you.

You now have two files. `id_ed25519` is the private key and never leaves your machine. `id_ed25519.pub` is the public one, and it's the only one you ever paste anywhere.

### 3. Give GitHub the public half

```bash
# print the public key, ready to copy
cat ~/.ssh/id_ed25519.pub
```

Back in **SSH and GPG keys**, click **New SSH key**, paste the line into **Key**, and give it a title you'll recognise in a year. "My new SSH key" won't be new for long; the name of the laptop will still be true.

### 4. Point your tools at it

```bash
# tell gh to clone over SSH from now on
gh config set git_protocol ssh

# say hello; -T means "no shell, just check the login"
ssh -T git@github.com
```

GitHub greets you by name and adds that it does not provide shell access. That second half sounds like a refusal. It's the success message.

Only if you saved the key under a name of your own, tell Git where it is:

```bash
# use this key file for every repository of this user
git config --global core.sshCommand "ssh -o IdentityFile=$HOME/.ssh/my_key_name"
```

<details class="callout tip hint ari">
<summary>Ari's rule: two accounts, two keys, never one global setting</summary>

`core.sshCommand` with `--global` applies one key to every repository you have. With a second GitHub account that is exactly wrong. Give each account its own key and its own entry in the SSH config, as in [Git know-how](/programming/version-control/know-how.md).

</details>

Now run the command that failed this morning.

## References

- GitHub CLI: [https://github.com/cli/cli](https://github.com/cli/cli)
- OpenSSH 9.5 release notes, where Ed25519 became the default key: [https://www.openssh.com/txt/release-9.5](https://www.openssh.com/txt/release-9.5)

<!-- related-block -->
<div class="see-also">

**See also**

- [Git - Case Study](/programming/version-control/case-study.md) — Two Git situations worked through, syncing a fork with an updated branch of another repo and reviewing a merged PR on your own commit.
- [Git - Know How?](/programming/version-control/know-how.md) — How-to recipes for Git and GitHub, such as the fork, modify, pull request and merge workflow, managing multiple users, removing a pushed commit and branching from upstream.
- [Tips - Version Control - Git](/tips/version-control-git.md) — Git tips, including how to remove a commit from a repo and a ready-made .gitignore for Python, virtual environments, Conda and Jupyter.
- [Version Control: Git, GitHub and How to Undo](/programming/version-control/README.md) — What version control gives you, how Git and GitHub fit together, and which page to open when a Git situation gets messy.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Version Control: Git, GitHub and How to Undo](/programming/version-control/README.md) — What version control gives you, how Git and GitHub fit together, and which page to open when a Git situation gets messy.

</div>
