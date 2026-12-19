<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/linux-daily-tricks">📍 Find in the palace</a></nav>

# Tips - Linux daily Tricks

<!-- related-block -->
<div class="reading-time">2 min read · Updated 17 Dec 2026</div>


These are some tips and tricks I usually need in my daily work, so I tried to document them here.

# Table of Tricks

## To delete file content in ***vi***
```bash
# Enter the script
vi <script-name>

# to get to the first line in the file.
gg 

# to enter visualize mode.
v 

# to select all.
G 

# delete.
dd 
```

## To search for Something
```bash
# search the whole disk for that name; hide permission errors (2>/dev/null)
find / -name <target-dir-to-find> 2>/dev/null
```

## To get OS info you are using:
```bash
# print the kernel name, version and machine type
uname -a
```

## To know Which Shell you Use
```bash
# print the name of the shell you are running (bash, zsh, ...)
echo $0
```

## To get OS version
```bash
# show the distribution name and version
cat /etc/os-release
```

## To identify root dir
```bash
# show which device holds / (-o source = only that column, -n = no header)
findmnt / -o source -n
```

## tmux Use mouse to scroll
```bash
# To use your mouse in this mode (called copy mode) press ^b + : and enter following:

# turn on mouse support (click panes, scroll) for all windows
setw -g mouse on
```

Reference: Scroll shell output with mouse in tmux. [https://superuser.com/a/217269](https://superuser.com/a/217269)

## To Update Nvidia Driver
```bash
# list installed packages with nvidia in the name
dpkg -l | grep nvidia

# remove them together with their config files (--purge)
sudo apt-get --purge remove nvidia*

# same, but the quotes stop the shell from expanding the star itself
sudo apt-get --purge remove "*nvidia*"

# remove packages that were only installed as dependencies
sudo apt autoremove

# delete downloaded package files that are no longer available
sudo apt autoclean

# restart so the removed driver is no longer loaded
sudo reboot
```
- Then use the default linux nvidia driver supported.

## Packages Management Related
- Search for package dependencies
  ```bash
  # list what this package needs in order to work
  dnf repoquery --requires <packag-ename>
  ```
- Search for specific package source
  ```bash
  # find which package provides a file or capability
  yum provides <package>
  # e.g
  yum provides ld-linux.so.2
  ```
- Search for packages that requires certain <packages>
  ```bash
  # For Red Hat/Fedora
  # list the packages that need gcc (the reverse dependencies)
  dnf repoquery --whatrequires gcc
  # or
  # print gcc dependencies, then keep only lines containing the word dependent
  yum deplist gcc | grep dependent

  # For Debian/Ubuntu based systems
  # install the tool that lists reverse dependencies on apt systems
  sudo apt-get install apt-rdepends
  dnf repoquery --whatrequires gcc
  ```
## VPN - To enable openconnect in Network Settings
- Objective: Wants to connect to VPN in settings, but `openconnect` does not shows it there.
- To enable `openconnect` in Linux Network settings.
  ```bash
  # install the OpenConnect VPN client
  sudo apt install openconnect
  # install its NetworkManager plugin (and the GNOME settings screen for it)
  sudo apt install network-manager-openconnect network-manager-openconnect-gnome
  # restart NetworkManager so it sees the new plugin
  sudo systemctl restart NetworkManager
  ```

<!-- related-block -->
<div class="see-also">

**See also**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
- [Tips - Linux Create App Launcher](/tips/linux-create-app-launcher.md) — The steps to create an app launcher on Linux.
- [Tips - Ubuntu Debian File Installation](/tips/ubuntu-deb-file-install.md) — How to install a .deb file from the command line on Ubuntu and fix a dependencies error.

</div>
