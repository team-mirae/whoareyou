// Writes public/index.html and public/<name>.json from profiles/*.json, byte for byte.
import { readFileSync, writeFileSync } from "node:fs";

const names = ["alice", "haru", "tsukima"];
const origin = "https://whoareyou.teammirae.com";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const sections = names.map((n) => {
  const raw = readFileSync(new URL(`./profiles/${n}.json`, import.meta.url), "utf8");
  writeFileSync(new URL(`./public/${n}.json`, import.meta.url), raw);
  const url = `${origin}/${n}`;
  return `
    <section id="${n}">
      <h2><img src="/photos/${n}.svg" alt="" width="32" height="32"> ${n}</h2>
      <dl>
        <dt>MCP</dt><dd><code>${url}</code> <button type="button" data-copy="${url}">copy</button></dd>
        <dt>Claude Code</dt><dd><code>claude mcp add --transport http ${n} ${url}</code> <button type="button" data-copy="claude mcp add --transport http ${n} ${url}">copy</button></dd>
        <dt>Source</dt><dd><a href="/${n}.json">${n}.json</a></dd>
      </dl>
      <pre><code>${esc(raw)}</code></pre>
    </section>`;
}).join("\n");

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>whoareyou — example profiles</title>
  <meta name="description" content="Three example whoareyou MCP servers and the exact profile JSON behind each.">
  <meta name="color-scheme" content="light dark">
  <style>
    :root { color-scheme: light dark; --ink: light-dark(#141414, #f2f2ef); --mute: light-dark(#6b6b68, #a8a8a3); --line: light-dark(#e3e3e0, #2b2b2b); --code: light-dark(#f4f4f1, #1c1c1c); }
    body { margin: 0; font: 16px/1.6 system-ui, sans-serif; color: var(--ink); background: light-dark(#fff, #111); }
    main { max-width: 52rem; margin: 0 auto; padding: 48px 20px 96px; }
    h1 { margin: 0 0 8px; font-size: 28px; }
    h2 { display: flex; align-items: center; gap: 10px; margin: 56px 0 12px; font-size: 22px; }
    p, dt { color: var(--mute); }
    a { color: inherit; text-underline-offset: 3px; }
    dl { display: grid; grid-template-columns: 7rem 1fr; gap: 4px 12px; margin: 0 0 16px; }
    dd { margin: 0; overflow-wrap: anywhere; }
    code { font: 14px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }
    pre { margin: 0; padding: 16px; overflow-x: auto; background: var(--code); border: 1px solid var(--line); border-radius: 8px; }
    button { font: 12px system-ui, sans-serif; color: var(--mute); background: none; border: 1px solid var(--line); border-radius: 6px; padding: 1px 8px; cursor: pointer; }
    @media (max-width: 520px) { dl { grid-template-columns: 1fr; } dt { margin-top: 6px; } }
  </style>
</head>
<body>
<main>
  <h1>whoareyou</h1>
  <p>Three example profiles served with <a href="https://github.com/team-mirae/whoareyou" target="_blank" rel="noopener noreferrer">whoareyou</a>, a small public MCP contract for answering “who are you?” about a person. Each URL is a live MCP server over Streamable HTTP with no authentication. Below each one is the exact JSON it serves. These people are made up.</p>
  <nav>${names.map((n) => `<a href="#${n}">${n}</a>`).join(" · ")}</nav>
${sections}
</main>
<script>
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("button[data-copy]");
    if (!b) return;
    await navigator.clipboard.writeText(b.dataset.copy);
    b.textContent = "copied";
    setTimeout(() => (b.textContent = "copy"), 1500);
  });
</script>
</body>
</html>
`;
writeFileSync(new URL("./public/index.html", import.meta.url), html);
console.log("built", names.join(", "));
