(() => {
  const createClient = window.supabase?.createClient;
  const url = window.KAIRA_SUPABASE_URL;
  const key = window.KAIRA_SUPABASE_ANON_KEY;
  const ready = createClient && url && key && !url.includes("YOUR_") && !key.includes("YOUR_");
  window.db = ready ? createClient(url, key) : null;
  window.requireAdmin = async () => {
    if (!window.db) throw new Error("Add your Supabase URL and anon key in admin/js/config.js first.");
    const { data: { session } } = await window.db.auth.getSession();
    if (!session) { location.href = "login.html"; return null; }
    const { data, error } = await window.db.rpc("is_admin");
    if (error || !data) { await window.db.auth.signOut(); location.href = "login.html"; return null; }
    return session.user;
  };
  window.signOutAdmin = async () => { await window.db?.auth.signOut(); location.href = "login.html"; };
  window.htmlEscape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  window.money = (value, currency = "GBP") => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(value));
  window.message = (node, text, error = false) => { node.textContent = text; node.classList.toggle("is-error", error); node.hidden = !text; };
})();
