---
id: linux-daily-tricks
summary: A table of everyday Linux tricks, such as clearing file content in vi, searching, checking OS and shell info, and using the mouse to scroll in tmux.
order: 6
type: note
domains: [system-administration]
relations:
  related: [linux-administration-notes, ubuntu-deb-install]
---
# Tips - Linux daily Tricks

These are some tips and tricks I usually need in my daily work, so I tried to document them here.

# Table of Tricks
- [Tips - Linux daily Tricks](#tips---linux-daily-tricks)
- [Table of Tricks](#table-of-tricks)
  - [To delete file content in ***vi***](#to-delete-file-content-in-vi)
  - [To search for Something](#to-search-for-something)
  - [To get OS info you are using:](#to-get-os-info-you-are-using)
  - [To know Which Shell you Use](#to-know-which-shell-you-use)
  - [To get OS version](#to-get-os-version)
  - [To identify root dir](#to-identify-root-dir)
  - [tmux Use mouse to scroll](#tmux-use-mouse-to-scroll)
  - [To Update Nvidia Driver](#to-update-nvidia-driver)
  - [Packages Management Related](#packages-management-related)
  - [VPN - To enable openconnect in Network Settings](#vpn---to-enable-openconnect-in-network-settings)

## To delete file content in ***vi***
```bash
# Enter the script
vi <script-name>

# gg = go to the first line, dG = delete from here to the last line
ggdG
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
First remove the old driver:
```bash
# list installed packages with nvidia in the name
dpkg -l | grep nvidia

# remove them together with their config files (--purge);
# the quotes stop the shell from expanding the star itself
sudo apt-get --purge remove "*nvidia*"

# remove packages that were only installed as dependencies
sudo apt autoremove

# delete downloaded package files that are no longer available
sudo apt autoclean

# restart so the removed driver is no longer loaded
sudo reboot
```
- Then install the driver Ubuntu recommends for your card:
  ```bash
  # show the drivers that fit this machine
  sudo ubuntu-drivers list
  # install the recommended one
  sudo ubuntu-drivers install
  ```

## Packages Management Related
- Search for package dependencies
  ```bash
  # list what this package needs in order to work
  dnf repoquery --requires <package-name>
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

  # For Debian/Ubuntu based systems
  # list the packages that need gcc; nothing to install
  apt-cache rdepends gcc
  # same, only the packages installed on this machine
  apt-cache rdepends --installed gcc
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
