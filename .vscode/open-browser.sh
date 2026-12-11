#!/usr/bin/env bash
URL="${1:-http://localhost:4300}"
PORT="${URL##*:}"
PORT="${PORT%%/*}"

until nc -z localhost "$PORT" 2>/dev/null; do sleep 1; done

if pgrep -xq "Google Chrome"; then
  osascript <<APPLESCRIPT
tell application "Google Chrome"
  repeat with w in windows
    set i to 0
    repeat with t in tabs of w
      set i to i + 1
      if URL of t starts with "$URL" then
        set active tab index of w to i
        set index of w to 1
        tell t to reload
        activate
        return
      end if
    end repeat
  end repeat
  if (count of windows) = 0 then make new window
  tell front window to make new tab with properties {URL:"$URL"}
  activate
end tell
APPLESCRIPT
else
  open "$URL"
fi
