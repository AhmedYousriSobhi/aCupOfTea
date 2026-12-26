
<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/tmux">📍 Find in the palace</a></nav>

# tmux - Keep Your Terminal Alive

<!-- related-block -->
<div class="reading-time">Beginner · Guide · 6 min read · Updated 22 Dec 2026</div>
<!-- related-block -->
<div class="tag-chips"><a class="chip" href="#/.docs/generated/explore/tags/quick">quick</a></div>


The training has been running for six hours, over [SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it."), when the train enters a tunnel. The connection drops. The shell dies with the connection, and the training dies with the shell. Nothing was wrong with your code.

`tmux` breaks that chain. Your shells run inside a small server on the remote machine, and your terminal only looks at them. Lose the terminal and you lose the view, not the work.

![A terminal attached to a tmux session named train on a remote machine, where a counter runs. The terminal is killed at tick 2, the counter goes on to tick 3, and a new terminal attaches and finds it at tick 4](images/tmux-sc-survives.svg ':class=scrolly')

1. Your terminal looks at a session called `train`. A counter is running in it.
2. The terminal is killed. Without tmux, the counter would have gone with it.
3. Nobody is watching, and it counts on.
4. `tmux attach -t train` from a new terminal, and there it is, further along.

It also gives you several shells in one window, side by side, which is why most people stay after the tunnel is forgotten.

## Leave, and come back

```bash
# start a session and give it a name you will recognise tomorrow
tmux new -s train
```

You're in a normal shell, with a green line at the bottom. Start something long in it, then press `Ctrl-b`, let go, and press `d`. You're back where you came from, and the session carries on without you.

```bash
# which sessions are running here?
tmux ls

# go back into the one named train
tmux attach -t train
```

To see whether it survives a real accident, I started a counter in a session and killed the terminal, no goodbye. It was at 2 or so. Two seconds later, from another terminal:

```text
# the session is still there
$ tmux ls
train: 1 windows (created Tue Dec 22 12:49:09 2026)

# and the counter never stopped (last two lines on its screen)
tick 3
tick 4
```

One line covers both the first visit and all the others:

```bash
# attach to "train" if it exists (-A), create it if it doesn't
tmux new -A -s train
```

<details class="callout tip hint ari">
<summary>Ari's rule: tmux first, long command second</summary>

A program that is already running in a plain shell can't simply be moved into tmux afterwards. So on a remote machine, open the session before you start anything you'd hate to lose.

</details>

That key, `Ctrl-b`, opens every tmux command. It's called the **prefix**: press it, release it, then press the next key. Everything below assumes you have.

## One window, several shells

![A tmux screen drawn as a terminal. Two panes side by side: the left one runs python train.py, the right one shows htop. The green status line at the bottom reads work in brackets, then 0:code with a star and 1:logs.](images/tmux-panes.svg)

Three words, from the outside in. A **session** is one piece of work, here `work`. It holds **windows**, which behave like browser tabs: the green line lists them, and the star marks the one you're looking at. A window can be cut into **panes**, each with a shell of its own.

| After `Ctrl-b` | What happens |
|-|-|
| `%` | Split: a new pane on the right |
| `"` | Split: a new pane below |
| an arrow key | Move to the pane in that direction |
| `z` | Make this pane fill the window; again to put it back |
| `c` | New window |
| `n`, `p` | Next window, previous window |
| `0` to `9` | Jump to that window |
| `,` | Rename the window |
| `s` | Pick a session from a list |
| `x` | Close this pane, after asking |
| `d` | Leave, everything keeps running |
| `?` | List every key |

Four of them carry most of a working day: `%`, the arrows, `z` and `d`. Come back for the others when you miss them.

`exit` closes a pane like any shell. Close the last pane of the last window and the session is gone, so leave with `d` when you mean "see you later".

Now you have panes, and the output in one of them has just run off the top.

## Read what scrolled away

`Ctrl-b` then `[` freezes the pane and lets you move through its history with the arrows and Page Up. `q` brings you back to the present.

By default tmux remembers 2,000 lines per pane, and a chatty training run gets through those before the first epoch ends. Both the number and the mouse wheel are a matter of configuration.

## Five lines of configuration

Put these in `~/.tmux.conf`:

```bash
# scroll with the wheel, click to choose a pane, drag borders to resize
set -g mouse on

# remember more output per pane (the default is 2000 lines)
set -g history-limit 50000

# count windows from 1, so the first one is under your left hand
set -g base-index 1

# split with | and -, and stay in the same folder
bind | split-window -h -c "#{pane_current_path}"
bind - split-window -v -c "#{pane_current_path}"
```

A running tmux doesn't notice the file has changed:

```bash
# read the configuration again
tmux source-file ~/.tmux.conf
```

The history limit applies to panes you open from now on. And with the mouse on, tmux takes over text selection too: in most terminals, holding Shift while you drag gives you the old behaviour back.

The keys are yours now. The next step is not to press them at all.

## Build the whole workspace with one command

Every tmux key is also a command, so a script can lay out your morning for you:

```bash
#!/bin/bash
# one name for the session, used in every line below
S=work
# already running? then just walk back in and stop here
tmux has-session -t "$S" 2>/dev/null && exec tmux attach -t "$S"
# start it in the background (-d), with a first window named code
tmux new-session -d -s "$S" -n code
# split that window: a second pane on the right
tmux split-window -h -t "$S:code"
# type a command into the new pane and press Enter for it
tmux send-keys -t "$S:code" 'htop' Enter
# a second window for the logs
tmux new-window -t "$S" -n logs
# start on the first window, then show it all
tmux select-window -t "$S:code"
tmux attach -t "$S"
```

Run it twice and you get one workspace, not two: the second run finds the session and walks in.

Have several servers to look at? Open one pane for each, connect them all, and type once:

```bash
# send what you type to every pane of this window
tmux setw synchronize-panes on
# back to one pane at a time
tmux setw synchronize-panes off
```

> [!WARNING]
> Switch it off as soon as you're done.
>
> <details>
> <summary>Why</summary>
>
> Nothing on the screen shouts that it's on. An `rm` meant for one server runs on all of them, at the same moment, with the same confidence.
>
> </details>

## When it surprises you

| What you see | What is going on | What to do |
|-|-|-|
| `sessions should be nested with care` | You ran `tmux` inside tmux | Use `Ctrl-b` `s` to change session instead |
| A tmux on the server, inside a tmux on your laptop | The outer one takes your prefix | Press `Ctrl-b` twice; the second one goes through |
| `no server running on ...` | No session is left, or it's another machine | Check the host name first: clusters often have several login nodes |
| All sessions gone after a reboot | They lived in memory | Keep the script above, and save checkpoints |
| Sessions vanish when you log out | The system ends all your processes at logout (`KillUserProcesses` in `logind.conf`) | Ask the administrator what is allowed |

One thing tmux is not: a job scheduler. On a cluster, a session on the login node keeps your *shell* alive, and that's the right use for it. The six-hour training itself belongs in a job, where [Slurm](/fields/schedulers/slurm-intro.md) gives it a machine and nobody's connection matters.

## References

- tmux, Getting Started: [https://github.com/tmux/tmux/wiki/Getting-Started](https://github.com/tmux/tmux/wiki/Getting-Started)
- The manual on your own machine: `man tmux`
- Commands on this page were run with tmux 3.6 on Ubuntu 26.04. The logout setting was read, not provoked.

<!-- related-block -->
<div class="see-also">

**See also**

- [Tips - Linux daily Tricks](/tips/linux-daily-tricks.md) — Everyday Linux tricks to look up in a hurry: empty a file in vi, find a file, check the system, scroll in tmux, reinstall the NVIDIA driver, trace package dependencies.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Tips - Linux daily Tricks](/tips/linux-daily-tricks.md) — Everyday Linux tricks to look up in a hurry: empty a file in vi, find a file, check the system, scroll in tmux, reinstall the NVIDIA driver, trace package dependencies.

</div>
