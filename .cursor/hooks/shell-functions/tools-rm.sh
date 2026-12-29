# Safe rm command that only operates on paths within the current tools checkout
# Prevents accidental deletion of files outside the repository
#
# Usage:
#   tools-rm dist                     # Remove dist/ in current directory
#   tools-rm packages/cli/dist        # Remove specific path
#   tools-rm node_modules .turbo      # Remove multiple paths
tools-rm() {
  if [[ $# -eq 0 ]]; then
    echo "❌ ERROR: tools-rm requires at least one path argument"
    echo "   Usage: tools-rm <path> [path...]"
    return 1
  fi

  local repo_dir
  repo_dir="$(_tools_repo_toplevel tools-rm)" || return 1

  local target abs_target
  local -a abs_targets=()
  for target in "$@"; do
    if [[ ! -e "${target}" && ! -L "${target}" ]]; then
      echo "⚠️  Path does not exist: ${target}"
      continue
    fi

    abs_target="$(_tools_resolve_path "${target}")"

    if [[ "${abs_target}" == "${repo_dir}" ]]; then
      echo "❌ ERROR: Cannot remove the tools repo root directory"
      return 1
    fi

    if [[ -z "${abs_target}" || "${abs_target}" != "${repo_dir}/"* ]]; then
      echo "❌ ERROR: tools-rm can only remove paths within the tools repo"
      echo "   Target:     ${target}"
      echo "   Resolved:   ${abs_target}"
      echo "   Tools repo: ${repo_dir}"
      echo ""
      echo "   This command is blocked to protect files outside the repository."
      return 1
    fi

    abs_targets+=("${abs_target}")
  done

  for abs_target in "${abs_targets[@]}"; do
    echo "🧹 Removing: ${abs_target}"
    if rm -rf "${abs_target}"; then
      echo "✅ Removed successfully"
    else
      echo "❌ Failed to remove: ${abs_target}"
      return 1
    fi
  done
}
