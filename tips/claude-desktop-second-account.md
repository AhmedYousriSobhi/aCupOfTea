<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/claude-desktop-second-account">📍 Find in the palace</a></nav>

# Two Claude Accounts at Once on Linux

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 2 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


> Tried with the `claude-desktop` package 19.39161.7. A second copy stayed open next to the first. Signing in with a second account was not tested.

The Claude desktop app keeps its login in one data folder. Give a second copy its own folder and both accounts stay open side by side:

```bash
claude-desktop --user-data-dir="$HOME/.config/Claude-second"
```

Sign in with the other account in the new window. The same command opens it again next time, and your normal Claude icon still opens the first one.

The app also has a `CLAUDE_USER_DATA_DIR` variable in its code, but signed builds ignore it. Use the flag.

Nobody wants to remember that line, though.

## Add a menu icon

Paste this once. It writes a launcher for your user only:

```bash
mkdir -p ~/.local/share/applications
cat > ~/.local/share/applications/claude-second.desktop <<EOF
[Desktop Entry]
Type=Application
Name=Claude (second account)
Comment=Claude with a separate login
Exec=claude-desktop --user-data-dir="$HOME/.config/Claude-second" %U
Icon=claude-desktop
Terminal=false
Categories=Utility;
EOF
```

**Claude (second account)** then shows up in the app menu. It has the same icon as the first, so tell them apart by name. Delete the file to remove the entry.

What the lines mean is in [Linux Create App Launcher](/tips/linux-create-app-launcher.md).

## If sign-in lands in the first window

Sign-in links from the browser start with `claude://`, and the system hands those to the first copy. Keep the second window open, copy the link behind the browser's "Open Claude" button, and pass it over yourself:

```bash
claude-desktop --user-data-dir="$HOME/.config/Claude-second" 'PASTE_THE_LINK_HERE'
```

If the sign-in screen offers a code to type into the app, take that instead. This section is a precaution worked out from how the links are registered, not from a failed sign-in.

So the two windows can be kept apart. Their files are another story.

## What is separate and what is shared

| Thing | Separate? |
|-------|-----------|
| App login, window and app settings | Yes, in the second data folder |
| Claude Code settings, memory, skills and history in `~/.claude` | No, shared by default |

To split the second row too, set `CLAUDE_CONFIG_DIR` to a folder such as `~/.claude-second` in the second copy's Code settings, under environment variables. Not tested.

One thing seen once: closing the second copy removed `~/.local/share/applications/com.anthropic.Claude.desktop`, a file the app generates for extra right-click shortcuts. The system launcher stayed.

## In a terminal

The command line version needs only its own config folder. Run it, then type `/login` with the other account:

```bash
CLAUDE_CONFIG_DIR="$HOME/.claude-second" claude
```

<!-- related-block -->
<div class="see-also">

**See also**

- [Tips - Linux Create App Launcher](/tips/linux-create-app-launcher.md) — The steps to create an app launcher on Linux.

</div>
