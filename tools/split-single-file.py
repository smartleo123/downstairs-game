#!/usr/bin/env python3
"""把 Muse 空間匯出的單檔版 index.html 拆成多檔案架構。

用法：
  python3 tools/split-single-file.py <單檔.html>

會覆寫 repo 根目錄的 index.html、css/style.css 與 js/*.js。
JS 依原檔的區段註解（/* ===== 區段 ===== */）切分，
移除最外層 IIFE，改以一般 <script> 依序載入、全域變數溝通，
不改任何邏輯。拆完請跑本機 server 驗證後再 push。
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

# 區段標題關鍵字 -> 目標檔案（依載入順序）
SECTIONS = [
    ("DOM", "config.js"),
    ("Audio", "audio.js"),
    ("World setup", "world.js"),
    ("Input", "input.js"),
    ("Update", "update.js"),
    ("Drawing", "render.js"),
    ("Main loop", "main.js"),
]

def main():
    src = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")

    style = re.search(r"<style>\n(.*?)\n</style>", src, re.S)
    script = re.search(r"<script>\n(.*?)\n</script>", src, re.S)
    if not style or not script:
        sys.exit("找不到 <style> 或 <script> 區塊，單檔格式可能已改變")

    css = style.group(1)
    # 去掉每行開頭的兩個空格縮排（原單檔內縮排）
    css = "\n".join(l[2:] if l.startswith("  ") else l for l in css.split("\n"))

    js = script.group(1)
    # 移除 IIFE 包裝與 "use strict"（拆檔後以全域溝通）
    js = re.sub(r'^\(function\(\)\{\n\s*"use strict";\n', "", js)
    js = re.sub(r'\}\)\(\);\s*$', "", js)

    # 依區段註解切分
    marks = []
    for m in re.finditer(r'^  /\* =+ (.+?) =+ \*/$', js, re.M):
        marks.append((m.start(), m.group(1)))
    if not marks:
        sys.exit("找不到 JS 區段註解，無法自動切分")
    chunks = {}
    order = []
    for i, (pos, title) in enumerate(marks):
        end = marks[i + 1][0] if i + 1 < len(marks) else len(js)
        target = None
        for key, fname in SECTIONS:
            if title.startswith(key):
                target = fname
                break
        if target is None:
            # 未對應的區段併入前一個檔案
            target = order[-1] if order else "config.js"
        body = js[pos:end]
        # 去掉兩空格縮排
        body = "\n".join(l[2:] if l.startswith("  ") else l for l in body.rstrip("\n").split("\n"))
        if target not in chunks:
            chunks[target] = []
            order.append(target)
        chunks[target].append(body)

    (ROOT / "css").mkdir(exist_ok=True)
    (ROOT / "js").mkdir(exist_ok=True)
    (ROOT / "css" / "style.css").write_text(css.rstrip() + "\n", encoding="utf-8")
    for fname in order:
        header = f"/* 小朋友下樓梯 — {fname}（由 tools/split-single-file.py 從單檔拆出） */\n"
        (ROOT / "js" / fname).write_text(header + "\n\n".join(chunks[fname]) + "\n", encoding="utf-8")

    html = src[:style.start()] + '<link rel="stylesheet" href="css/style.css" />' + src[style.end():script.start()]
    tags = "\n".join(f'<script src="js/{f}"></script>' for f in order)
    html = html + tags + src[script.end():]
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    print("拆分完成：index.html, css/style.css,", ", ".join("js/" + f for f in order))

if __name__ == "__main__":
    main()
