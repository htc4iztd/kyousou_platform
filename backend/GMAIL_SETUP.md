# Gmail SMTP設定手順

実際にメールを送信するために、GmailのApp Passwordを設定する必要があります。

## 手順

### 1. Googleアカウントの2段階認証を有効にする
1. [Google アカウント](https://myaccount.google.com/)にアクセス
2. 「セキュリティ」タブをクリック
3. 「2段階認証プロセス」を有効にする

### 2. App Passwordを生成する
1. Google アカウントの「セキュリティ」ページで「2段階認証プロセス」をクリック
2. 下部の「アプリ パスワード」をクリック
3. アプリを選択: 「メール」
4. デバイスを選択: 「その他（カスタム名）」
5. 名前を入力: 「Creative Hack App」
6. 「生成」をクリック
7. 表示された16文字のパスワードをコピー

### 3. .envファイルを更新する
`backend/.env`ファイルの`SMTP_PASS`に生成されたApp Passwordを設定:

```
SMTP_PASS=abcd efgh ijkl mnop
```

**注意**: App Passwordはスペースを含めて正確に入力してください。

### 4. セキュリティ設定
- `.env`ファイルは絶対にGitにコミットしないでください
- `.gitignore`に`.env`が含まれていることを確認してください

## テスト方法

設定完了後、以下のコマンドでテストできます:

```bash
cd backend
python run_server.py
```

別のターミナルで:

```bash
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "username": "testuser", "full_name": "Test User", "department": "IT", "password": "testpassword123", "role": "user"}'
```

## トラブルシューティング

### よくあるエラー
1. **Authentication failed**: App Passwordが正しく設定されていない
2. **Connection refused**: Gmailの設定が間違っている
3. **Less secure app access**: App Passwordではなく通常のパスワードを使用している

### 解決方法
- App Passwordを再生成する
- 2段階認証が有効になっていることを確認する
- ファイアウォールの設定を確認する
