document.addEventListener("DOMContentLoaded", async () => {
  const form = document.querySelector("#login-form"), note = document.querySelector("#notice");
  if (!window.db) { message(note, "Set the Supabase URL and anon key in admin/js/config.js before signing in.", true); }
  if (window.db) {
    const { data: { session } } = await db.auth.getSession();
    if (session) { location.href = "dashboard.html"; return; }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]"); button.disabled = true;
    try {
      const { data, error } = await db.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value });
      if (error) throw error;
      const { data: allowed, error: roleError } = await db.rpc("is_admin");
      if (roleError || !allowed) { await db.auth.signOut(); throw new Error("This account is not authorised to manage the site."); }
      location.href = "dashboard.html";
    } catch (error) { message(note, error.message || "Could not sign in.", true); button.disabled = false; }
  });
});
