<!-- related-block -->
<nav class="crumbs" aria-label="Breadcrumb"><a href="#/tips/">Tips</a> <a class="palace-pin" href="#/.docs/generated/explore/map?from=tips/version-control-git">📍 Find in the palace</a></nav>

# Tips - Version Control - Git

<!-- related-block -->
<div class="reading-time">2 min read · Updated 17 Dec 2026</div>


## Remove Commit from a Repo
- Our case is that, we want to remove an old commit from the repo, but to keep the main commit persists.
1. Get the git log using:
    ```bash
    # one line per commit: short id and message, newest first
    git log --oneline

    # Output Example:
    abc1234 (HEAD -> main)   Your latest commit
    def5678                   Commit you want to delete
    ```
2. Use an interactive rebase to edit history. You want to rebase to two commits back (to edit the one before the latest):
    ```bash
    # open an editor listing the last 2 commits so you can change or drop them
    git rebase -i HEAD~2
    ```
3. In the interactive editor, it should be something like:
    ```bash
    # pick = keep the commit as it is
    pick def5678 Commit to delete
    pick abc1234 Your latest commit
    ```
    - Change it to:
        ```bash
        # drop = remove that commit from the history
        drop def5678 Commit to delete
        pick abc1234 Your latest commit
    ```
4. Force-push the new history to GitHub
    ```bash
    # overwrite main on GitHub with your rewritten history (the old commits are lost there)
    git push origin main --force
    ```
- Optional Backup Before Starting:
    ```bash
    # make a new branch that keeps the old history, and publish it as a safety copy
    git checkout -b backup-before-rebase
    git push origin backup-before-rebase
    ```

## .gitignore
A .gitignore should usually ignore:
- generated artifacts,
- caches,
- secrets,
- large binaries,
- environment-specific files.

An example for `.gitignore` file content:</br>
```bash
# =========================
# Python cache / bytecode
# =========================
__pycache__/
*.py[cod]
*$py.class

# =========================
# Virtual environments
# =========================
.env
.venv
venv/
ENV/
env/

# =========================
# Conda / Mamba environments
# =========================
conda-meta/
*.conda
*.tar.bz2

# =========================
# Jupyter Notebook
# =========================
.ipynb_checkpoints/

# =========================
# Logs
# =========================
*.log
logs/

# =========================
# Build / distribution
# =========================
build/
dist/
*.egg-info/
.eggs/

# =========================
# PyTorch model artifacts
# =========================
*.pth
*.pt
*.ckpt
checkpoints/
weights/

# =========================
# Dataset / generated data
# =========================
data/
datasets/
outputs/
results/
predictions/

# =========================
# IDE / Editor
# =========================
.vscode/
.idea/
*.swp
*.swo

# =========================
# OS files
# =========================
.DS_Store
Thumbs.db

# =========================
# Testing / coverage
# =========================
.pytest_cache/
.coverage
htmlcov/

# =========================
# Temporary files
# =========================
tmp/
temp/
*.tmp

# =========================
# Environment variables
# =========================
.env.*
!.env.example

# =========================
# FastAPI / Uvicorn
# =========================
*.pid

# =========================
# Mypy / Ruff / Pyright
# =========================
.mypy_cache/
.ruff_cache/
.pyright/

# =========================
# Ignore local secrets
# =========================
secrets/
credentials/
*.pem
*.key
```

<!-- related-block -->
<div class="see-also">

**See also**

- [Git - Know How?](/programming/version-control/know-how.md) — How-to recipes for Git and GitHub, such as the fork, modify, pull request and merge workflow, managing multiple users, removing a pushed commit and branching from upstream.
- [Git CLI](/programming/version-control/git-cli.md) — The GitHub CLI (gh) from the terminal: install it, sign in, open issues, pull requests and releases, clone, and replace a broken SSH key.

</div>
