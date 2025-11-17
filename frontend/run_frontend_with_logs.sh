#!/bin/bash
# Linux/Mac用 Next.js フロントエンドサーバー起動スクリプト（ログ出力機能付き）

echo "============================================================"
echo "Creative Hack Frontend Server with Logging (Linux/Mac)"
echo "============================================================"

# Pythonの確認
if ! command -v python3 &> /dev/null; then
    if ! command -v python &> /dev/null; then
        echo "エラー: Python が見つかりません。Pythonをインストールしてください。"
        exit 1
    else
        PYTHON_CMD="python"
    fi
else
    PYTHON_CMD="python3"
fi

echo "使用するPython: $PYTHON_CMD"

# スクリプトの実行
echo "フロントエンドサーバーをログ出力機能付きで起動しています..."
$PYTHON_CMD run_frontend_with_logs.py

echo "スクリプトが終了しました。"
