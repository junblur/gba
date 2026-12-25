#!/usr/bin/env python3
"""絵の中身から番号を作り、読み込む所に付ける。絵が変わると番号も変わり、ブラウザに残った古い絵が使われなくなる。

使い方: python3 tools/stamp_images.py   （img/ の絵を作り直したら、最後に1回実行する）
- style.css の img/…png には、?v=番号 を直接付ける
- 会話の絵（img/talk/）の番号は、js/talk_versions.js に書く（js/ui_event.js が使う）
付け忘れは tests/image-versions.test.js が見つける。
"""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSS = ROOT / 'style.css'
TALK_JS = ROOT / 'js' / 'talk_versions.js'
IMAGE = re.compile(r'(img/[\w/]+\.png)(?:\?v=\w+)?')
VERSION_LENGTH = 8


def version(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:VERSION_LENGTH]


def main() -> None:
    css = CSS.read_text(encoding='utf-8')
    CSS.write_text(IMAGE.sub(lambda m: f'{m[1]}?v={version(ROOT / m[1])}', css), encoding='utf-8')
    talk = {path.stem: version(path) for path in sorted((ROOT / 'img' / 'talk').glob('*.png'))}
    lines = ''.join(f'  {name}: {json.dumps(value)},\n' for name, value in talk.items()).replace('"', "'")
    TALK_JS.write_text(
        '// 自動生成（tools/stamp_images.py）。手で直さない。会話の絵（img/talk/）の番号\n'
        f'export const TALK_VERSIONS = {{\n{lines}}};\n', encoding='utf-8')
    print(f'style.css: {len(IMAGE.findall(css))}か所 / img/talk: {len(talk)}枚')


if __name__ == '__main__':
    main()
