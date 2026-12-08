#!/bin/sh
# Runs the engine tests with Node if available, otherwise macOS's built-in JavaScriptCore.
cd "$(dirname "$0")/.."
if command -v node >/dev/null 2>&1; then
  exec node tests/engine.test.js
fi
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
exec "$JSC" -m tests/engine.test.js
