document.addEventListener("DOMContentLoaded", async () => {
  const form = document.querySelector("#product-form"), notice = document.querySelector("#notice"), params = new URLSearchParams(location.search), id = params.get("id");
  try {
    await requireAdmin();
    if (id) {
      document.querySelector("#form-title").textContent = "Edit product";
      const { data, error } = await db.from("products").select("*").eq("id", id).single();
      if (error) throw error;
      for (const field of ["name", "description", "price", "currency", "original_price", "category", "slug", "amazon_url"]) form.elements[field].value = data[field] ?? "";
      form.elements.sizes.value = (data.sizes || []).join(", "); form.elements.colours.value = (data.colours || []).join(", ");
      form.elements.is_featured.checked = data.is_featured; form.elements.is_best_seller.checked = data.is_best_seller; form.elements.is_published.checked = data.is_published;
      window.existing = data;
      if (data.main_image_url) { document.querySelector("#current-image").src = data.main_image_url; document.querySelector("#current-image").hidden = false; }
      document.querySelector("#gallery-current").innerHTML = (data.gallery_image_urls || []).map(src => `<img src="${htmlEscape(src)}" alt="" class="admin-thumb">`).join("");
    }
    [form.elements.main_image, form.elements.gallery_images].forEach(input => input.addEventListener("change", () => {
      if (input === form.elements.main_image && input.files[0]) { const img = document.querySelector("#current-image"); img.src = URL.createObjectURL(input.files[0]); img.hidden = false; }
      if (input === form.elements.gallery_images) document.querySelector("#gallery-preview").innerHTML = [...input.files].map(file => `<img src="${URL.createObjectURL(file)}" alt="" class="admin-thumb">`).join("");
    }));
    form.addEventListener("submit", async event => {
      event.preventDefault(); if (!form.reportValidity()) return;
      const submit = form.querySelector("button[type=submit]"); submit.disabled = true; message(notice, "Saving product…");
      let mainUrl = window.existing?.main_image_url || null, galleryUrls = window.existing?.gallery_image_urls || [];
      const upload = async file => {
        if (!file) return null;
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error("Choose a JPEG, PNG, WebP or GIF image.");
        if (file.size > 5 * 1024 * 1024) throw new Error("Each image must be 5 MB or smaller.");
        const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
        const path = `${crypto.randomUUID()}-${safeName}`;
        const { error } = await db.storage.from("product-images").upload(path, file, { upsert: false, contentType: file.type });
        if (error) throw error;
        return db.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      };
      try {
        if (form.elements.main_image.files[0]) mainUrl = await upload(form.elements.main_image.files[0]);
        if (form.elements.gallery_images.files.length > 8 || galleryUrls.length + form.elements.gallery_images.files.length > 8) throw new Error("A product can have up to 8 additional images.");
        const additions = await Promise.all([...form.elements.gallery_images.files].map(upload));
        galleryUrls = galleryUrls.concat(additions.filter(Boolean));
        const value = name => form.elements[name].value.trim();
        const record = { name: value("name"), description: value("description"), price: Number(value("price")), currency: value("currency"), original_price: value("original_price") ? Number(value("original_price")) : null, category: value("category"), slug: value("slug").toLowerCase(), sizes: value("sizes").split(",").map(x => x.trim()).filter(Boolean), colours: value("colours").split(",").map(x => x.trim()).filter(Boolean), amazon_url: value("amazon_url"), main_image_url: mainUrl, gallery_image_urls: galleryUrls, is_featured: form.elements.is_featured.checked, is_best_seller: form.elements.is_best_seller.checked, is_published: form.elements.is_published.checked };
        if (!record.name || !record.description || !record.category || !record.slug) throw new Error("Complete all required product details.");
        if (![record.sizes, record.colours].every(values => values.length <= 20 && values.every(item => item.length <= 50))) throw new Error("Enter no more than 20 sizes or colours, with up to 50 characters each.");
        if (record.original_price && record.original_price < record.price) throw new Error("Original price should be greater than or equal to the current price.");
        if (!record.main_image_url) throw new Error("Upload a main product image.");
        if (!/^https:\/\/(www\.)?amazon\.[a-z.]+\//i.test(record.amazon_url)) throw new Error("Use a valid HTTPS Amazon product URL.");
        const result = id ? await db.from("products").update(record).eq("id", id) : await db.from("products").insert(record);
        if (result.error) throw result.error;
        if (id && window.existing?.main_image_url && window.existing.main_image_url !== mainUrl) {
          const path = new URL(window.existing.main_image_url).pathname.split("/product-images/")[1];
          if (path) await db.storage.from("product-images").remove([path]);
        }
        location.href = "products.html";
      } catch (error) { message(notice, error.message || "Could not save product.", true); submit.disabled = false; }
    });
  } catch (error) { message(notice, error.message, true); }
  document.querySelector("#sign-out").addEventListener("click", signOutAdmin);
});
