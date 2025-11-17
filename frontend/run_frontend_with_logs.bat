@echo off
REM Windows用 Next.js フロントエンドサーバー起動スクリプト（ログ出力機能付き）

echo ============================================================
echo Creative Hack Frontend Server with Logging (Windows)
echo ============================================================

REM Pythonの確認
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo エラー: Python が見つかりません。Pythonをインストールしてください。
    pause
    exit /b 1
)

REM スクリプトの実行
echo フロントエンドサーバーをログ出力機能付きで起動しています...
python run_frontend_with_logs.py

pause
