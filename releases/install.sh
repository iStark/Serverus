#!/bin/sh
# Serverus 0.17.0. Run with sh, or pass options after sh -s --.
(
    set -eu
    umask 077
    base='https://raw.githubusercontent.com/iStark/Serverus/v0.17.0/releases'
    case "$(uname -s)/$(uname -m)" in
        Linux/x86_64|Linux/amd64) platform=Linux-x64; sha=4ac111cdfc5f0d8cf05d51e60bd2ba2d53e58a0f0cbc01ce56c8763c20989213 ;;
        Linux/aarch64|Linux/arm64) platform=Linux-arm64; sha=fc818c2ccd1d793149f30083a2b75276149729c5b36af7a9e30044e9dca91da4 ;;
        Darwin/x86_64) platform=macOS-x64; sha=cf8eea1b729f0c252d0129fe8d25ee26025f74d6a3ee811582f3836c4c39be97 ;;
        Darwin/arm64) platform=macOS-arm64; sha=f88f83b3ed4bf28541f9124ff28935a0674dd0755c2d132528576f603d6e9eb7 ;;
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
