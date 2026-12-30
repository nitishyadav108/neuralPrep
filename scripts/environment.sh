# Sourced only by project subprocesses. Never source this from a shell profile.
ROOT=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)
if [ "${ROOT##*/}" = scripts ]; then ROOT=${ROOT%/*}; fi
[ -f "$ROOT/backend/package.json" ] && [ -f "$ROOT/frontend/package.json" ] || { echo "Invalid NeuralPrep folder" >&2; exit 1; }
umask 077
export ROOT
export HOME="$ROOT/.local/home" TMPDIR="$ROOT/.local/tmp" TMP="$ROOT/.local/tmp" TEMP="$ROOT/.local/tmp"
export XDG_CACHE_HOME="$ROOT/.local/cache" XDG_CONFIG_HOME="$ROOT/.local/config" XDG_DATA_HOME="$ROOT/.local/data"
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export npm_config_cache="$ROOT/.local/npm-cache" npm_config_userconfig="$ROOT/.local/config/npmrc"
export npm_config_globalconfig="$ROOT/.local/config/npm-global" npm_config_prefix="$ROOT/.local/npm-prefix"
export npm_config_update_notifier=false npm_config_engine_strict=true npm_config_fund=false
export PLAYWRIGHT_BROWSERS_PATH="$ROOT/.local/browsers" NODE_COMPILE_CACHE="$ROOT/.local/node-cache"
unset NODE_OPTIONS
mkdir -p "$HOME" "$TMPDIR" "$XDG_CACHE_HOME" "$XDG_CONFIG_HOME" "$npm_config_cache"
check_neuralprep_node() {
  /usr/local/bin/node -e 'if(process.version!=="v24.19.0"||process.arch!=="arm64")throw Error("NeuralPrep needs ARM64 Node 24.19.0")'
}
