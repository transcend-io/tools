# Shared checks for the tools-* and worktree-* safe commands.
#
# The tools repo is identified by its git remotes, not by its folder name or
# location, so a clone or worktree in any directory works. A fork needs a
# remote (such as `upstream`) that points at transcend-io/tools.
#
# These run in both bash and zsh. Avoid zsh's special names (`path`, `status`).

# Succeeds when a remote of the repo at $1 points at transcend-io/tools.
# Matches HTTPS, SSH, and SSH host-alias URLs.
_tools_repo_has_remote() {
  git -C "$1" remote -v 2>/dev/null |
    awk '{ print tolower($2) }' |
    grep --quiet --extended-regexp '[:/]transcend-io/tools(\.git)?/?$'
}

# Prints an absolute, symlink-free form of $1. A symlink resolves to its own
# location, not its target, because that is what `rm` removes.
_tools_resolve_path() {
  local target="$1" parent
  if [[ -d "${target}" && ! -L "${target}" ]]; then
    (CDPATH='' cd -- "${target}" >/dev/null 2>&1 && pwd -P)
  else
    parent="$(CDPATH='' cd -- "$(dirname -- "${target}")" >/dev/null 2>&1 && pwd -P)" || return 1
    printf '%s/%s\n' "${parent%/}" "$(basename -- "${target}")"
  fi
}

# Prints the root of the checkout containing $PWD (a linked worktree's own
# root when inside one). Fails unless that checkout is the tools repo.
# $1 is the calling command's name, for error messages.
_tools_repo_toplevel() {
  local name="$1" toplevel
  toplevel="$(git rev-parse --show-toplevel 2>/dev/null)"
  if [[ -z "${toplevel}" ]]; then
    echo "❌ ERROR: ${name} must be run inside a checkout of transcend-io/tools" >&2
    echo "   Current directory: ${PWD}" >&2
    return 1
  fi
  if ! _tools_repo_has_remote "${toplevel}"; then
    echo "❌ ERROR: ${name} can only be run within the tools repo" >&2
    echo "   Current repo: ${toplevel}" >&2
    echo "   No git remote points at transcend-io/tools." >&2
    echo "" >&2
    echo "   This command is blocked to protect other repositories." >&2
    return 1
  fi
  _tools_resolve_path "${toplevel}"
}

# Prints the root of the tools repo's main checkout, even from a linked worktree.
_tools_repo_main_root() {
  local name="$1" toplevel main_root
  toplevel="$(_tools_repo_toplevel "${name}")" || return 1
  main_root="$(git -C "${toplevel}" worktree list --porcelain 2>/dev/null | sed -n '1s/^worktree //p')"
  if [[ -z "${main_root}" || ! -d "${main_root}" ]]; then
    echo "❌ ERROR: ${name} could not find the main checkout of ${toplevel}" >&2
    return 1
  fi
  _tools_resolve_path "${main_root}"
}
