<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/programming/">Programming</a> / <a href="#/programming/version-control/">Version Control</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=programming/version-control/know-how">📍 Find in the palace</a></nav>

# Git - Know How?

<!-- related-block -->
<div class="reading-time">Guide · 14 min read · Updated 22 Dec 2026</div>


Daily works never ends, learning never gets old, so every new day requires a new thing to do, here let's know the how to do for git and github.

## Classic GitHub Workflow (Fork -> Modify -> Pull Request -> Merge)
Role|Repo|Description
|-|-|-|
Repo A|github.com/original-owner/projectA|The original repository (upstream).
Repo B|github.com/your-username/projectA|Your **fork** -- a full copy of the Repo A under your account.

### Step-1: Fork
- Click Fork on github to fork Repo A into repo B
    ```
    GitHub
    │
    ├── Repo A (original)
    │    ├── commit1
    │    └── commit2
    │
    └── Repo B (your fork, copied from A)
        ├── commit1
        └── commit2
    ```

### Step-2: Clone and Modify
1. Clone the forked repo B locally, with:
    ```bash
    # download your fork (Repo B) to this computer
    git clone https://github.com/your-username/projectA.git
    ```
2. Make the changes, then commit and push:
    ```bash
    # stage every changed file for the next commit
    git add .
    # save the staged changes as a commit, with a message
    git commit -m "add feature X"
    # upload your local main branch to your fork (origin)
    git push origin main
    ```
- Diagram:
    ```
    Repo A (original)
    ├── commit1
    └── commit2

    Repo B (your fork)
    ├── commit1
    ├── commit2
    └── commit3 ← your new commit
    ```

### Step-3: Open a Pull Request (PR)
- On GitHub, you go to Repo B -> click **Compare & pull request**.
- This creates a **pull request** targeting Repo A's main branch e.g:
    ```
    your-username:main  →  original-owner:main
    ```
- This Pull Request (PR) says: Please merge my commit from Repo B into Repo A.

### Step-4: Merge (in repo A)
- When the repo A maintainer clicks “Merge Pull Request”:
    - GitHub merges commit3 from Repo B into Repo A.
    - The new commit now physically lives inside Repo A’s history.

```
Repo A (after merge)
  ├── commit1
  ├── commit2
  └── commit3 ← now part of Repo A!

Repo B (fork)
  ├── commit1
  ├── commit2
  └── commit3
```
### Workflow Diagram
```
        ┌──────────────────────────┐
        │      Repo A (Original)   │
        │  commit1 → commit2       │
        └────────────┬─────────────┘
                     │  (fork)
                     ▼
        ┌──────────────────────────┐
        │      Repo B (Forked)     │
        │  commit1 → commit2 → ✨commit3✨ │
        └────────────┬─────────────┘
                     │  (pull request)
                     ▼
        ┌──────────────────────────┐
        │ Repo A after merge       │
        │  commit1 → commit2 → commit3 │
        └──────────────────────────┘
                     │
                     ▼
              Repo B deleted ❌
          (but commit3 remains in A)
```

## How to Manage Multiple Users ?
This is a classic multi-user / multi-repo Git setup problem.

Before jumping to the steps, there are two main points should be understood first:
1. Who makes the commits?
2. What is the difference between commits and pull/push?

### 1. Who Makes the Commits ? (Global vs Local Git User)
- When you run:
    ```bash
    # set the commit author name for every repo of this user
    git config --global user.name "Laila"
    # set the commit author email, same scope
    git config --global user.email "laila@example.com"
    ```
    - **--global user =** default identity for all repos for this system user.
    - It’s stored in `~/.gitconfig`.
    - If you don’t override it, Git will always use this identity for commits.
- But Git also supports per-repository identity:
    ```bash
    # go into the repo that needs its own identity
    cd /path/to/repo
    # without --global: the name applies to this repo only
    git config user.name "Bob"
    # the email, also for this repo only
    git config user.email "bob@example.com"
    ```
    - Local **user =** identity for this repo only.
    - It’s stored in `.git/config` inside that repo.
    - It overrides the global settings.

### 2. Commits Vs Pull/Push
- **Commit identity** is set by `user.name` and `user.email`.
- **Pull/Push authentication** depends on credentials ([SSH](/references/glossary?id=ssh "Secure Shell: The encrypted protocol for logging in to a remote machine and running commands on it.") keys, HTTPS tokens).

So you need to handle two layers:
- Git identity (`user.name`, `user.email`)
- GitHub authentication (SSH key or HTTPS token)

### 3. Steps to Manage Multiple Users
1. Create an SSH-Key for the target username and email using *ssh-keygen* command:
    ```bash
    # make a new SSH key pair; -t ed25519 picks the key type,
    # -C adds a label (the email) to the key
    ssh-keygen -t ed25519 -C 'ahmedyousrisobhi@gmail.com'

    # Expected output:
    Generating public/private ed25519 key pair.
    Enter file in which to save the key (/home/asobhy/.ssh/id_ed25519): /home/asobhy/.ssh/id_ed25519_ahmedyousrisobhi
    Enter passphrase (empty for no passphrase): 
    Enter same passphrase again: 
    Your identification has been saved in /home/asobhy/.ssh/id_ed25519_ahmedyousrisobhi
    Your public key has been saved in /home/asobhy/.ssh/id_ed25519_ahmedyousrisobhi.pub
    ```
    - The generated keys are: [id_ed25519_ahmedyousrisobhi.pub, id_ed25519_ahmedyousrisobhi]

    > 📝 Note: the keys are generated under `*~/.ssh*` directory.
    
    > 📝 Note: Running ssh-keygen command without any additional options gets you id_ed25519 and id_ed25519.pub (OpenSSH before 9.5 made id_rsa and id_rsa.pub)

    > 📝 Note: You can use option `-f <key-name>` instead of using -C for comment, e.g: ***ssh-keygen -f work_id_rsa***, this will create keys: [work_id_rsa, work_id_rsa.pub].

2. For account #2: Let's create another key for work account:
    ```bash
    # -f picks the file name of the new key pair
    ssh-keygen -f work_id_rsa
    ```
    - Same if you want to set passphrase you can do it, but using default here.
    - Generated keys are: [work_id_rsa, work_id_rsa.pub].

    > 💡 Pro Tip: Try to choose a descriptive naming for the key, like define the which work mail your refer to.

3. Add the ssh key to the ssh agent with:
    ```bash
    # hand the private key to the ssh agent so it is used for logins
    ssh-add ~/.ssh/id_ed25519_ahmedyousrisobhi
    # same for the work key
    ssh-add ~/.ssh/work_id_rsa
    ```

    > 📝 Note: You can verify the keys listed using command: ***ssh-add -l***

    > 📝 Note: ssh-add is used in the cases: The key is not the default one (~/.ssh/id_rsa or ~/.ssh/id_ed25519), and you use a custom SSH config with multiple IdentityFiles.

4. Add the ssh to the config file; This lets Git know which key to use per account:
    ```bash
    # GitHub account: AhmedYousriSobhi
    # nickname you type in the git URL; picks this block of settings
    Host github.com-ahmedyousrisobhi
        # the real server behind the nickname
        HostName github.com
        # GitHub always logs in as the user named git
        User git
        # the private key to use for this nickname
        IdentityFile ~/.ssh/id_ed25519_ahmedyousrisobhi
        # use only the key named above, not every key in the agent
        IdentitiesOnly yes
    
    # my work account
    # second nickname, for the work account
    Host github.com-work
        # same server, different key
        HostName github.com
        # the work private key
        IdentityFile ~/.ssh/work_id_rsa
        # again: offer only this key
        IdentitiesOnly yes
    ```
    - Using of `IdentitiesOnly yes`: 
      - Tells ssh to use only the key(s) explicitly listed under IdentityFile for this host — and ignore all other keys in the agent or defaults.
      - In case of removing it; When you connect to GitHub, SSH may try all keys loaded under `~/.ssh` in order until one matches. That’s inefficient and sometimes leads to `Too many authentication failures` error. 
      - Using it ensures no cross-contamination.

    > 📝 Note: this can work with gitlab, you need to change github to gitlab, can work with both at the same time too.

4. Copy the public key with to be added as a key in Github account:
    ```bash
    # print the PUBLIC key, to paste into the GitHub account settings
    cat ~/.ssh/id_ed25519_ahmedyousrisobhi.pub
    ```

5. To validate the connection, use:
    ```bash
    # test the login; -T means do not open a shell
    ssh -T git@github.com-ahmedyousrisobhi

    # Expected output: Hi ahmedyousrisobhi! You've successfully authenticated, but GitHub does not provide shell access.
    # This confirms your SSH key is correctly mapped to that GitHub user.
    ```

6. If you want to clone from personal, you use default ssh you copy from github
    ```bash
    # clone over SSH using the personal nickname from the config
    git clone git@github.com-ahmedyousrisobhi:AhmedYousriSobhi/aCupOfTea.git
    ```

    - If you want to use your work then:
        ```bash
        # same, with the work nickname (so the work key is used)
        git clone git@github.com-work:AhmedYousriSobhi/aCupOfTea.git
        ```

    > 📝 Note: You can clone the repo normally using its http url, then update the git remote url to the correct host. Illustrated in step #8.

7. When you clone a repo for the first time using this method you need to set the name and email so it won't use the default name and email which here is personal
    ```bash
    # set the author name for this clone only
    git config user.name "github account name"
    # set the author email for this clone only
    git config user.email "github email"
    ```

8. Change your Git remote to use this Host:
    ```bash
    # point origin at the SSH nickname host
    git remote set-url origin git@github.com-ahmedyousrisobhi:ahmedyousrisobhi/<repo-name>.git
    ```
    - To validate using: git remote -v

## How to Remove Last Pushed Commit ?
```bash
# 1. Remove last commit but keep the changes (so you can fix and recommit)
# This moves the branch pointer back by one commit, but your changes stay staged.
git reset --soft HEAD~1

# If you want them unstaged
# git reset HEAD

# 2. Remove last commit and discard the changes completely
# This rewinds history by one commit and throws away those changes.
git reset --hard HEAD~1

# 3. Push the corrected history to remote
# Since the commit is already pushed, you need to force push
git push origin HEAD --force
```

## How to Start New Branch from an Upstream Branch?
### Example Setup
- Your fork: origin
- The main/original repo: upstream
- You want to create a new branch (say feature-x) from an upstream branch (say dev)

### Steps
1. Make sure you have the latest refs from upstream; This updates your local knowledge of all upstream branches without modifying your working directory:
    ```bash
    # download upstream branches without changing your files
    git fetch upstream
    ```
2. Check which upstream branches exist:
    ```bash
    # list the remote branches Git knows about
    git branch -r
    ```
3. Create your new branch from the upstream branch:
    ```bash
    # create branch feature-x starting at upstream/dev and switch to it
    git checkout -b feature-x upstream/dev
    ```
    - This means:
        - Create a new branch called feature-x
        - Start it from the state of upstream/dev

4. Verify:
    ```bash
    # show the current branch and changed files
    git status
    # list local branches with the remote branch each one tracks
    git branch -vv
    ```

## Enable and Deploy Pages
This guide to enable and deploy pages in Github using Github actions.
1. Define Github action yml file.
2. Create the Sphinx quick start. 

### BrainStorming
The roles of each branch:

Branch|Role|
|-|-|
main|This is your source of truth: all your Markdown files, scripts, and configuration live here.</br>You edit docs here, commit, and push changes.</br>You never manually edit HTML or built artifacts here (those are generated).
gh-pages|This branch is purely for the generated output — the final HTML site that GitHub Pages serves publicly.</br>GitHub Pages doesn’t build your docs itself (except for simple Jekyll setups).
It just hosts whatever static files it finds in gh-pages (or /docs in the same branch, if configured that way).

So, the GitHub Actions workflow’s job is:
1. Build the documentation using Sphinx from main.
2. Push the resulting _build/html/ directory to the gh-pages branch.
3. GitHub Pages then serves that branch directly at:
https://<username>.github.io/<repo>/

That’s the reason the gh-pages branch must exist even if your actual source is somewhere else.

So the current structure will be:
```bash
── tips/
├── README.md
└── docs/
    ├── source/
    │   ├── conf.py
    │   ├── index.rst
    │   └── ...
    └── build/
```

> Issue: Referring the markdown guides to the be visible under `docs/source` directory, which will be solved by defining the abs path in the conf.py file.

> Tip: Best-practice to create a temp branch to develop the solution, then merge it with the main. But note there will be some modifications in the deploy-docs.yml below which creates the Github action.

### Steps
1. mkdir the docs directory, where it will be keeps using: `mkdir docs`
2. Initiate the Sphinx quick start using: `sphinx-quickstart`
    ```bash
    # ask a few questions and create a docs skeleton
    sphinx-quickstart 

    # Expected output:
    Welcome to the Sphinx 8.2.3 quickstart utility.

    Please enter values for the following settings (just press Enter to
    accept a default value, if one is given in brackets).

    Selected root path: .

    You have two options for placing the build directory for Sphinx output.
    Either, you use a directory "_build" within the root path, or you separate
    "source" and "build" directories within the root path.
    > Separate source and build directories (y/n) [n]: y

    The project name will occur in several places in the built documentation.
    > Project name: aCupOfTea
    > Author name(s): Ahmed Yousri Sobhi
    > Project release []: 1.0

    If the documents are to be written in a language other than English,
    you can select a language here by its language code. Sphinx will then
    translate text that it generates into that language.

    For a list of supported codes, see
    https://www.sphinx-doc.org/en/master/usage/configuration.html#confval-language.
    > Project language [en]: 

    Creating file ~/workspace/aCupOfTea/docs/source/conf.py.
    Creating file ~/workspace/aCupOfTea/docs/source/index.rst.
    Creating file ~/workspace/aCupOfTea/docs/Makefile.
    Creating file ~/workspace/aCupOfTea/docs/make.bat.

    Finished: An initial directory structure has been created.

    You should now populate your master file /home/asobhy/workflow/workspace/aCupOfTea/docs/source/index.rst and create other documentation
    source files. Use the Makefile to build the docs, like so:
    make builder
    where "builder" is one of the supported builders, e.g. html, latex or linkcheck.
    ```
3. Add the `docs/build` to `.gitignore` to avoid committing the build html.
    ```bash
    # create the file if it does not exist
    touch .gitignore

    # open it in the vi editor
    vi .gitignore

    # Ignore Sphinx build output
    docs/build/

    # Save and exit
    :wq!
    ```
4. Create the Github workflows directory for Github action definition:
    ```bash
    # create the folder (and parents); no error if it exists
    mkdir -p .github/workflows
    ```
5. Create the Github action using `deploy-docs.yml` file configuration:
    ```yml
    # the workflow name shown in the Actions tab
    name: Deploy Docs to GitHub Pages

    # when the workflow runs
    on:
      push:
        branches:
          - main
      # also allow a manual Run button
      workflow_dispatch:

    # what the workflow token may do
    permissions:
      contents: write

    # the list of jobs
    jobs:
      # one job, named deploy
      deploy:
        # the kind of machine that runs it
        runs-on: ubuntu-latest
        # the steps of the job, run in order
        steps:
          # step 1: get the repo files
          - name: Checkout repository
            uses: actions/checkout@v4

          # step 2: install Python
          - name: Set up Python
            uses: actions/setup-python@v5
            with:
              python-version: '3.11'

          # step 3: install the doc tools (myst-parser reads the Markdown pages)
          - name: Install dependencies
            run: |
              python -m pip install --upgrade pip
              pip install sphinx sphinx-rtd-theme myst-parser

          # step 4: build the HTML (-C docs: the Makefile is in the docs folder)
          - name: Build documentation
            run: |
              make -C docs html

          # step 5: publish the HTML
          - name: Deploy to gh-pages branch
            uses: peaceiris/actions-gh-pages@v4
            with:
              github_token: ${{ secrets.GITHUB_TOKEN }}
              publish_branch: gh-pages
              # where the build puts the HTML when source and build are separate
              publish_dir: ./docs/build/html
              # keep only one commit on gh-pages (no old history)
              force_orphan: true
    ```
6. Add the abs path to the markdown documentation in the docs/source/conf.py file:
    ```py
    # Imports
    # modules for paths and the import search path
    import os
    import sys

    # Add project root to sys.path so we can reference top-level folders
    # put the project root first, so its folders can be imported
    sys.path.insert(0, os.path.abspath('../..'))

    # load the Markdown parser; replaces the generated line extensions = []
    # (without it, step 7 makes the build crash)
    extensions = ['myst_parser']
    ```
7. To include a sample markdown in the webpage use:
    ```bash
    # inside the docs/source/index.rst file:
    .. include:: ../../README.md
       :parser: myst_parser.sphinx_
    ```
8. Verify by local html build inside the docs directory
    ```bash
    # go into the docs folder
    cd docs

    # build the HTML documentation
    make html
    ```
    - Note: make sure that myst-parser package is installed with pip. (Best practice to build a conda env for Sphinx to use.)

### Notes
1. In deploy-docs.yml file, This tells GitHub when to run the workflow.
    - push → run the workflow whenever someone pushes commits to a branch.

    ```yml
    on:
      push:
        branches:
          - main
    ```
2. In deploy-docs.yml, This tells Github which branch to fetch the docs from:
    ```yml
    jobs:
      deploy:
        runs-on: ubuntu-latest
        steps:
          - name: Checkout repository
            uses: actions/checkout@v4
            with:
              ref: main
    ```

## Handy Commands
- Visualize git branches, use:
    ```bash
    # one line per commit, drawn as a graph of all branches, with names
    git log --oneline --graph --all --decorate
    ```
- Reset a repo from the origin branch, use:
    ```bash
    # make the local branch equal to the remote one, dropping local work
    git reset --hard origin/<branch-name>
    ```

<!-- related-block -->
<div class="see-also">

**See also**

- [Git - Case Study](/programming/version-control/case-study.md) — Two Git situations worked through, syncing a fork with an updated branch of another repo and reviewing a merged PR on your own commit.
- [Git CLI](/programming/version-control/git-cli.md) — The GitHub CLI (gh) from the terminal: install it, sign in, open issues, pull requests and releases, clone, and replace a broken SSH key.
- [Tips - Version Control - Git](/tips/version-control-git.md) — Git tips, including how to remove a commit from a repo and a ready-made .gitignore for Python, virtual environments, Conda and Jupyter.
- [Version Control: Git, GitHub and How to Undo](/programming/version-control/README.md) — What version control gives you, how Git and GitHub fit together, and which page to open when a Git situation gets messy.

</div>
<!-- related-block -->
<div class="mentioned-in">

**Mentioned in**

- [Git CLI](/programming/version-control/git-cli.md) — The GitHub CLI (gh) from the terminal: install it, sign in, open issues, pull requests and releases, clone, and replace a broken SSH key.
- [Version Control: Git, GitHub and How to Undo](/programming/version-control/README.md) — What version control gives you, how Git and GitHub fit together, and which page to open when a Git situation gets messy.

</div>
