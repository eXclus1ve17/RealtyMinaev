#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f build.py ]; then python3 -B build.py; fi
python3 -B qa/testpack.py
python3 -B qa/check.py
git diff --cached --check --diff-filter=A -- '*.py' '*.md' '*.sh'
