(() => {
  const url = window.KAIRA_SUPABASE_URL, key = window.KAIRA_SUPABASE_ANON_KEY;
  const client = url && key && !url.includes("YOUR_") && !key.includes("YOUR_") && window.supabase ? window.supabase.createClient(url, key) : null;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = (value, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency }).format(Number(value));
  const card = p => `<div class="swiper-slide"><div class="product-item image-zoom-effect link-effect"><div class="image-holder position-relative"><a href="product.html?slug=${encodeURIComponent(p.slug)}"><img src="${esc(p.main_image_url || "images/product-item-1.jpg")}" alt="${esc(p.name)}" class="product-image img-fluid"></a><a href="product.html?slug=${encodeURIComponent(p.slug)}" class="btn-icon btn-wishlist" aria-label="View ${esc(p.name)}"><svg width="24" height="24" viewBox="0 0 24 24"><use xlink:href="#heart"></use></svg></a><div class="product-content"><h5 class="element-title text-uppercase fs-5 mt-3"><a href="product.html?slug=${encodeURIComponent(p.slug)}">${esc(p.name)}</a></h5><a href="product.html?slug=${encodeURIComponent(p.slug)}" class="text-decoration-none" data-after="View details"><span>${money(p.price, p.currency)}</span></a></div></div></div></div>`;
  const setSlides = (section, products, emptyText) => {
    const wrapper = document.querySelector(`#${section} .swiper-wrapper`); if (!wrapper) return;
    wrapper.innerHTML = products.length ? products.map(card).join("") : `<div class="swiper-slide"><p class="py-5 text-center">${emptyText}</p></div>`;
    const node = wrapper.closest(".swiper");
    if (node?.swiper) { node.swiper.update(); node.swiper.slideTo(0); }
  };
  document.addEventListener("DOMContentLoaded", async () => {
    if (!client) {
      for (const id of ["new-arrival", "best-sellers", "related-products"]) {
        const wrapper = document.querySelector(`#${id} .swiper-wrapper`);
        if (wrapper) wrapper.innerHTML = '<div class="swiper-slide"><p class="py-5 text-center">Product collection is being set up.</p></div>';
      }
      const detail = document.querySelector("#product-detail");
      if (detail) detail.textContent = "Product details are unavailable until the product service is configured.";
      return;
    }
    try {
      const { data, error } = await client.from("products").select("id,name,slug,price,currency,main_image_url,is_featured,is_best_seller,created_at").eq("is_published", true).order("created_at", { ascending: false });
      if (error) throw error;
      const products = data || [];
      setSlides("new-arrival", products, "No published dresses yet.");
      setSlides("best-sellers", products.filter(p => p.is_best_seller), "No best sellers selected yet.");
      setSlides("related-products", products.filter(p => p.is_featured), "No featured dresses yet.");
    } catch (error) {
      console.error("Could not load published products:", error.message);
      for (const id of ["new-arrival", "best-sellers", "related-products"]) {
        const wrapper = document.querySelector(`#${id} .swiper-wrapper`);
        if (wrapper) wrapper.innerHTML = '<div class="swiper-slide"><p class="py-5 text-center">Products are temporarily unavailable.</p></div>';
      }
    }
    const detailRoot = document.querySelector("#product-detail"); if (!detailRoot) return;
    try {
      const slug = new URLSearchParams(location.search).get("slug");
      if (!slug) throw new Error("Product not found.");
      const { data: p, error } = await client.from("products").select("*").eq("slug", slug).eq("is_published", true).single();
      if (error) throw new Error("This product is unavailable.");
      document.title = `${p.name} | Kaira`;
      detailRoot.innerHTML = `<div class="row g-5"><div class="col-md-6"><img class="img-fluid w-100 mb-3" src="${esc(p.main_image_url || "images/product-item-1.jpg")}" alt="${esc(p.name)}">${(p.gallery_image_urls || []).map(src => `<img class="img-fluid me-2 mb-2" style="width:100px" src="${esc(src)}" alt="${esc(p.name)}">`).join("")}</div><div class="col-md-6 product-info"><h1 class="element-title text-uppercase">${esc(p.name)}</h1><p class="product-price"><strong>${money(p.price, p.currency)}</strong>${p.original_price ? ` <del>${money(p.original_price, p.currency)}</del>` : ""}</p><p>${esc(p.description).replace(/\n/g,"<br>")}</p><p><strong>Category:</strong> ${esc(p.category)}</p>${p.sizes?.length ? `<p><strong>Sizes:</strong> ${p.sizes.map(esc).join(", ")}</p>` : ""}${p.colours?.length ? `<p><strong>Colours:</strong> ${p.colours.map(esc).join(", ")}</p>` : ""}${p.amazon_url ? `<a class="btn btn-dark text-uppercase mt-3" href="${esc(p.amazon_url)}" target="_blank" rel="sponsored nofollow noopener">Shop on Amazon</a>` : ""}</div></div>`;
    } catch (error) { detailRoot.innerHTML = `<p class="text-center py-5">${esc(error.message)}</p>`; }
  });
})();
