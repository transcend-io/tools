# Safe git command that only runs in worktrees under the tools repo's .worktrees/
# Prevents accidental git operations in the main working directory
#
# Usage:
#   cd .worktrees/fix-branch && worktree-git checkout -B branch origin/branch
#   cd .worktrees/fix-branch && worktree-git add -A && worktree-git commit -m "fix: message"
#   cd .worktrees/fix-branch && worktree-git push origin branch-name
worktree-git() {
  local toplevel main_root worktrees_dir
  toplevel="$(_tools_repo_toplevel worktree-git)" || return 1
  main_root="$(_tools_repo_main_root worktree-git)" || return 1
  worktrees_dir="$(_tools_resolve_path "${main_root}/.worktrees")"

  if [[ -z "${worktrees_dir}" || "${toplevel}" != "${worktrees_dir}/"* ]]; then
    echo "❌ ERROR: worktree-git can only be run in a worktree under .worktrees/"
    echo "   Current checkout: ${toplevel}"
    echo "   Expected:         ${main_root}/.worktrees/*"
    echo ""
    echo "   This command is blocked to protect your working directory."
    echo "   Create a worktree first: git worktree add .worktrees/fix-{name} origin/{branch}"
    return 1
  fi
  git "$@"
}
