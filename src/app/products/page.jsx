"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams, useRouter } from "next/navigation";

import { fetchCategories } from "@/ReduxToolkit/CategoriesSlice";
import { fetchProducts } from "@/ReduxToolkit/ProductsSlice";
import { useStoreMode } from "@/context/StoreModeContext";
import { isProductShopReady } from "@/app/utils/storeConfig";

import ProductCard from "@/components/ProductCard";

export default function AllProductsPage() {
return (
    <Suspense fallback={<div className="text-white p-10">Loading...</div>}>
      <Products />
    </Suspense>
  );
}

function Products() {
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlCategory = searchParams.get("category");

  // ------------------ REDUX STATE ------------------
  const {
    categories = [],
    fetched: categoriesFetched,
  } = useSelector((state) => state.categories || {});

  const {
    products = [],
    fetchedProducts,
  } = useSelector((state) => state.products || {});

  // ------------------ LOCAL STATE ------------------
  const { isShopMode } = useStoreMode();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  // ------------------ FETCH DATA ------------------
  useEffect(() => {
    if (!categoriesFetched) {
      dispatch(fetchCategories());
    }
  }, [dispatch, categoriesFetched]);

  useEffect(() => {
    if (!fetchedProducts) {
      dispatch(fetchProducts());
    }
  }, [dispatch, fetchedProducts]);

  // ------------------ RESET SUBCATEGORY WHEN CATEGORY CHANGES ------------------
  useEffect(() => {
    setSelectedSubcategory("all");
  }, [selectedCategory, urlCategory]);

  // ------------------ AVAILABLE SUBCATEGORIES ------------------
  const availableSubcategories = useMemo(() => {
    if (!Array.isArray(categories)) return [];

    if (urlCategory) {
      const cat = categories.find((c) => c.title === urlCategory);
      return Array.isArray(cat?.subcategories) ? cat.subcategories : [];
    }

    if (selectedCategory === "all") {
      return categories.flatMap((c) => (Array.isArray(c.subcategories) ? c.subcategories : []));
    }

    const matched = categories.find(
      (c) => c.title === selectedCategory
    );

    return Array.isArray(matched?.subcategories) ? matched.subcategories : [];
  }, [categories, selectedCategory, urlCategory]);

 const hasActiveFilters =
  searchTerm.trim() !== "" ||
  selectedCategory !== "all" ||
  selectedSubcategory !== "all" ||
  sortBy !== "featured";



  const clearFilters = () => {
  setSearchTerm("");
  setSelectedCategory("all");
  setSelectedSubcategory("all");
  setSortBy("featured");
};

  const filteredProducts = useMemo(() => {
  let list = Array.isArray(products) ? products : [];

  // In Ready-to-Buy Shop mode, only show products that have a price set in Admin
  if (isShopMode) {
    list = list.filter(isProductShopReady);
  }

  // 1️⃣ CATEGORY FILTER
  if (urlCategory) {
    const category = categories.find(
      (c) => c.title === urlCategory
    );

    if (!category) return [];

    list = list.filter((p) =>
      Array.isArray(category.subcategories) && category.subcategories.includes(p.subcategory)
    );
  } else if (selectedCategory !== "all") {
    const category = categories.find(
      (c) => c.title === selectedCategory
    );

    if (!category) return [];

    list = list.filter((p) =>
      Array.isArray(category.subcategories) && category.subcategories.includes(p.subcategory)
    );
  }

  // 2️⃣ SUBCATEGORY FILTER
  if (selectedSubcategory !== "all") {
    list = list.filter(
      (p) => p.subcategory === selectedSubcategory
    );
  }

  // 3️⃣ SEARCH FILTER (FINAL)
  if (searchTerm.trim()) {
    const term = searchTerm.toLowerCase();

    list = list.filter(
      (p) =>
        p.title?.toLowerCase().includes(term) ||
        p.name?.toLowerCase().includes(term) ||
        p.description?.toLowerCase().includes(term)
    );
  }

  // 4️⃣ SHOP PRICE SORT
  if (isShopMode && sortBy === "price_asc") {
    list = [...list].sort((a, b) => Number(a.price) - Number(b.price));
  } else if (isShopMode && sortBy === "price_desc") {
    list = [...list].sort((a, b) => Number(b.price) - Number(a.price));
  }

  return list;
}, [
  products,
  categories,
  urlCategory,
  selectedCategory,
  selectedSubcategory,
  searchTerm,
  isShopMode,
  sortBy,
]);


  // ------------------ UI ------------------
  return (
    <div className="dark:bg-black bg-transparent text-current min-h-screen p-2 md:p-[70px] transition-colors duration-300">
      {/* HEADER */}
<div className="flex flex-col gap-4 mb-10 md:flex-row md:items-center md:justify-between">
  {/* Back Button */}
  <button
    onClick={() => router.push("/")}
    className="self-start md:self-auto border-2 border-[#FCA600] rounded-lg text-[#FCA600] px-4 py-2 md:px-6 md:py-3 hover:bg-[#FCA600] hover:text-black transition font-medium"
  >
    ← Back
  </button>

  {/* Heading */}
  <h1 className="font-editorial font-bold text-3xl md:text-4xl lg:text-5xl text-center">
    {urlCategory ? (
      <>
        {urlCategory}
        <span className="italic font-semibold text-[#FCA600]"> Products</span>
      </>
    ) : isShopMode ? (
      <>
        Shop <span className="italic font-semibold text-[#FCA600]">In-Stock Gear</span>
      </>
    ) : (
      <>
        All <span className="italic font-semibold text-[#FCA600]">Products</span>
      </>
    )}
  </h1>

  {/* Spacer only for desktop */}
  <div className="hidden md:block w-[120px]" />
</div>


      {/* 🔽 FILTERS (ONLY ON ALL PRODUCTS PAGE) */}
      {!urlCategory && (


       <div className="flex flex-col md:flex-row gap-4 mb-8 items-stretch">
  {/* 🔍 SEARCH */}
  <div className="w-full md:max-w-sm">
    <input
      type="text"
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      placeholder="Search products..."
      className="w-full h-[44px] dark:bg-black bg-white border dark:border-gray-600 border-[#C67D00]/30 dark:text-white text-[#18181B] px-4 rounded-md
                 focus:outline-none focus:border-[#FCA600] shadow-sm"
    />
  </div>

  {/* CATEGORY */}
  <select
    value={selectedCategory}
    onChange={(e) => setSelectedCategory(e.target.value)}
    className="w-full md:w-[220px] h-[44px] dark:bg-black bg-white border dark:border-gray-600 border-[#C67D00]/30 dark:text-white text-[#18181B] px-4 rounded-md
               focus:outline-none focus:border-[#FCA600] shadow-sm"
  >
    <option value="all">All Categories</option>
    {categories.map((c) => (
      <option key={c.title} value={c.title}>
        {c.title}
      </option>
    ))}
  </select>

  {/* SUBCATEGORY */}
  <select
    value={selectedSubcategory}
    onChange={(e) => setSelectedSubcategory(e.target.value)}
    className="w-full md:w-[220px] h-[44px] dark:bg-black bg-white border dark:border-gray-600 border-[#C67D00]/30 dark:text-white text-[#18181B] px-4 rounded-md
               focus:outline-none focus:border-[#FCA600] shadow-sm"
  >
    <option value="all">All Subcategories</option>
    {availableSubcategories.map((sub) => (
      <option key={sub} value={sub}>
        {sub}
      </option>
    ))}
  </select>

  {/* PRICE SORT IN SHOP MODE */}
  {isShopMode && (
    <select
      value={sortBy}
      onChange={(e) => setSortBy(e.target.value)}
      className="w-full md:w-[200px] h-[44px] dark:bg-black bg-white border dark:border-gray-600 border-[#C67D00]/30 dark:text-white text-[#18181B] px-4 rounded-md
                 focus:outline-none focus:border-[#FCA600] shadow-sm"
      aria-label="Sort by price"
    >
      <option value="featured">Sort: Featured</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  )}

  {hasActiveFilters && (
  <button
    onClick={clearFilters}
    className="h-[44px]  border-2 border-[#FCA600] rounded-lg text-[#FCA600] px-6  hover:bg-[#FCA600] hover:text-black transition font-medium"
        >
    ✖ Clear Filters
  </button>
)}
  
</div>

      )}

      {/* PRODUCTS GRID */}
      {filteredProducts.length === 0 ? (
        <p className="text-gray-400 text-center mt-20">
          No products found
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product._id || product.id}
              product={product}
            />
          ))}
        </div>
      )}
    </div>
  );
}
