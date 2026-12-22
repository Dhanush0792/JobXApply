document.addEventListener("DOMContentLoaded", () => {
  const filterBtns = document.querySelectorAll(".filter-btn");
  const articles = document.querySelectorAll(".featured-card, .grid .card");

  function getSlug(text) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  function applyFilter(rawSlug) {
    const target = !rawSlug || rawSlug === "all" ? "all" : getSlug(rawSlug);
    filterBtns.forEach(btn => {
      const btnSlug = getSlug(btn.textContent.trim());
      btn.classList.toggle("active", btnSlug === target);
    });

    articles.forEach(article => {
      const categoryElement = article.querySelector(".article-category");
      if (!categoryElement) return;
      const catSlug = getSlug(categoryElement.textContent.trim());
      article.style.display = (target === "all" || catSlug === target) ? "flex" : "none";
    });
  }

  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      window.location.hash = getSlug(btn.textContent.trim());
    });
  });

  window.addEventListener("hashchange", () => {
    applyFilter(window.location.hash.substring(1));
  });

  applyFilter(window.location.hash.substring(1));
});
