document.addEventListener("DOMContentLoaded", async () => {
  const form = document.querySelector("#gallery-form"), notice = document.querySelector("#notice"), list = document.querySelector("#gallery-images");
  let rows = [];
  try {
    await requireAdmin();
    const refresh = async () => {
      const { data, error } = await db.from("gallery_images").select("id,title,image_url,storage_path,display_order,created_at").order("display_order").order("created_at");
      if (error) throw error;
      rows = data || [];
      list.innerHTML = rows.map((row, index) => `<article class="gallery-admin-item"><img src="${htmlEscape(row.image_url)}" alt="${htmlEscape(row.title || 'Gallery image')}"><div><strong>${htmlEscape(row.title || 'Untitled image')}</strong><p>Order ${index + 1}</p><p>${htmlEscape(row.image_url)}</p></div><div class="gallery-admin-actions"><button class="btn btn-outline-dark btn-sm" data-action="up" data-id="${row.id}" ${index === 0 ? 'disabled' : ''} aria-label="Move up">↑</button><button class="btn btn-outline-dark btn-sm" data-action="down" data-id="${row.id}" ${index === rows.length - 1 ? 'disabled' : ''} aria-label="Move down">↓</button><a class="btn btn-outline-dark btn-sm" href="../gallery-image.html?id=${encodeURIComponent(row.id)}" target="_blank" rel="noopener">Open</a><button class="btn btn-outline-danger btn-sm" data-action="delete" data-id="${row.id}">Delete</button><button class="btn btn-outline-dark btn-sm gallery-copy" data-action="copy" data-id="${row.id}">Copy image link</button></div></article>`).join("") || '<p class="admin-muted">No gallery images yet.</p>';
    };
    await refresh();
    form.addEventListener("submit", async event => {
      event.preventDefault(); if (!form.reportValidity()) return;
      const file = form.elements.image.files[0], button = form.querySelector("button[type=submit]"); button.disabled = true;
      try {
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error("Choose a JPEG, PNG, WebP or GIF image.");
        if (file.size > 5 * 1024 * 1024) throw new Error("The image must be 5 MB or smaller.");
        const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
        const path = `${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await db.storage.from("gallery-images").upload(path, file, { upsert: false, contentType: file.type });
        if (uploadError) throw uploadError;
        const imageUrl = db.storage.from("gallery-images").getPublicUrl(path).data.publicUrl;
        const nextOrder = rows.length ? Math.max(...rows.map(row => row.display_order)) + 1 : 0;
        const { error } = await db.from("gallery_images").insert({ title: form.elements.title.value.trim() || null, image_url: imageUrl, storage_path: path, display_order: nextOrder });
        if (error) { await db.storage.from("gallery-images").remove([path]); throw error; }
        form.reset(); message(notice, "Image uploaded."); await refresh();
      } catch (error) { message(notice, error.message || "Upload failed.", true); }
      finally { button.disabled = false; }
    });
    list.addEventListener("click", async event => {
      const button = event.target.closest("button[data-action]"); if (!button) return;
      const index = rows.findIndex(row => row.id === button.dataset.id), action = button.dataset.action;
      try {
        if (action === "copy") {
          const url = new URL(`../gallery-image.html?id=${encodeURIComponent(rows[index].id)}`, location.href).href;
          await navigator.clipboard.writeText(url); message(notice, "Shareable image page link copied."); return;
        }
        if (action === "delete") {
          if (!confirm("Delete this gallery image?")) return;
          const row = rows[index];
          const { error } = await db.from("gallery_images").delete().eq("id", row.id); if (error) throw error;
          await db.storage.from("gallery-images").remove([row.storage_path]);
        } else {
          const otherIndex = index + (action === "up" ? -1 : 1); if (otherIndex < 0 || otherIndex >= rows.length) return;
          const first = rows[index], second = rows[otherIndex], temporary = Math.max(...rows.map(row => row.display_order)) + 1;
          let result = await db.from("gallery_images").update({display_order:temporary}).eq("id",first.id); if (result.error) throw result.error;
          result = await db.from("gallery_images").update({display_order:first.display_order}).eq("id",second.id); if (result.error) throw result.error;
          result = await db.from("gallery_images").update({display_order:second.display_order}).eq("id",first.id); if (result.error) throw result.error;
        }
        await refresh();
      } catch (error) { message(notice, error.message || "Could not update the gallery.", true); }
    });
  } catch (error) { message(notice, error.message, true); }
  document.querySelector("#sign-out").addEventListener("click", signOutAdmin);
});
