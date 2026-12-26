"use client";
import CategoriesGrid from "@/components/CategoriesGrid";
import PortfolioSection from "@/components/OurPortfolio";
import HeroCarousel from "@/components/HeroCarousel";
import HeroSection from "@/components/HeroSection";
import ProductionSteps from "@/components/ProductionSteps";
import WhyChooseUs from "@/components/WhyChooseUs";
import ClientTestimonials from "@/components/ClientsTestimonials";
import FeaturedBlogs from "@/components/FeaturedBlogs";
import FAQs from "@/components/FAQ";
import Contact from "./contact/page";
import ShopHomeView from "@/components/ShopHomeView";
import { useStoreMode } from "@/context/StoreModeContext";

export default function Home() {
  const { isShopMode } = useStoreMode();

  if (isShopMode) {
    return <ShopHomeView />;
  }

  return (
    <div className="gap-4 dark:bg-black bg-transparent font-sans transition-colors duration-300">
      {/* Switch between HeroSection and HeroCarousel anytime */}
      {/* <HeroCarousel /> */}
      <HeroSection />
      <PortfolioSection />
      <div id="categories">
        <CategoriesGrid />
      </div>
      <ProductionSteps />
      <WhyChooseUs />
      <div id="testimonials">
        <ClientTestimonials />
      </div>
      <div id="journal">
        <FeaturedBlogs />
      </div>
      <FAQs />
      <Contact />
    </div>
  );
}
