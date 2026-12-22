import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, SlidersHorizontal, X } from "lucide-react";
import HorizontalScroller from "./HorizontalScroller";
import ProductFilters from "./ProductFilters";
import { API } from "../lib/api";
import { STORE_CATEGORIES } from "../lib/categories";

const CategoryBar = () => {
  const categories = STORE_CATEGORIES;
  const location = useLocation();
  const navigate = useNavigate();

  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [filterCategories, setFilterCategories] = useState(() =>
    STORE_CATEGORIES.map((category) => category.name),
  );

  const params = new URLSearchParams(location.search);
  const searchQuery = params.get("search") || "";
  const selectedCategory = params.get("category") || "";
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const sort = params.get("sort") || "newest";

  const activeFilterCount = [
    selectedCategory !== "",
    minPrice !== "",
    maxPrice !== "",
    sort !== "newest",
  ].filter(Boolean).length;

  const updateFilters = (updates) => {
    const next = new URLSearchParams(location.search);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === "") {
        next.delete(key);
      } else {
        next.set(key, String(value));
      }
    });
    if (!("page" in updates)) next.delete("page");
    const isCatalogPage =
      location.pathname === "/" || location.pathname === "/products";
    navigate(
      {
        pathname: isCatalogPage ? location.pathname : "/products",
        search: next.toString(),
      },
      { replace: isCatalogPage },
    );
  };

  useEffect(() => {
    let active = true;
    const fetchCategories = async () => {
      try {
        const { data } = await API.get("/products/categories");
        if (active && Array.isArray(data) && data.length > 0) {
          setFilterCategories(data);
        }
      } catch {
        if (active) {
          setFilterCategories(STORE_CATEGORIES.map((c) => c.name));
        }
      }
    };
    fetchCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!filterDrawerOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setFilterDrawerOpen(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [filterDrawerOpen]);

  const handleViewResults = () => {
    setFilterDrawerOpen(false);
    const isCatalogPage =
      location.pathname === "/" || location.pathname === "/products";
    if (!isCatalogPage) {
      navigate({ pathname: "/products", search: location.search });
      return;
    }
    requestAnimationFrame(() => {
      const productsSection = document.getElementById("products");
      if (productsSection) {
        productsSection.scrollIntoView({ behavior: "smooth" });
      }
    });
  };

  return (
    <>
      <div className="bg-[#001a4d] border-b border-[#001a4d] sticky top-14 z-40 overflow-visible">
        <div className="flex w-full items-center gap-2 px-2 sm:px-3 lg:px-4 overflow-visible">
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(true)}
            aria-label="Open category filters"
            aria-expanded={filterDrawerOpen}
            aria-controls="category-filter-drawer"
            className="relative -ml-1.5 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg p-1.5 text-white transition hover:bg-white/15 hover:text-yellow-300 focus:outline-none focus:ring-2 focus:ring-yellow-300/70"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            {activeFilterCount > 0 && (
              <span
                className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#ff8c42] ring-2 ring-[#001a4d]"
                aria-hidden="true"
              />
            )}
          </button>

          <HorizontalScroller
            ariaLabel="Store categories"
            className="min-w-0 flex-1"
            contentClassName="flex items-center gap-2 px-2 py-1"
          >
            {categories.map((category) => (
              <Link
                key={category.slug}
                to={`/category/${category.slug}`}
                className="block whitespace-nowrap rounded-lg border border-transparent px-2.5 py-1 text-sm font-semibold text-white transition-colors hover:border-yellow-300/70 hover:text-yellow-300"
              >
                {category.name}
              </Link>
            ))}
          </HorizontalScroller>
        </div>
      </div>

      {filterDrawerOpen && (
        <div
          className="fixed inset-0 z-60 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Category and product filters"
          id="category-filter-drawer"
        >
          <div
            className="fixed inset-0 bg-[#001a4d]/45 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setFilterDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col bg-white shadow-2xl animate-slide-in-left">
            <div className="flex items-center justify-between border-b border-[#e5e1e9] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal
                  className="h-4 w-4 text-[#1a146b]"
                  aria-hidden="true"
                />
                <h2 className="brand-heading text-lg font-bold text-[#1a146b]">
                  Filters
                </h2>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1a146b] px-1.5 text-[11px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label="Close filters"
                className="cursor-pointer rounded-lg p-1.5 text-[#474651] transition hover:bg-[#f6f2fa] hover:text-[#1a146b]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <ProductFilters
                variant="drawer"
                categories={filterCategories}
                selectedCategory={selectedCategory}
                onCategoryChange={(value) => updateFilters({ category: value })}
                minPrice={minPrice}
                onMinPriceChange={(value) => updateFilters({ minPrice: value })}
                maxPrice={maxPrice}
                onMaxPriceChange={(value) => updateFilters({ maxPrice: value })}
                sort={sort}
                onSortChange={(value) => updateFilters({ sort: value })}
                onClearFilters={() =>
                  updateFilters({
                    category: "",
                    minPrice: "",
                    maxPrice: "",
                    sort: "",
                    search: searchQuery,
                  })
                }
              />
            </div>

            <div className="border-t border-[#e5e1e9] bg-[#fcf8ff] px-5 py-4">
              <button
                type="button"
                onClick={handleViewResults}
                className="w-full cursor-pointer rounded-lg bg-[#001a4d] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#003366] active:scale-[0.98]"
              >
                View results
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

export default CategoryBar;
