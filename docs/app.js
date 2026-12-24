const contentEl = document.getElementById("content");
const breadcrumbEl = document.getElementById("breadcrumb");

function getRequestedPage() {
  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get("p");
  if (queryPage) return queryPage.replace(/[^a-zA-Z0-9-_]/g, "");

  // /docs/ -> null (ana liste)
  // /docs/flashwiki -> "flashwiki"
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts.length > 1) {
    const last = parts[parts.length - 1];
    if (last !== "index.html" && last !== "404.html") {
      return last.replace(/\.html$/i, "");
    }
  }
  return null;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderList(pages) {
  document.title = "wikiorang";
  breadcrumbEl.textContent = "docs";

  let html = `
    <span class="badge">WIKI</span>
    <h1>Tüm Sayfalar</h1>
    <p class="subtitle">wikiorang içinde yer alan JSON tabanlı makaleler.</p>
  `;

  pages.forEach((item) => {
    const slug = escapeHtml(item.slug);
    const title = escapeHtml(item.title);
    const badge = item.badge ? `<span class="badge">${escapeHtml(item.badge)}</span>` : "";
    const summary = item.summary ? `<p>${escapeHtml(item.summary)}</p>` : "";

    html += `
      <section class="page-item">
        ${badge}
        <h2><a href="/docs/?p=${encodeURIComponent(item.slug)}">${title}</a></h2>
        ${summary}
      </section>
    `;
  });

  contentEl.innerHTML = html;
}

function renderArticle(data, slug) {
  document.title = `${data.title} — wikiorang`;
  breadcrumbEl.textContent = `docs / ${slug}`;

  let html = `<p class="back-link"><a href="/docs/">&larr; Tüm sayfalar</a></p>`;
  if (data.badge) {
    html += `<span class="badge">${escapeHtml(data.badge)}</span>`;
  }
  html += `<h1>${escapeHtml(data.title)}</h1>`;
  if (data.subtitle) {
    html += `<p class="subtitle">${escapeHtml(data.subtitle)}</p>`;
  }
  if (data.updated) {
    html += `<div class="meta">Son güncelleme: ${escapeHtml(data.updated)}</div>`;
  }

  (data.sections || []).forEach((sec) => {
    html += `<section>`;
    if (sec.heading) {
      html += `<h2>${escapeHtml(sec.heading)}</h2>`;
    }
    (sec.paragraphs || []).forEach((p) => {
      html += `<p>${escapeHtml(p)}</p>`;
    });
    if (sec.code) {
      html += `
        <div class="code-wrap">
          <button class="copy-btn" type="button">Kopyala</button>
          <pre><code>${escapeHtml(sec.code)}</code></pre>
        </div>
      `;
    }
    if (sec.callout) {
      html += `<div class="callout">${escapeHtml(sec.callout)}</div>`;
    }
    html += `</section>`;
  });

  contentEl.innerHTML = html;

  contentEl.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.nextElementSibling.innerText;
      navigator.clipboard.writeText(code).then(() => {
        btn.textContent = "Kopyalandı";
        setTimeout(() => (btn.textContent = "Kopyala"), 1500);
      });
    });
  });
}

const pageSlug = getRequestedPage();

if (!pageSlug) {
  fetch("/docs/data/pages.json")
    .then((res) => {
      if (!res.ok) throw new Error("List not found");
      return res.json();
    })
    .then((pages) => renderList(pages))
    .catch(() => {
      contentEl.innerHTML = `
        <div class="error">
          <h2>Liste bulunamadı</h2>
          <p><code>data/pages.json</code> dosyası henüz oluşturulmamış.</p>
        </div>
      `;
    });
} else {
  fetch(`/docs/data/${pageSlug}.json`)
    .then((res) => {
      if (!res.ok) throw new Error("Not found");
      return res.json();
    })
    .then((data) => renderArticle(data, pageSlug))
    .catch(() => {
      breadcrumbEl.textContent = `docs / ${pageSlug}`;
      contentEl.innerHTML = `
        <div class="error">
          <h2>Sayfa bulunamadı</h2>
          <p><code>data/${escapeHtml(pageSlug)}.json</code> dosyası henüz oluşturulmamış.</p>
          <p><a href="/docs/">Ana listeye dön</a></p>
        </div>
      `;
    });
}
