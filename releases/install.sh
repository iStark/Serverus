#!/bin/sh
# Serverus 0.20.0. Run with sh, or pass options after sh -s --.
(
    set -eu
    umask 077
    base='https://raw.githubusercontent.com/iStark/Serverus/v0.20.0/releases'
    case "$(uname -s)/$(uname -m)" in
        Linux/x86_64|Linux/amd64) platform=Linux-x64; sha=3b3a42a4eabe3c3a45f1f9f160b58f1c7285d9fad2b9354d3e288fd34b7e4287 ;;
        Linux/aarch64|Linux/arm64) platform=Linux-arm64; sha=c5020c876d38eaacd4082e940375afc43a37ee52af2c06a5b0bbbce85f5367b2 ;;
        Darwin/x86_64) platform=macOS-x64; sha=9524820e5d593ada9fffc73753176d92bb35f95cdd3683e8f367bc1bb4eda25c ;;
        Darwin/arm64) platform=macOS-arm64; sha=ad5111ec4f69737249e7eacd2d511048dd0db255a38621fe1669f93f0b102e61 ;;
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
