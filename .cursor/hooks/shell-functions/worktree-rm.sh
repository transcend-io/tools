# Safely remove worktrees or files/directories within worktrees
# Only operates on paths inside the tools repo's .worktrees/ to protect the main workspace
#
# Usage:
#   worktree-rm fix-branch                    # Remove .worktrees/fix-branch worktree
#   worktree-rm .worktrees/fix-branch         # Remove specific worktree
#   worktree-rm                               # Remove current worktree (if in .worktrees/)
#   worktree-rm node_modules                  # Remove node_modules in current worktree
#   worktree-rm fix-branch/node_modules       # Remove path in specific worktree
worktree-rm() {
  local repo_dir
  repo_dir="$(_tools_repo_main_root worktree-rm)" || return 1

  local worktrees_dir
  worktrees_dir="$(_tools_resolve_path "${repo_dir}/.worktrees")"
  if [[ -z "${worktrees_dir}" || ! -d "${worktrees_dir}" ]]; then
    echo "⚠️  No .worktrees/ directory in ${repo_dir}"
    return 0
  fi

  local current_dir in_worktree=false
  current_dir="$(pwd -P)"
  if [[ "${current_dir}" == "${worktrees_dir}/"* ]]; then
    in_worktree=true
  fi

  local target="$1"
  if [[ -z "${target}" ]]; then
    if [[ "${in_worktree}" != true ]]; then
      echo "❌ ERROR: Pass a worktree name or path, or run from inside a worktree"
      return 1
    fi
    local after_worktrees="${current_dir#"${worktrees_dir}/"}"
    target="${worktrees_dir}/${after_worktrees%%/*}"
  elif [[ "${target}" == /* ]]; then
    :
  elif [[ "${target}" == .worktrees/* ]]; then
    target="${repo_dir}/${target}"
  elif [[ "${in_worktree}" == true && ( -e "${target}" || -L "${target}" ) ]]; then
    target="${current_dir}/${target}"
  elif [[ -e "${worktrees_dir}/${target}" || -L "${worktrees_dir}/${target}" ]]; then
    target="${worktrees_dir}/${target}"
  else
    target="${current_dir}/${target}"
  fi

  if [[ ! -e "${target}" && ! -L "${target}" ]]; then
    echo "⚠️  Path does not exist: ${target}"
    return 0
  fi

  local resolved
  resolved="$(_tools_resolve_path "${target}")"

  if [[ -z "${resolved}" || "${resolved}" != "${worktrees_dir}/"* ]]; then
    echo "❌ ERROR: worktree-rm can only operate on paths within .worktrees/"
    echo "   Target:   ${target}"
    echo "   Resolved: ${resolved}"
    echo "   Expected: ${worktrees_dir}/*"
    echo ""
    echo "   This command is blocked to protect your working directory."
    return 1
  fi

  local worktree_name="${resolved#"${worktrees_dir}/"}"
  worktree_name="${worktree_name%%/*}"
  local worktree_path="${worktrees_dir}/${worktree_name}"

  # If we're currently in the directory we're trying to remove, cd out first
  if [[ "${current_dir}" == "${resolved}" || "${current_dir}" == "${resolved}/"* ]]; then
    echo "📂 Moving out of target directory..."
    cd "${repo_dir}" 2>/dev/null || cd ~ || return 1
  fi

  if [[ "${resolved}" == "${worktree_path}" ]]; then
    echo "🧹 Removing worktree: ${resolved}"
    if git -C "${repo_dir}" worktree remove "${resolved}" --force 2>/dev/null; then
      echo "✅ Worktree removed successfully"
    else
      echo "📁 Not a registered git worktree, removing directory..."
      rm -rf "${resolved}"
      echo "✅ Directory removed"
    fi
    git -C "${repo_dir}" worktree prune 2>/dev/null
  else
    echo "🧹 Removing: ${resolved}"
    if rm -rf "${resolved}"; then
      echo "✅ Removed successfully"
    else
      echo "❌ Failed to remove: ${resolved}"
      return 1
    fi
  fi

  echo "🎉 Cleanup complete"
}
