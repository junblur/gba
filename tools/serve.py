"""開発用のローカル配信。app/ をポート8080（引数で変更可）で配信する。
- .js を text/javascript として返す（Windowsで種類が違って、モジュールが読めない問題を避ける）
- すべての応答に Cache-Control: no-store を付ける（iPhoneで古い版が残らないようにする）
使い方: py tools/serve.py   （Windows）／ python3 tools/serve.py
"""
import http.server
import mimetypes
import os
import socket
import sys

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("application/manifest+json", ".webmanifest")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".webmanifest": "application/manifest+json",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def lan_address():
    """このPCのLAN内のIPv4アドレスを調べる（外には何も送らない）"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "<PCのIPv4アドレス>"
    finally:
        s.close()


if __name__ == "__main__":
    server = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print(f"配信中: {ROOT}")
    print(f"iPhoneのSafariで開くURL: http://{lan_address()}:{PORT}/")
    print("止めるときは Ctrl+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
