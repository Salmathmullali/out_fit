document.addEventListener("DOMContentLoaded", async () => {
  try {
    const user = await requireAdmin(); if (!user) return;
    document.querySelector("#admin-email").textContent = user.email;
    const { data: rows, error } = await db.from("products").select("id,name,created_at,is_published,is_featured").order("created_at", { ascending: false });
    if (error) throw error;
    const products = rows || [];
    document.querySelector("#total-count").textContent = products.length;
    document.querySelector("#published-count").textContent = products.filter(p => p.is_published).length;
    document.querySelector("#draft-count").textContent = products.filter(p => !p.is_published).length;
    document.querySelector("#featured-count").textContent = products.filter(p => p.is_featured).length;
    const list = document.querySelector("#recent");
    list.innerHTML = products.slice(0, 6).map(p => `<li><a href="edit-product.html?id=${encodeURIComponent(p.id)}">${htmlEscape(p.name)}</a><span>${new Date(p.created_at).toLocaleDateString()}</span></li>`).join("") || "<li>No products yet.</li>";
  } catch (error) { message(document.querySelector("#notice"), error.message, true); }
  document.querySelector("#sign-out").addEventListener("click", signOutAdmin);
});
