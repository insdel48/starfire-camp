#!/bin/bash
# 用法：jobs/run.sh 任务名...   并行 5 个跑 Codex 画图
cd "$(dirname "$0")/.."
printf '%s\n' "$@" | xargs -P 5 -I{} bash -c 'codex-worker raw/{} "$(cat jobs/{}.txt)" > raw/{}/_log.txt 2>&1; echo "done {} $(ls raw/{}/*.png 2>/dev/null | wc -l)"'
