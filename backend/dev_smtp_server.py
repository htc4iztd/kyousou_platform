#!/usr/bin/env python3
"""
開発用SMTPサーバー
受信したメールをコンソールに出力します
"""
import asyncio
import logging
from aiosmtpd.controller import Controller
from aiosmtpd.handlers import Debugging

class DevMailHandler:
    def __init__(self):
        self.logger = logging.getLogger('dev_smtp')
        
    async def handle_DATA(self, server, session, envelope):
        """メール受信時の処理"""
        print("\n" + "="*60)
        print("📧 新しいメールを受信しました")
        print("="*60)
        print(f"送信者: {envelope.mail_from}")
        print(f"受信者: {', '.join(envelope.rcpt_tos)}")
        print("-"*60)
        print("メール内容:")
        print(envelope.content.decode('utf-8', errors='replace'))
        print("="*60 + "\n")
        return '250 Message accepted for delivery'

def main():
    # ログ設定
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # SMTPサーバー設定
    handler = DevMailHandler()
    controller = Controller(handler, hostname='localhost', port=1025)
    
    print("🚀 開発用SMTPサーバーを起動しています...")
    print("📍 ホスト: localhost")
    print("🔌 ポート: 1025")
    print("⏹️  停止するには Ctrl+C を押してください")
    print("-"*60)
    
    try:
        controller.start()
        print("✅ SMTPサーバーが正常に起動しました")
        
        # サーバーを実行し続ける
        try:
            asyncio.get_event_loop().run_forever()
        except KeyboardInterrupt:
            pass
    except Exception as e:
        print(f"❌ SMTPサーバーの起動に失敗しました: {e}")
    finally:
        controller.stop()
        print("\n🛑 SMTPサーバーを停止しました")

if __name__ == "__main__":
    main()
