document.addEventListener("DOMContentLoaded", async () => {
  const notice = document.querySelector("#notice");
  try {
    await requireAdmin();
    const { data, error } = await db.from("products").select("id,name,category,price,currency,is_published,is_featured,main_image_url,gallery_image_urls").order("created_at", { ascending: false });
    if (error) throw error;
    const rows = data || [], categories = [...new Set(rows.map(p => p.category))].sort();
    const category = document.querySelector("#category-filter");
    categories.forEach(c => category.add(new Option(c, c)));
    const draw = () => {
      const query = document.querySelector("#search").value.toLowerCase();
      const selectedCategory = category.value, status = document.querySelector("#status-filter").value;
      const filtered = rows.filter(p => p.name.toLowerCase().includes(query) && (!selectedCategory || p.category === selectedCategory) && (!status || String(p.is_published) === status));
      document.querySelector("#product-rows").innerHTML = filtered.map(p => `<tr><td><img class="admin-thumb" src="${htmlEscape(p.main_image_url || "../images/product-item-1.jpg")}" alt=""></td><td>${htmlEscape(p.name)}</td><td>${htmlEscape(p.category)}</td><td>${money(p.price, p.currency)}</td><td>${p.is_published ? "Published" : "Unpublished"}</td><td><a class="btn btn-outline-dark btn-sm" href="edit-product.html?id=${encodeURIComponent(p.id)}">Edit</a> <button class="btn btn-outline-danger btn-sm" data-delete="${htmlEscape(p.id)}">Delete</button></td></tr>`).join("");
      document.querySelector("#empty").hidden = filtered.length > 0;
    };
    draw();
    ["#search", "#category-filter", "#status-filter"].forEach(sel => document.querySelector(sel).addEventListener("input", draw));
    document.querySelector("#product-rows").addEventListener("click", async event => {
      const id = event.target.dataset.delete; if (!id) return;
      if (!confirm("Delete this product? This action cannot be undone.")) return;
      const product = rows.find(p => p.id === id);
      const paths = [product.main_image_url, ...(product.gallery_image_urls || [])].filter(Boolean).map(value => { try { return new URL(value).pathname.split("/product-images/")[1]; } catch { return null; } }).filter(Boolean);
      const { error } = await db.from("products").delete().eq("id", id);
      if (error) { message(notice, error.message, true); return; }
      if (paths.length) await db.storage.from("product-images").remove(paths);
      location.reload();
    });
  } catch (error) { message(notice, error.message, true); }
  document.querySelector("#sign-out").addEventListener("click", signOutAdmin);
});
