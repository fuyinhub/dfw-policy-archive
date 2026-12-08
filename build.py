#!/usr/bin/env python3
import html
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
DATA = json.loads((ROOT / "issues.json").read_text(encoding="utf-8"))
issues = sorted(DATA.get("issues", []), key=lambda x: (x.get("date", ""), x.get("number", 0)), reverse=True)

cards = []
for issue in issues:
    number = html.escape(str(issue.get("number", "")))
    date = html.escape(str(issue.get("date", "")))
    pdf_name = f"issue-{int(issue.get('number', 0)):03d}.pdf"
    pdf_href = "pdf/" + quote(pdf_name)
    highlights = "".join(
        f"<li>{html.escape(str(item))}</li>" for item in issue.get("highlights", [])
    )
    cards.append(
        f"""      <article class=\"issue\">
        <div class=\"issue-head\">
          <h2>第 {number} 期</h2>
          <time datetime=\"{date}\">{date}</time>
        </div>
        <ul class=\"highlights\">{highlights}</ul>
        <p class=\"wechat-tip\">想保存 PDF，请点右上角『…』→ 在浏览器中打开，再下载。</p>
        <div class=\"actions\">
          <a class=\"button primary\" href=\"{pdf_href}\" target=\"_blank\" rel=\"noopener\">查看 PDF</a>
          <a class=\"button download-btn\" href=\"{pdf_href}\" download>下载 PDF</a>
        </div>
        <p class=\"pdf-hint\">若无法打开，请点右上角『…』选择在浏览器中打开</p>
        <div class=\"feedback\" data-issue-number=\"{number}\">
          <button class=\"button useful-btn\" type=\"button\" data-useful-btn>这个有用</button>
          <p class=\"vote-note\" data-useful-count></p>
          <div class=\"comments\">
            <h3>留言</h3>
            <ul class=\"comment-list\" data-comment-list></ul>
            <form class=\"comment-form\" data-comment-form>
              <label for=\"comment-{number}\">匿名留言（500 字以内，不收集姓名和联系方式）</label>
              <textarea id=\"comment-{number}\" data-comment-box rows=\"3\" maxlength=\"500\" placeholder=\"写下你的问题或想法…\"></textarea>
              <button class=\"button\" type=\"submit\" data-comment-submit>提交留言</button>
              <p class=\"comment-status\" data-comment-status>留言提交后需审核通过才会显示。</p>
            </form>
          </div>
        </div>
      </article>"""
    )

page = f"""<!doctype html>
<html lang=\"zh-CN\">
<head>
  <meta charset=\"utf-8\">
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">
  <meta name=\"theme-color\" content=\"#ffffff\">
  <title>DFW 华人商家政策速递｜往期存档</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      background: #f7f7f4;
      color: #1f2933;
      font-family: -apple-system, BlinkMacSystemFont, \"PingFang SC\", \"Microsoft YaHei\", \"Noto Sans CJK SC\", \"Source Han Sans SC\", sans-serif;
      font-size: 19px;
      line-height: 1.65;
    }}
    main {{ max-width: 720px; margin: 0 auto; padding: 28px 18px 34px; }}
    header {{ padding: 8px 2px 20px; }}
    h1 {{ margin: 0 0 4px; font-size: 31px; line-height: 1.25; letter-spacing: 0; }}
    .subtitle {{ margin: 0 0 14px; color: #5f6b76; font-size: 20px; }}
    .intro {{ margin: 0; color: #3f4a56; font-size: 19px; }}
    .issue {{
      background: #ffffff;
      border: 1px solid #e3e0d8;
      border-radius: 18px;
      padding: 20px;
      margin: 0 0 16px;
      box-shadow: 0 8px 24px rgba(31, 41, 51, 0.06);
    }}
    .issue-head {{ display: flex; align-items: baseline; justify-content: space-between; gap: 14px; }}
    h2 {{ margin: 0; font-size: 25px; line-height: 1.3; }}
    time {{ color: #6b7280; font-size: 17px; white-space: nowrap; }}
    .highlights {{ margin: 12px 0 18px; padding-left: 1.2em; }}
    .highlights li {{ margin: 5px 0; }}
    .actions {{ display: flex; gap: 12px; flex-wrap: wrap; }}
    .button {{
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 52px;
      padding: 12px 20px;
      border-radius: 999px;
      border: 1px solid #1f6f5b;
      color: #14532d;
      background: #ffffff;
      font-size: 19px;
      font-weight: 700;
      text-decoration: none;
    }}
    .button.primary {{ background: #1f6f5b; color: #ffffff; }}
    .pdf-hint {{ margin: 10px 0 0; color: #6b7280; font-size: 15px; }}
    .wechat-tip {{ display: none; margin: 0 0 12px; color: #14532d; font-size: 16px; font-weight: 700; }}
    .wechat .wechat-tip {{ display: block; }}
    .wechat .download-btn {{ display: none; }}
    .wechat .pdf-hint {{ display: none; }}
    .wechat-qr {{ display: block; width: 180px; max-width: 60vw; height: auto; margin: 10px 0 4px; }}
    .feedback {{ margin-top: 18px; padding-top: 16px; border-top: 1px solid #e3e0d8; }}
    .useful-btn {{ margin-bottom: 6px; }}
    .useful-btn[disabled] {{ opacity: 0.6; cursor: not-allowed; }}
    .vote-note {{ margin: 6px 0 0; color: #6b7280; font-size: 15px; }}
    .comments h3 {{ margin: 18px 0 8px; font-size: 21px; }}
    .comment-list {{ list-style: none; margin: 0 0 12px; padding: 0; }}
    .comment-list li {{ background: #f7f7f4; border: 1px solid #e3e0d8; border-radius: 12px; padding: 10px 14px; margin: 0 0 8px; font-size: 18px; }}
    .comment-list time {{ display: block; color: #6b7280; font-size: 14px; margin-top: 4px; }}
    .comment-form label {{ display: block; margin-bottom: 6px; font-size: 17px; font-weight: 700; }}
    .comment-form textarea {{ width: 100%; padding: 12px; border: 1px solid #cfd4da; border-radius: 12px; font: inherit; font-size: 18px; resize: vertical; }}
    .comment-form textarea[disabled] {{ background: #f7f7f4; color: #6b7280; }}
    .comment-form .button {{ margin-top: 10px; }}
    .comment-form .button[disabled] {{ opacity: 0.6; cursor: not-allowed; }}
    .comment-status {{ margin: 10px 0 0; color: #6b7280; font-size: 15px; }}
    footer {{
      margin-top: 26px;
      padding-top: 18px;
      border-top: 1px solid #e3e0d8;
      color: #5b6673;
      font-size: 16px;
    }}
    footer p {{ margin: 8px 0; }}
    @media (max-width: 430px) {{
      main {{ padding: 24px 16px 32px; }}
      h1 {{ font-size: 29px; }}
      .issue {{ padding: 18px; }}
      .actions {{ flex-direction: column; }}
      .button {{ width: 100%; }}
    }}
  </style>
</head>
<body>
  <main>
    <header>
      <h1>DFW 华人商家政策速递</h1>
      <p class=\"subtitle\">往期存档</p>
      <p class=\"intro\">每周整理德州和联邦政府与小商家相关的新规、截止日期和补助，内容来自官方网站。由 <a href=\"https://runtlyaiflow.com\">Runtly</a> 整理。</p>
    </header>
    <section aria-label=\"往期列表\">
{chr(10).join(cards)}
    </section>
    <footer>
      <p>本内容仅供参考，不构成法律或税务建议，请以官方原文为准。</p>
      <p>联系方式：Runtly 微信，扫码添加</p>
      <p>Runtly AI 智能前台 — 24 小时中文 AI 帮你接电话、约时间、收定金：<a href=\"https://runtlyaiflow.com\">runtlyaiflow.com</a></p>
      <img class=\"wechat-qr\" src=\"IMG_6888.JPG\" alt=\"Runtly 微信二维码\">
    </footer>
  </main>
  <script>
    if (/MicroMessenger/i.test(navigator.userAgent)) {{
      document.documentElement.classList.add('wechat');
    }}
  </script>
  <script src="config.js"></script>
  <script src="comments.js"></script>
</body>
</html>
"""

(ROOT / "index.html").write_text(page, encoding="utf-8")
print(f"Wrote {ROOT / 'index.html'} with {len(issues)} issue(s)")
