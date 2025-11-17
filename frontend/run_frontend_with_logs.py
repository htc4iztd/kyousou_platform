#!/usr/bin/env python3
"""
Next.js フロントエンドアプリをバックエンドでログファイル出力機能付きで起動するスクリプト
"""

import os
import sys
import subprocess
import signal
import time
import logging
from datetime import datetime
from pathlib import Path

# ログ設定
def setup_logging():
    """ログ設定を初期化"""
    # ログディレクトリを作成
    log_dir = Path(__file__).parent / "logs"
    log_dir.mkdir(exist_ok=True)
    
    # ログファイル名（日時付き）
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    log_file = log_dir / f"frontend_{timestamp}.log"
    
    # ログ設定
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(levelname)s - %(message)s',
        handlers=[
            logging.FileHandler(log_file, encoding='utf-8'),
            logging.StreamHandler(sys.stdout)
        ]
    )
    
    logger = logging.getLogger(__name__)
    logger.info(f"ログファイル: {log_file}")
    return logger, log_file

def check_dependencies():
    """依存関係をチェック"""
    logger = logging.getLogger(__name__)
    
    # Node.jsとnpmの確認
    try:
        node_version = subprocess.check_output(['node', '--version'], text=True, shell=True).strip()
        npm_version = subprocess.check_output(['npm', '--version'], text=True, shell=True).strip()
        logger.info(f"Node.js version: {node_version}")
        logger.info(f"npm version: {npm_version}")
    except (FileNotFoundError, subprocess.CalledProcessError) as e:
        logger.error(f"Node.js または npm が見つかりません。エラー: {e}")
        logger.error("Node.jsをインストールしてください。")
        return False
    
    # package.jsonの確認
    package_json = Path(__file__).parent / "package.json"
    if not package_json.exists():
        logger.error("package.json が見つかりません。")
        return False
    
    # node_modulesの確認
    node_modules = Path(__file__).parent / "node_modules"
    if not node_modules.exists():
        logger.warning("node_modules が見つかりません。npm install を実行します...")
        try:
            subprocess.run(['npm', 'install'], cwd=Path(__file__).parent, check=True, shell=True)
            logger.info("npm install が完了しました。")
        except subprocess.CalledProcessError as e:
            logger.error(f"npm install に失敗しました: {e}")
            return False
    
    return True

def start_frontend_server():
    """フロントエンドサーバーを起動"""
    logger = logging.getLogger(__name__)
    
    # 環境変数の設定
    env = os.environ.copy()
    env['NODE_ENV'] = 'development'
    
    # Next.jsの開発サーバーを起動
    logger.info("Next.js 開発サーバーを起動しています...")
    
    try:
        # npm run dev を実行
        process = subprocess.Popen(
            ['npm', 'run', 'dev'],
            cwd=Path(__file__).parent,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            universal_newlines=True,
            shell=True,
            encoding='utf-8',
            errors='replace'
        )
        
        logger.info(f"フロントエンドサーバーのプロセスID: {process.pid}")
        logger.info("フロントエンドサーバーが起動しました。")
        logger.info("アクセスURL: http://localhost:3000")
        logger.info("停止するには Ctrl+C を押してください。")
        
        # リアルタイムでログを出力
        while True:
            output = process.stdout.readline()
            if output == '' and process.poll() is not None:
                break
            if output:
                # Next.jsのログをフィルタリングして整理
                line = output.strip()
                if line:
                    if 'ready' in line.lower() or 'compiled' in line.lower():
                        logger.info(f"[Next.js] {line}")
                    elif 'error' in line.lower():
                        logger.error(f"[Next.js] {line}")
                    elif 'warn' in line.lower():
                        logger.warning(f"[Next.js] {line}")
                    else:
                        logger.info(f"[Next.js] {line}")
        
        return_code = process.poll()
        if return_code != 0:
            logger.error(f"フロントエンドサーバーが異常終了しました。終了コード: {return_code}")
        else:
            logger.info("フロントエンドサーバーが正常終了しました。")
            
    except KeyboardInterrupt:
        logger.info("Ctrl+C が押されました。サーバーを停止しています...")
        if 'process' in locals():
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                logger.warning("プロセスが応答しないため、強制終了します...")
                process.kill()
        logger.info("フロントエンドサーバーを停止しました。")
    except Exception as e:
        logger.error(f"予期しないエラーが発生しました: {e}")
        return False
    
    return True

def main():
    """メイン関数"""
    print("=" * 60)
    print("Creative Hack Frontend Server with Logging")
    print("=" * 60)
    
    # ログ設定
    logger, log_file = setup_logging()
    
    try:
        # 依存関係チェック
        if not check_dependencies():
            logger.error("依存関係のチェックに失敗しました。")
            sys.exit(1)
        
        # フロントエンドサーバー起動
        success = start_frontend_server()
        
        if not success:
            sys.exit(1)
            
    except Exception as e:
        logger.error(f"予期しないエラーが発生しました: {e}")
        sys.exit(1)
    
    logger.info("スクリプトが終了しました。")

if __name__ == "__main__":
    main()
