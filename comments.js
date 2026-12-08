// DFW 华人商家政策速递存档站：匿名留言 + “这个有用”
// 原生 JS，无依赖。只和 config.js 里的 Data API 地址说话。
// 后端未接通（config.js 为空）时，留言表单和投票按钮显示“即将开通”并禁用，绝不伪造计数。
(function () {
  "use strict";

  var cfg = (typeof window !== "undefined" && window.DFW_CONFIG) || {};
  var apiUrl = (cfg.dataApiUrl || "").replace(/\/$/, "");
  var apiKey = cfg.publishableKey || "";
  var enabled = Boolean(apiUrl && apiKey);

  // 注意（2026-12-08 实测）：Data API 的 REST 接口在 /rest/<表名> 下，
  // 只认 apikey 请求头；多带 Authorization: Bearer <key> 会返回 401，
  // 路径不带 /rest 会返回 404。
  function apiHeaders(extra) {
    var h = { "apikey": apiKey };
    if (extra) {
      for (var k in extra) { h[k] = extra[k]; }
    }
    return h;
  }

  function setText(el, s) { if (el) el.textContent = s; }

  function loadJSON(url, onOk, onErr) {
    fetch(url, { headers: apiHeaders() })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(onOk)
      .catch(onErr);
  }

  function initSection(section) {
    var n = section.getAttribute("data-issue-number");
    var btn = section.querySelector("[data-useful-btn]");
    var countEl = section.querySelector("[data-useful-count]");
    var list = section.querySelector("[data-comment-list]");
    var form = section.querySelector("[data-comment-form]");
    var box = section.querySelector("[data-comment-box]");
    var submit = section.querySelector("[data-comment-submit]");
    var status = section.querySelector("[data-comment-status]");

    // 后端未接通：全部禁用，显示“即将开通”，不显示任何计数。
    if (!enabled) {
      btn.disabled = true;
      setText(btn, "这个有用（即将开通）");
      setText(countEl, "");
      if (box) box.disabled = true;
      if (submit) submit.disabled = true;
      setText(status, "留言功能即将开通，敬请期待。");
      return;
    }

    var votesUrl = apiUrl + "/rest/useful_votes?issue_number=eq." + encodeURIComponent(n) + "&select=id";

    // 投票数：只显示接口返回的真实计数，加载前不写数字。
    loadJSON(
      votesUrl,
      function (rows) {
        var c = Array.isArray(rows) ? rows.length : 0;
        setText(btn, "这个有用（" + c + "）");
        setText(countEl, "已有 " + c + " 人觉得有用");
      },
      function () { setText(btn, "这个有用"); }
    );

    // 已通过审核的留言（新留言默认 pending，审核通过后才出现在这里）。
    loadJSON(
      apiUrl + "/rest/comments?issue_number=eq." + encodeURIComponent(n) +
        "&status=eq.approved&order=created_at.desc&select=id,body,created_at",
      function (rows) {
        if (!Array.isArray(rows) || rows.length === 0) {
          var empty = document.createElement("li");
          setText(empty, "暂无留言。");
          list.appendChild(empty);
          return;
        }
        rows.forEach(function (row) {
          var li = document.createElement("li");
          var span = document.createElement("span");
          span.textContent = row.body || ""; // textContent 转义，不解析 HTML
          li.appendChild(span);
          if (row.created_at) {
            var t = document.createElement("time");
            t.textContent = String(row.created_at).slice(0, 10);
            li.appendChild(t);
          }
          list.appendChild(li);
        });
      },
      function () {
        var li = document.createElement("li");
        setText(li, "留言暂不可用，请稍后再试。");
        list.appendChild(li);
      }
    );

    // 同一浏览器投过票就不再重复投（尽力而为，不记身份）。
    var votedKey = "dfw-voted-" + n;
    try {
      if (window.localStorage && localStorage.getItem(votedKey)) {
        btn.disabled = true;
        setText(btn, "已点“这个有用”");
      }
    } catch (e) { /* 忽略 */ }

    btn.addEventListener("click", function () {
      btn.disabled = true;
      fetch(apiUrl + "/rest/useful_votes", {
        method: "POST",
        headers: apiHeaders({ "Content-Type": "application/json", "Prefer": "return=minimal" }),
        body: JSON.stringify({ issue_number: parseInt(n, 10) })
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
        })
        .then(function () {
          try { localStorage.setItem(votedKey, "1"); } catch (e) { /* 忽略 */ }
          // 成功后重新读一次真实计数，不自己编数字。
          loadJSON(
            votesUrl,
            function (rows) {
              var c = Array.isArray(rows) ? rows.length : 0;
              setText(btn, "这个有用（" + c + "）");
              setText(countEl, "已有 " + c + " 人觉得有用");
            },
            function () { setText(btn, "已点“这个有用”"); }
          );
        })
        .catch(function () {
          btn.disabled = false;
          setText(btn, "这个有用（投票失败，请重试）");
        });
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var body = (box.value || "").trim();
      if (!body) {
        setText(status, "请先写点内容再提交。");
        return;
      }
      submit.disabled = true;
      setText(status, "提交中…");
      fetch(apiUrl + "/rest/comments", {
        method: "POST",
        headers: apiHeaders({ "Content-Type": "application/json", "Prefer": "return=minimal" }),
        body: JSON.stringify({ issue_number: parseInt(n, 10), body: body })
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
        })
        .then(function () {
          box.value = "";
          setText(status, "留言已提交，审核后显示。");
        })
        .catch(function () {
          setText(status, "提交失败，请稍后再试。");
        })
        .finally(function () { submit.disabled = false; });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var sections = document.querySelectorAll("[data-issue-number]");
    for (var i = 0; i < sections.length; i++) initSection(sections[i]);
  });
})();
