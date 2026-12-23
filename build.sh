#!/usr/bin/env bash
set -euo pipefail

# 工作区根目录
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CODE_DIR="$ROOT_DIR/code"
OUTPUT_FILE="$ROOT_DIR/dist/index.html"

if [ ! -d "$CODE_DIR" ]; then
  echo "错误：未找到源码目录 $CODE_DIR" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "错误：未检测到 npm，请先安装 Node.js (>=20.19.0 或 >=22.12.0)" >&2
  exit 1
fi

if [ ! -d "$CODE_DIR/node_modules" ]; then
  echo "未检测到 node_modules，正在安装依赖..."
  npm --prefix "$CODE_DIR" install --no-audit --no-fund
fi

echo "正在编译单文件 HTML 并压缩混淆内嵌 JS..."
npm --prefix "$CODE_DIR" run build:obfuscate

echo "构建完成: $OUTPUT_FILE"
