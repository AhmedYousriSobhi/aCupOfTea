<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/linux-daily-tricks">📍 Find in the palace</a></nav>

# Tips - Linux daily Tricks

<!-- related-block -->
<div class="reading-time">2 min read · Updated 11 Dec 2026</div>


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
find / -name <target-dir-to-find> 2>/dev/null
```

## To get OS info you are using:
```bash
uname -a
```

## To know Which Shell you Use
```bash
echo $0
```

## To get OS version
```bash
cat /etc/os-release
```

## To identify root dir
```bash
findmnt / -o source -n
```

## tmux Use mouse to scroll
```bash
# To use your mouse in this mode (called copy mode) press ^b + : and enter following:

setw -g mouse on
```

Reference: Scroll shell output with mouse in tmux. [https://superuser.com/a/217269](https://superuser.com/a/217269)

## To Update Nvidia Driver
```bash
dpkg -l | grep nvidia

sudo apt-get --purge remove nvidia*

sudo apt-get --purge remove "*nvidia*"

sudo apt autoremove

sudo apt autoclean

sudo reboot
```
- Then use the default linux nvidia driver supported.

## Packages Management Related
- Search for package dependencies
  ```bash
  dnf repoquery --requires <packag-ename>
  ```
- Search for specific package source
  ```bash
  yum provides <package>
  # e.g
  yum provides ld-linux.so.2
  ```
- Search for packages that requires certain <packages>
  ```bash
  # For Red Hat/Fedora
  dnf repoquery --whatrequires gcc
  # or
  yum deplist gcc | grep dependent

  # For Debian/Ubuntu based systems
  sudo apt-get install apt-rdepends
  dnf repoquery --whatrequires gcc
  ```
## VPN - To enable openconnect in Network Settings
- Objective: Wants to connect to VPN in settings, but `openconnect` does not shows it there.
- To enable `openconnect` in Linux Network settings.
  ```bash
  sudo apt install openconnect
  sudo apt install network-manager-openconnect network-manager-openconnect-gnome
  sudo systemctl restart NetworkManager
  ```

<!-- related-block -->
<div class="see-also">

**See also**

- [System Administration - Linux Administration](/fields/system-administration/linux-basics/linux-administration-i.md) — Study notes on Linux administration that follow the Red Hat book chapter by chapter, from the command line, files and users to services, networking, packages and virtualization.
- [Tips - Linux Create App Launcher](/tips/linux-create-app-launcher.md) — The steps to create an app launcher on Linux.
- [Tips - Ubuntu Debian File Installation](/tips/ubuntu-deb-file-install.md) — How to install a .deb file from the command line on Ubuntu and fix a dependencies error.

</div>
