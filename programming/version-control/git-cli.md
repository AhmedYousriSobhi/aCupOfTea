---
id: git-cli
summary: Using Git and the GitHub CLI from the terminal, with SSH key setup, managing several users and undoing the last pushed commit.
type: guide
domains: [software-engineering]
relations:
  related: [git-know-how]
---
# Git CLI
In the context of Git, "gh" refers to the GitHub CLI tool, which is a command-line interface for interacting with GitHub repositories. It provides a convenient way to manage GitHub-specific features, such as issues, pull requests, and releases, directly from your terminal. The GitHub CLI is available for macOS, Windows, and Linux, and it can be installed using a package manager or by downloading the binary from the GitHub CLI website.

## Table of Contents
- [Git](#git)
  - [Table of Contents](#table-of-contents)
  - [Command Line Interface (CLI)](#command-line-interface-cli)
    - [CLI Benefits](#cli-benefits)
    - [HTTP vs CLI Cloning](#http-vs-cli-cloning)
    - [Usage Examples](#usage-examples)
    - [How to Use?](#how-to-use)
  - [Git Steps - SSH Key Configuration](#git-steps---ssh-key-configuration)
  - [Git Steps to Manage Multiple Users](#git-steps-to-manage-multiple-users)
  - [How to Remove Last Pushed Commit ?](#how-to-remove-last-pushed-commit-)
  - [Classic GitHub Workflow (Fork -\> Modify -\> Pull Request -\> Merge)](#classic-github-workflow-fork---modify---pull-request---merge)
    - [Step-1: Fork](#step-1-fork)
    - [Step-2: Clone and Modify](#step-2-clone-and-modify)
    - [Step-3: Open a Pull Request (PR)](#step-3-open-a-pull-request-pr)
    - [Step-4: Merge (in repo A)](#step-4-merge-in-repo-a)
    - [Workflow Diagram](#workflow-diagram)
  - [Situation - Sync Repo-A/dev with Fork Repo-B/dev-updated](#situation---sync-repo-adev-with-fork-repo-bdev-updated)
    - [Objective](#objective)
    - [Should I Sync My Fork Before Opening a PR, or just create PR as-is?](#should-i-sync-my-fork-before-opening-a-pr-or-just-create-pr-as-is)
    - [Solution - Best Practice](#solution---best-practice)
  - [Situation - Reviewing Merge PR to my Commit](#situation---reviewing-merge-pr-to-my-commit)
    - [Objective](#objective-1)
    - [Solution - Best Practice](#solution---best-practice-1)
  - [Handy Commands](#handy-commands)
  - [To be Cont....](#to-be-cont)

## CLI Benefits
Here are some of the benefits of using the GitHub CLI:

|Benefit|Details|
|-|-|
|Efficiency| It allows you to perform GitHub tasks without having to switch between the terminal and a web browser.
|Automation| You can use scripts to automate repetitive tasks, such as creating issues or updating pull requests.
|Customization| You can create custom aliases and extensions to personalize your GitHub CLI experience.

## HTTP vs CLI Cloning
`gh repo clone` is not a different way to download a repository: it runs `git clone` for you. The speed and the reliability are the same. What it adds is convenience:

|Feature|	git clone|	gh repo clone|
|-|-|-|
|What you type|	The full address|	`OWNER/REPO` is enough|
|Protocol|	The one in the address you typed|	Your setting, shown by `gh config get git_protocol`|
|Private repositories|	Yes, once Git has your SSH key or token|	Yes, once `gh auth login` is done|
|Cloning a fork|	You add the original repository yourself|	Adds it as a remote named `upstream`|

## Usage Examples
Here are some examples of how to use the GitHub CLI:

|Action|Command|
|-|-|
|Create an issue| gh issue create --title "Short title" --body "Describe the issue here"
|List open pull requests| gh pr list
|Create a new release| gh release create v1.0.0 --title "Version 1.0.0"

Here is an example of how to clone a repository using gh repo clone:
```bash
# download the repository into a new folder named Hello-World
gh repo clone octocat/Hello-World
```

This will clone the octocat/Hello-World repository into the current directory. If you want to clone the repository to a different directory, you can specify the directory name as an argument to the gh repo clone command. For example, the following command will clone the octocat/Hello-World repository to the directory named hello:
```bash
# same repository, into a folder named hello
gh repo clone octocat/Hello-World hello
```

## How to Use GitHub CLI?
Here are the general steps on how to use the GitHub CLI:

1. Install the GitHub CLI:

    -  For macOS, download the binary from the GitHub CLI website or use Homebrew to install it.
    -  For Windows, download the installer from the GitHub CLI website or use Chocolatey to install it.
    -  For Linux, use your distribution's package manager to install the GitHub CLI package.

2. Authenticate with GitHub:
    - Open a terminal window and run the command gh auth login.
    - Follow the on-screen instructions to sign in to your GitHub account.
    - GitHub CLI will store your credentials securely.

3. Use GitHub CLI commands:
    - There are many different GitHub CLI commands available for managing issues, pull requests, repositories, and other GitHub features.
    - You can find a list of all available commands by running the command gh help.
    - For help with a specific command, run the command gh help <command>.

4. Customize your GitHub CLI experience:
    - You can create custom aliases for frequently used commands.
    - You can install extensions to add additional features to GitHub CLI.
    - You can configure GitHub CLI settings to personalize your experience.

Here are some examples of how to use GitHub CLI commands:
- Create an issue: gh issue create --title "Short title" --body "Describe the issue here"
- List open pull requests: gh pr list
- Create a new release: gh release create v1.0.0 --title "Version 1.0.0"
- Clone a repository: gh repo clone octocat/Hello-World

For more information on the GitHub CLI, please refer to the official documentation: https://github.com/cli/cli

## Git Steps - SSH Key Configuration

1. In case of any unwanted SSH Key file, Start by removing them:
    - Open a terminal window and navigate to the directory where your SSH key files are stored.
    - Locate the id_ed25519 and id_ed25519.pub files (id_rsa and id_rsa.pub if an older OpenSSH made them).
    - Check first that no other server uses this key: deleting it locks you out of every machine that knows it.
    - Delete both files using the rm command.
    - For example, to delete the id_ed25519 and id_ed25519.pub files, you would run the following commands:
```
# delete the private key file (rm = remove, no recycle bin)
rm ~/.ssh/id_ed25519
# delete the matching public key file
rm ~/.ssh/id_ed25519.pub
```
2. Remove the SSH key from your GitHub account:
    - Go to your GitHub account settings.
    - Click on the "SSH and GPG keys" tab.
    - Find the SSH key that you want to remove and click on the "Delete key" button.

3. Re-generate the SSH key:
    - Open a terminal window and run the following command:
```bash
# generate a new SSH key pair; it asks where to save it
ssh-keygen
```

- When prompted, enter a filename for the key pair.
- Then, enter a passphrase for the key. This is optional, but it is recommended for security reasons.
- Your SSH key pair will be generated.
- With the default name, the public key will be saved to a file called id_ed25519.pub, and the private key will be saved to a file called id_ed25519.

4. Add the public key to your GitHub account:
    - Copy the contents of the id_ed25519.pub file to your clipboard.
    - Go to your GitHub account settings.
    - Click on the "SSH and GPG keys" tab.
    - Click on the "New SSH key" button.
    - Paste the contents of your clipboard into the "Key" field.
    - Give your key a title, such as "My new SSH key for GitHub".
    - Click on the "Add SSH key" button.

5. Tell Git which key to use (only needed when the key does not have the default name), and tell GitHub CLI to use SSH:
    - Open a terminal window and run the following commands:

```bash
# make Git call ssh with this key file for all repos of this user
git config --global core.sshCommand "ssh -o IdentityFile=$HOME/.ssh/id_ed25519"
# make gh clone over SSH instead of HTTPS
gh config set git_protocol ssh
```
- Git, and so GitHub CLI, will now use the id_ed25519 key for SSH authentication.

6. Retry the gh command:
    - Once you have completed these steps, you should be able to retry the gh command without any errors.

This process will ensure that you start with a fresh set of SSH keys and that your GitHub account is properly configured to use them.
