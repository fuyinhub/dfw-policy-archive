// DFW 华人商家政策速递存档站：匿名留言 + “这个有用”
// 原生 JS，无依赖。只和 config.js 里的转发接口说话。
// 为什么走转发：浏览器不能直调 Data API——后端只放行存链接工具自己那个站
// 的来源，DFW 站直接调会被浏览器跨域拦住；转发接口在存链接工具的服务器上，
// 由服务端代调 Data API，并只放行 DFW 站的来源。
// 后端未接通（config.js 里 dfwProxyUrl 为空）时，留言表单和投票按钮显示
// “即将开通”并禁用，绝不伪造计数。
(function () {
  "use strict";

  var cfg = (typeof window !== "undefined" && window.DFW_CONFIG) || {};
  var proxy = (cfg.dfwProxyUrl || "").replace(/\/$/, "");
  var enabled = Boolean(proxy);

  function setText(el, s) { if (el) el.textContent = s; }

  function loadJSON(url, onOk, onErr) {
    fetch(url)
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

    // 投票数：只显示接口返回的真实计数，加载前不写数字。
    loadJSON(
      proxy + "/votes?issue_number=" + encodeURIComponent(n),
      function (data) {
        var c = data && typeof data.count === "number" ? data.count : 0;
        setText(btn, "这个有用（" + c + "）");
        setText(countEl, "已有 " + c + " 人觉得有用");
      },
      function () { setText(btn, "这个有用"); }
    );

    // 已通过审核的留言（新留言默认 pending，审核通过后才出现在这里）。
    loadJSON(
      proxy + "/comments?issue_number=" + encodeURIComponent(n),
      function (data) {
        var rows = data && Array.isArray(data.comments) ? data.comments : [];
        if (rows.length === 0) {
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
      fetch(proxy + "/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issue_number: parseInt(n, 10) })
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
        })
        .then(function () {
          try { localStorage.setItem(votedKey, "1"); } catch (e) { /* 忽略 */ }
          // 成功后重新读一次真实计数，不自己编数字。
          loadJSON(
            proxy + "/votes?issue_number=" + encodeURIComponent(n),
            function (data) {
              var c = data && typeof data.count === "number" ? data.count : 0;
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
      if (body.length > 500) {
        setText(status, "留言请控制在 500 字以内。");
        return;
      }
      submit.disabled = true;
      setText(status, "提交中…");
      fetch(proxy + "/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
