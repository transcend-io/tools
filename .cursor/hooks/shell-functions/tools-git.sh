# Safe git command that only runs within a checkout of the tools repo
# Prevents accidental git operations in other repositories
#
# Usage:
#   tools-git status
#   tools-git add -A && tools-git commit -m "fix: message"
#   tools-git push origin branch-name
tools-git() {
  _tools_repo_toplevel tools-git >/dev/null || return 1

  # Block pushes to protected branches
  if [[ "$1" == "push" ]]; then
    local current_branch
    current_branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
    if [[ "${current_branch}" == "main" || "${current_branch}" == "dev" ]]; then
      echo "❌ ERROR: tools-git push is blocked on the '${current_branch}' branch"
      echo "   Push to a feature branch instead."
      return 1
    fi
  fi

  git "$@"
}
