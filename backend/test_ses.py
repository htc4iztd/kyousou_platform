#!/usr/bin/env python3
"""
SES設定テスト用スクリプト
"""
import boto3
from botocore.exceptions import NoCredentialsError, ClientError
from dotenv import load_dotenv
import os

# .envファイルを読み込み
load_dotenv()

def test_ses_configuration():
    print("=== SES設定テスト ===")
    
    # 環境変数確認
    use_ses = os.getenv("USE_SES", "true").lower() == "true"
    aws_region = os.getenv("AWS_REGION", "ap-southeast-2")
    mail_from = os.getenv("MAIL_FROM", "hr-furuya@kddi.com")
    
    print(f"USE_SES: {use_ses}")
    print(f"AWS_REGION: {aws_region}")
    print(f"MAIL_FROM: {mail_from}")
    print()
    
    if not use_ses:
        print("SESが無効になっています。")
        return False
    
    try:
        # SESクライアント作成
        print("SESクライアントを作成中...")
        ses_client = boto3.client("ses", region_name=aws_region)
        print("✅ SESクライアント作成成功")
        
        # 送信者メールアドレスの確認状態をチェック
        print(f"送信者メールアドレス '{mail_from}' の確認状態をチェック中...")
        response = ses_client.get_identity_verification_attributes(
            Identities=[mail_from]
        )
        
        verification_attrs = response.get('VerificationAttributes', {})
        if mail_from in verification_attrs:
            status = verification_attrs[mail_from]['VerificationStatus']
            print(f"✅ メールアドレス確認状態: {status}")
            if status != 'Success':
                print("⚠️  メールアドレスが確認されていません。SESでメールアドレスを確認してください。")
                return False
        else:
            print("❌ メールアドレスがSESに登録されていません。")
            return False
            
        print("✅ SES設定は正常です")
        return True
        
    except NoCredentialsError:
        print("❌ AWS認証情報が設定されていません。")
        print("   `aws configure` を実行するか、環境変数でAWS認証情報を設定してください。")
        return False
        
    except ClientError as e:
        error_code = e.response["Error"]["Code"]
        error_message = e.response["Error"]["Message"]
        print(f"❌ SESエラー: {error_code} - {error_message}")
        return False
        
    except Exception as e:
        print(f"❌ 予期しないエラー: {str(e)}")
        return False

if __name__ == "__main__":
    test_ses_configuration()
