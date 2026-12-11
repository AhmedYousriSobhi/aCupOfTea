<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/linux-create-app-launcher">📍 Find in the palace</a></nav>

# Tips - Linux Create App Launcher

<!-- related-block -->
<div class="reading-time">1 min read · Updated 11 Dec 2026</div>


# Steps to Create App Launcher
1. Use Gedit to create an app launcher for Iris.
    ```bash
    sudo gedit /usr/share/applications/iris.desktop
    ```

2. Add the following lines in this file.
    ```bash
    [Desktop Entry]
    Name=Iris
    Comment=Eye Protection Software
    Exec=/opt/iris/Iris.sh
    Type=Application
    Terminal=false
    Icon=/opt/iris/iris.png
    NoDisplay=false
    ```
3. Save and close this file. Then Download the Iris logo file.
    ```bash
    wget -O iris.png https://iristech.co/wp-content/themes/iris/img/Logo.png
    ```
4. Move it to /opt/iris/ directory.
    ```bash
    sudo mv iris.png /opt/iris/
    ```

# Reference
- This tutorial was taken from the instructions to setup [Iris eye care app](https://www.linuxbabe.com/desktop-linux/protect-your-eyes-from-computer-screen-with-iris) on Linux system

<!-- related-block -->
<div class="see-also">

**See also**

- [Tips - Linux daily Tricks](/tips/linux-daily-tricks.md) — A table of everyday Linux tricks, such as clearing file content in vi, searching, checking OS and shell info, and using the mouse to scroll in tmux.

</div>
