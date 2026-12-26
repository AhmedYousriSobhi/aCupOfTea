<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/linux-daily-tricks">📍 Find in the palace</a></nav>

# Tips - Linux daily Tricks

<!-- related-block -->
<div class="reading-time">2 min read · Updated 22 Dec 2026</div>


The commands I look up again and again, collected so I only have to look in one place. Nothing here needs reading in order: find your line, copy it, go back to work.

## Which machine am I on?

Four questions you ask in the first minute on a server that isn't yours:

```bash
# which kernel, which version, which machine type
uname -a

# which distribution and release
cat /etc/os-release

# which shell am I typing into (bash, zsh, ...)
echo $0

# which device holds / (-o source = only that column, -n = no header)
findmnt / -o source -n
```

## Find a file when you only know its name

```bash
# search the whole disk; 2>/dev/null hides the "Permission denied" noise
find / -name <target-to-find> 2>/dev/null
```

It finds files and folders alike. Starting at `/` is slow on a big disk, so give it a smaller folder if you have a guess.

## Empty a file in vi

```bash
# open the file
vi <script-name>

# then type this, without a colon:
# gg = go to the first line, dG = delete from here to the last line
ggdG
```

Changed your mind? `u` brings it all back, as long as you haven't left vi.

## Scroll with the mouse in tmux

Out of the box, the wheel doesn't scroll back through a tmux window. Press `Ctrl-b`, then `:`, and enter:

```bash
# mouse on, for every window: scroll, and click to change panes
setw -g mouse on
```

New to tmux? [Start here](/tips/tmux.md). The setting lasts until the tmux server stops. The same line in `~/.tmux.conf` makes it permanent. (Found in [this Super User answer](https://superuser.com/a/217269).)

## Replace the NVIDIA driver on Ubuntu

When the driver is broken or half upgraded, take everything out first:

```bash
# see which NVIDIA packages are installed
dpkg -l | grep nvidia

# remove them with their config files (--purge);
# the quotes stop the shell from expanding the star itself
sudo apt-get --purge remove "*nvidia*"

# remove packages that were only there as dependencies
sudo apt autoremove

# delete downloaded package files that are no longer available
sudo apt autoclean

# restart, so the old driver is no longer loaded
sudo reboot
```

Read the list `apt-get` prints before you say yes. The star also matches things like the container toolkit, if you have it.

Then let Ubuntu pick the new one:

```bash
# show the drivers that fit this machine
sudo ubuntu-drivers list

# install the recommended one
sudo ubuntu-drivers install
```

## Ask the package manager

"What does it need?" and "who needs it?" sound alike and go in opposite directions. The second is the one to ask before removing something.

| Question | Fedora / Red Hat | Debian / Ubuntu |
|-|-|-|
| What does this package need? | `dnf repoquery --requires gcc` | `apt-cache depends gcc` |
| Who needs this package? | `dnf repoquery --whatrequires gcc` | `apt-cache rdepends gcc` |
| Which package brings this file? | `dnf provides ld-linux.so.2` | `dpkg -S <path>`, for installed packages |

On Debian and Ubuntu, `apt-cache rdepends --installed gcc` cuts the answer down to what is on this machine. On older Red Hat systems, `yum provides` does the same as `dnf provides`.

## OpenConnect is missing from the VPN settings

You open the network settings to add a VPN, and OpenConnect isn't in the list. The client alone isn't enough; the settings window needs its plugin too:

```bash
# install the OpenConnect VPN client
sudo apt install openconnect

# install its NetworkManager plugin, and the GNOME settings screen for it
sudo apt install network-manager-openconnect network-manager-openconnect-gnome

# restart NetworkManager so it sees the plugin (the network drops briefly)
sudo systemctl restart NetworkManager
```

<!-- related-block -->
<div class="see-also">

**See also**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
- [Tips - Linux Create App Launcher](/tips/linux-create-app-launcher.md) — The steps to create an app launcher on Linux.
- [Tips - Ubuntu Debian File Installation](/tips/ubuntu-deb-file-install.md) — How to install a .deb file from the command line on Ubuntu and fix a dependencies error.
- [tmux - Keep Your Terminal Alive](/tips/tmux.md) — tmux keeps your shells running when the SSH connection drops, and puts several in one window: sessions, windows, panes, a short configuration and a workspace script.

</div>
