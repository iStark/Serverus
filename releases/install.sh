#!/bin/sh
# Serverus 0.14.0. Run with sh, or pass options after sh -s --.
(
    set -eu
    umask 077
    base='https://raw.githubusercontent.com/iStark/Serverus/v0.14.0/releases'
    case "$(uname -s)/$(uname -m)" in
        Linux/x86_64|Linux/amd64) platform=Linux-x64; sha=3d1b6154bd7bd0161cbb36838d460074f70f4a420e2f30e76c90262e49831568 ;;
        Linux/aarch64|Linux/arm64) platform=Linux-arm64; sha=2f57506c47731bf2f91669b045da7e2203725badb8d7a4e9aa66c1dcc9f574db ;;
        Darwin/x86_64) platform=macOS-x64; sha=59730eb0cdd032fea56a082ab30703a1bf99421c0cab96afca51c418c40a2779 ;;
        Darwin/arm64) platform=macOS-arm64; sha=a9bd3211071c03f0461bf5b38b0d6fc942cb4a3bbf43483722497c0c42e39192 ;;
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
