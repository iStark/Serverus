#!/bin/sh
# Serverus 0.10.0. Run with sh, or pass options after sh -s --.
(
    set -eu
    umask 077
    base='https://raw.githubusercontent.com/iStark/Serverus/v0.10.0/releases'
    case "$(uname -s)/$(uname -m)" in
        Linux/x86_64|Linux/amd64) platform=Linux-x64; sha=23bfdb2a58afce4962b817fedbda1a9cf06daa551021d2a8b94222d92f3dbab1 ;;
        Linux/aarch64|Linux/arm64) platform=Linux-arm64; sha=e04ccf63e1f530eb450a85af59a0ee72a1488a60eade63d67522f4614dec44cf ;;
        Darwin/x86_64) platform=macOS-x64; sha=ef76c13db4d4466b9d6901b4cae9a2040cfa4b5a038d5a544b9dda6276d01a32 ;;
        Darwin/arm64) platform=macOS-arm64; sha=e3cf380db2c789dd6a0fc05705eeb6f6a5b4b8715132240fc7cb04dc0b96fc6b ;;
        *) echo "Unsupported platform: $(uname -sm)" >&2; exit 1 ;;
    esac
    agent=false
    if [ "${1-}" = --agent ]; then
        if [ "$#" != 1 ] || [ "$(uname -s)" != Linux ]; then
            echo 'Use --agent alone on a Linux host with user systemd.' >&2
            exit 1
        fi
        agent=true
        shift
    elif [ "$#" = 0 ] && { [ "$(uname -s)" = Darwin ] || [ -n "${DISPLAY-}${WAYLAND_DISPLAY-}" ]; }; then
        set -- --shortcut
    fi
    temp=$(mktemp -d "${TMPDIR:-/tmp}/serverus.XXXXXXXX")
    trap 'rm -f -- "$temp/serverus.tar.gz" "$temp/Serverus/serverus"; rmdir "$temp/Serverus" "$temp" 2>/dev/null || :' EXIT
    trap 'exit 1' HUP INT TERM
    archive="$temp/serverus.tar.gz"
    curl -fsSL --proto '=https' --proto-redir '=https' --retry 2 -o "$archive" "$base/Serverus-$platform.tar.gz"
    if command -v sha256sum >/dev/null 2>&1; then
        actual=$(sha256sum < "$archive")
    else
        actual=$(shasum -a 256 < "$archive")
    fi
    if [ "${actual%% *}" != "$sha" ]; then
        echo 'Serverus SHA-256 mismatch.' >&2
        exit 1
    fi
    tar -xzf "$archive" -C "$temp" Serverus/serverus
    "$temp/Serverus/serverus" install "$@"
    if [ "$agent" = true ]; then
        "$HOME/.local/bin/serverus" install-agent
    fi
)
