<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/linux-create-app-launcher">📍 Find in the palace</a></nav>

# Tips - Linux Create App Launcher

<!-- related-block -->
<div class="reading-time">2 min read · Updated 17 Dec 2026</div>


# Steps to Create App Launcher
1. Use Gedit to create an app launcher for Iris.
    ```bash
    # open a new .desktop file as root; /usr/share/applications is where
    # the desktop looks for app launchers
    sudo gedit /usr/share/applications/iris.desktop
    ```

2. Add the following lines in this file.
    ```bash
    # required first line: marks this file as a launcher entry
    [Desktop Entry]
    # the name shown in the app menu
    Name=Iris
    # the tooltip text under the name
    Comment=Eye Protection Software
    # the command the launcher runs
    Exec=/opt/iris/Iris.sh
    # this entry starts a program (not a link or a folder)
    Type=Application
    # do not open a terminal window when it starts
    Terminal=false
    # the picture used as the icon
    Icon=/opt/iris/iris.png
    # false = show it in the app menu
    NoDisplay=false
    ```
3. Save and close this file. Then Download the Iris logo file.
    ```bash
    # download the logo and save it as iris.png in the current folder
    wget -O iris.png https://iristech.co/wp-content/themes/iris/img/Logo.png
    ```
4. Move it to /opt/iris/ directory.
    ```bash
    # move the icon to where the Icon= line above points
    sudo mv iris.png /opt/iris/
    ```

# Reference
- This tutorial was taken from the instructions to setup [Iris eye care app](https://www.linuxbabe.com/desktop-linux/protect-your-eyes-from-computer-screen-with-iris) on Linux system

<!-- related-block -->
<div class="see-also">

**See also**

- [Tips - Linux daily Tricks](/tips/linux-daily-tricks.md) — Everyday Linux tricks to look up in a hurry: empty a file in vi, find a file, check the system, scroll in tmux, reinstall the NVIDIA driver, trace package dependencies.
- [Two Claude Accounts at Once on Linux](/tips/claude-desktop-second-account.md) — Run a second Claude desktop app on Linux, signed in to another account, next to the first one: its own data folder, a menu icon, and where sign-in can go wrong.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Two Claude Accounts at Once on Linux](/tips/claude-desktop-second-account.md) — Run a second Claude desktop app on Linux, signed in to another account, next to the first one: its own data folder, a menu icon, and where sign-in can go wrong.

</div>
