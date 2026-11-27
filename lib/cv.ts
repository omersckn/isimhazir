import type { Review, UserProfile } from "@/types";
import { ALL_BADGES } from "@/data/badges";
import { formatRating, summarizeReviews } from "@/lib/services/reviews";

// Profil bilgilerinden yazdırılabilir CV (HTML). Tarayıcının "PDF olarak kaydet" seçeneğiyle PDF'e çevrilir.
// Tüm kullanıcı metinleri kaçışlanır (XSS önlemi: CV yeni bir pencerede açılır).

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);

const paragraphs = (text: string) =>
  escapeHtml(text.trim())
    .split(/\n{2,}/)
    .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
    .join("");

export function buildCvHtml(input: {
  user: UserProfile;
  skills: string[];
  languages: string[];
  completedJobs: number;
  reviews: Review[];
}): string {
  const { user, skills, languages, completedJobs, reviews } = input;
  const summary = summarizeReviews(reviews);
  const badges = ALL_BADGES.filter((b) => user.unlockedBadgeIds.includes(b.id)).map((b) => b.title);
  const recent = reviews.filter((r) => r.comment.trim()).slice(0, 5);
  const contact = [user.email, user.phone, user.location].filter((v) => v && v.trim()).map(escapeHtml).join(" · ");
  const today = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });

  const section = (title: string, body: string) => (body ? `<section><h2>${title}</h2>${body}</section>` : "");
  const chips = (items: string[]) => (items.length ? `<ul class="chips">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>` : "");

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(user.name)} - CV</title>
<style>
  @page { size: A4; margin: 18mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0 auto; max-width: 760px; padding: 24px; line-height: 1.55; font-size: 13px; }
  header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
  h1 { font-size: 24px; margin: 0; }
  .headline { font-size: 14px; color: #334155; margin-top: 2px; }
  .contact { font-size: 12px; color: #64748b; margin-top: 6px; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: .06em; color: #2563eb; margin: 18px 0 6px; }
  p { margin: 0 0 8px; }
  .chips { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  .chips li { border: 1px solid #cbd5e1; border-radius: 999px; padding: 2px 10px; font-size: 12px; }
  .stats { display: flex; gap: 24px; }
  .stats b { font-size: 18px; display: block; }
  blockquote { margin: 0 0 8px; padding: 6px 10px; border-left: 3px solid #f97316; background: #fff7ed; }
  blockquote small { display: block; color: #64748b; margin-top: 2px; }
  footer { margin-top: 24px; font-size: 10px; color: #94a3b8; }
  @media print { body { padding: 0; } .noprint { display: none; } }
</style>
</head>
<body>
<div class="noprint" style="text-align:right;margin-bottom:12px"><button onclick="window.print()">Yazdır / PDF olarak kaydet</button></div>
<header>
  <h1>${escapeHtml(user.name)}${user.verified ? " ✓" : ""}</h1>
  ${user.headline.trim() ? `<div class="headline">${escapeHtml(user.headline)}</div>` : ""}
  ${contact ? `<div class="contact">${contact}</div>` : ""}
</header>
${section("Hakkımda", user.bio.trim() ? paragraphs(user.bio) : "")}
${section(
  "Platform Geçmişi",
  `<div class="stats"><div><b>${completedJobs}</b>tamamlanan iş</div><div><b>${summary.count ? formatRating(summary.average) : "–"}</b>ortalama puan</div><div><b>${summary.count}</b>değerlendirme</div></div>`,
)}
${section("Yetenekler", chips(skills))}
${section("Dil Becerileri", chips(languages))}
${section("Rozetler", chips(badges))}
${section(
  "İşverenlerin Yorumları",
  recent
    .map((r) => `<blockquote>“${escapeHtml(r.comment)}”<small>${escapeHtml(r.reviewerName)} · ${r.rating}/5 · ${escapeHtml(r.jobTitle)}</small></blockquote>`)
    .join(""),
)}
<footer>İşimHazır profilinden ${today} tarihinde oluşturuldu.</footer>
</body>
</html>`;
}

// Yeni pencerede açar (yazdır/PDF). Açılır pencere engellenirse .html olarak indirir.
export function openCv(html: string, fileName: string): "opened" | "downloaded" {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  // "noopener" verilirse window.open her zaman null döner; içerik kendi kaçışlanmış HTML'imiz.
  const win = window.open(url, "_blank");
  if (win) {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return "opened";
  }
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}
