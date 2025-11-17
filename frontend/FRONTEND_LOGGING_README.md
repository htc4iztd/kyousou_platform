# フロントエンドサーバー ログ出力機能付き起動スクリプト

Next.jsフロントエンドアプリをバックエンドでログファイル出力機能付きで起動するためのスクリプト集です。

## 概要

このスクリプトは以下の機能を提供します：

- Next.js開発サーバーの起動
- リアルタイムログ出力（コンソール + ファイル）
- 日時付きログファイルの自動生成
- 依存関係の自動チェック
- クロスプラットフォーム対応

## ファイル構成

```
frontend/
├── run_frontend_with_logs.py    # メインのPythonスクリプト
├── run_frontend_with_logs.bat   # Windows用バッチファイル
├── run_frontend_with_logs.sh    # Linux/Mac用シェルスクリプト
├── logs/                        # ログファイル保存ディレクトリ（自動作成）
│   └── frontend_YYYYMMDD_HHMMSS.log
└── FRONTEND_LOGGING_README.md   # このファイル
```

## 使用方法

### Windows

1. **バッチファイルを使用（推奨）**
   ```cmd
   cd frontend
   run_frontend_with_logs.bat
   ```

2. **直接Pythonスクリプトを実行**
   ```cmd
   cd frontend
   python run_frontend_with_logs.py
   ```

### Linux/Mac

1. **シェルスクリプトを使用（推奨）**
   ```bash
   cd frontend
   chmod +x run_frontend_with_logs.sh  # 初回のみ
   ./run_frontend_with_logs.sh
   ```

2. **直接Pythonスクリプトを実行**
   ```bash
   cd frontend
   python3 run_frontend_with_logs.py
   ```

## 機能詳細

### 自動依存関係チェック

スクリプトは起動時に以下をチェックします：

- Node.js と npm のインストール状況
- package.json の存在
- node_modules の存在（なければ自動で `npm install` を実行）

### ログ出力

- **コンソール出力**: リアルタイムでログを表示
- **ファイル出力**: `logs/frontend_YYYYMMDD_HHMMSS.log` に保存
- **ログレベル**: INFO, WARNING, ERROR に分類
- **Next.jsログの整理**: Next.js特有のメッセージを適切に分類

### 環境変数

スクリプトは以下の環境変数を設定します：

- `NODE_ENV=development`: 開発モードで起動

## ログファイルの場所

ログファイルは `frontend/logs/` ディレクトリに保存されます：

```
frontend/logs/frontend_20250910_223000.log
```

ファイル名の形式: `frontend_YYYYMMDD_HHMMSS.log`

## 停止方法

サーバーを停止するには：

- **Windows**: `Ctrl + C` を押す
- **Linux/Mac**: `Ctrl + C` を押す

スクリプトは適切にプロセスを終了し、ログに終了メッセージを記録します。

## トラブルシューティング

### Python が見つからない場合

**Windows:**
```cmd
# Pythonがインストールされているか確認
python --version
```

**Linux/Mac:**
```bash
# Python3がインストールされているか確認
python3 --version
```

### Node.js が見つからない場合

Node.jsをインストールしてください：
- 公式サイト: https://nodejs.org/
- または、nvm（Node Version Manager）を使用

### ポート3000が使用中の場合

Next.jsは自動的に利用可能なポートを探します。通常は3001、3002...と順番に試行されます。

### ログファイルが作成されない場合

1. `frontend/logs/` ディレクトリの書き込み権限を確認
2. ディスクの空き容量を確認

## カスタマイズ

### ログレベルの変更

`run_frontend_with_logs.py` の以下の行を編集：

```python
logging.basicConfig(
    level=logging.INFO,  # DEBUG, INFO, WARNING, ERROR
    # ...
)
```

### ログファイル名の変更

`setup_logging()` 関数内の以下の行を編集：

```python
log_file = log_dir / f"frontend_{timestamp}.log"
```

## 注意事項

- このスクリプトは開発環境での使用を想定しています
- 本番環境では適切なプロセス管理ツール（PM2、systemdなど）を使用してください
- ログファイルは自動的にローテーションされないため、定期的な削除が必要です

## サポート

問題が発生した場合は、以下を確認してください：

1. Python、Node.js、npmが正しくインストールされている
2. `frontend/package.json` が存在する
3. 必要な権限がある
4. ポート3000が利用可能である

詳細なエラーログは `frontend/logs/` ディレクトリ内のログファイルを確認してください。
