const SLIP_API = "https://kjpuaivmzqnezjsapzel.supabase.co/functions/v1/slip-api";
const BOT_RE = /whatsapp|facebookexternalhit|telegrambot|twitterbot|slackbot|discordbot/i;

const escapeHtml = (str = "") =>
  String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export default async function middleware(request) {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/([A-Za-z0-9_-]+)$/);
  if (!match) return;

  const ua = request.headers.get("user-agent") || "";
  if (!BOT_RE.test(ua)) return;

  const id = match[1];
  let title = "SLG Slip — Payment Request";
  let description = "Tap to view itemized breakdown, copy 10-digit account number, and send receipt.";

  try {
    const res = await fetch(`${SLIP_API}?id=${encodeURIComponent(id)}`);
    if (res.ok) {
      const data = await res.json();
      const slip = data.slip || data;
      const sender = slip.sender_name || "Vendor";
      const total = Number(slip.total_amount || 0).toLocaleString("en-NG");
      const ref = slip.ref || `SLG-${id.toUpperCase()}`;

      title = `Quote from ${sender} — ₦${total}`;
      description = `${ref} • Tap to view items, copy account number, and send WhatsApp receipt.`;
    }
  } catch {
    // Keep generic fallback metadata if slip-api fails
  }

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(url.toString())}" />
  <meta name="twitter:card" content="summary" />
  <title>${escapeHtml(title)}</title>
</head>
<body></body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60, s-maxage=300",
    },
  });
}
