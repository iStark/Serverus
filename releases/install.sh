#!/bin/sh
# Serverus 0.15.0. Run with sh, or pass options after sh -s --.
(
    set -eu
    umask 077
    base='https://raw.githubusercontent.com/iStark/Serverus/v0.15.0/releases'
    case "$(uname -s)/$(uname -m)" in
        Linux/x86_64|Linux/amd64) platform=Linux-x64; sha=317e5e9af9b9c3e06dff935c22e812901fe9859962b3641fa767fb5f0f4e7311 ;;
        Linux/aarch64|Linux/arm64) platform=Linux-arm64; sha=56ae9c47e0614313bf00cc656b7330d371487bd2cdd30e876efa1a0dc4bd0f47 ;;
        Darwin/x86_64) platform=macOS-x64; sha=ee9f34c871e46f46273163edf0901aaee4adb7bbd2d3589450e32d38e5bb0bd6 ;;
        Darwin/arm64) platform=macOS-arm64; sha=eefe52f71e25340a507554d073d84ffb7ef1282ad62dab35d92e987173665faf ;;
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
