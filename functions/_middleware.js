// DayStar site middleware (written by scripts/forms-starter.mjs; rerun it with --force instead of editing).
// - The *.pages.dev copy of the site is never indexed by Google (X-Robots-Tag: noindex), so only the real domain shows in search.
// - When the CRM sets GA_MEASUREMENT_ID on the Cloudflare Pages project, every page gets the Google Analytics tag with
//   phone tap, email tap and form submit events. No tag is added on *.pages.dev.
export async function onRequest({ request, next, env }) {
  const res = await next();
  const host = new URL(request.url).hostname;
  const preview = host.endsWith(".pages.dev");
  const html = (res.headers.get("content-type") || "").includes("text/html");
  const id = String(env.GA_MEASUREMENT_ID || "");
  const tag = !preview && html && /^G-[A-Z0-9]{4,20}$/.test(id);
  if (!preview && !tag) return res;
  const out = new Response(res.body, res);
  if (preview) out.headers.set("X-Robots-Tag", "noindex");
  if (!tag) return out;
  const snippet = `<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'';if(h.indexOf('tel:')===0)gtag('event','phone_click',{link_url:h});else if(h.indexOf('mailto:')===0)gtag('event','email_click',{link_url:h})},true);
document.addEventListener('submit',function(e){var f=e.target;if(!f||f.matches('[role=search]'))return;gtag('event','form_submit',{form_id:f.id||''})},true);</script>`;
  return new HTMLRewriter().on("head", { element(el) { el.append(snippet, { html: true }); } }).transform(out);
}
