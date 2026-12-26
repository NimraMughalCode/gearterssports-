import { Inter, Cormorant_Garamond, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingWhatsApp from "@/components/WhatsAppFloating";
import { Toaster } from 'react-hot-toast';
import ReduxProvider from "@/ReduxToolkit/Provider";
import { ThemeProvider } from "@/context/ThemeContext";
import { StoreModeProvider } from "@/context/StoreModeContext";
import MainWrapper from "@/components/MainWrapper";
import CartDrawer from "@/components/CartDrawer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-outfit",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-heading",
});

export const metadata = {
  metadataBase: new URL("https://www.gearterssports.com"),
  title: {
    default: "Gearters Sports | Best Manufacturer of Gloves & Sports Gear",
    template: "%s | Gearters Sports - Best Manufacturer of Gloves",
  },
  description: "Gearters Sports is recognized among the best manufacturers of gloves, custom combat gear, and high-quality sports accessories. Delivering world-class boxing equipment worldwide.",
  keywords: [
    "best manufacturers of gloves",
    "best manufacturer of sports",
    "Gearters Sports",
    "boxing gloves manufacturers",
    "custom sports accessories",
    "combat sports equipment",
    "mma gloves supplier",
    "boxing gear exporters"
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Gearters Sports | Best Manufacturer of Gloves & Sports Gear",
    description: "Gearters Sports is recognized among the best manufacturers of gloves, custom combat gear, and high-quality sports accessories.",
    url: "https://www.gearterssports.com",
    siteName: "Gearters Sports",
    locale: "en_US",
    type: "website",
  },
};


export default function RootLayout({ children }) {
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Gearters Sports",
    url: "https://www.gearterssports.com",
    logo: "https://www.gearterssports.com/logo-trans.png",
    description: "Gearters Sports is a premier manufacturer and exporter of custom boxing gloves, combat sports equipment, and athletic gear.",
    sameAs: [
      "https://www.instagram.com/gearterssports",
      "https://www.facebook.com/gearterssports"
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+923279988069",
      contactType: "sales",
      availableLanguage: ["English", "Urdu"]
    }
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Gearters Sports",
    url: "https://www.gearterssports.com"
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`light ${cormorant.variable} ${outfit.variable} ${plusJakartaSans.variable} ${inter.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var path = window.location.pathname || '';
                  var isStorefront = !path.startsWith('/admin');
                  var savedTheme = localStorage.getItem('gearters-theme');

                  if (isStorefront) {
                    // Auto-convert any live users on dark theme into light theme
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    if (savedTheme === 'dark') {
                      localStorage.setItem('gearters-theme', 'light');
                    }
                  } else {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${outfit.variable} ${inter.variable} antialiased`}
      >
        <ReduxProvider>
          <ThemeProvider>
            <StoreModeProvider>
              <Toaster position="top-right" />
              <Header />
              <MainWrapper>{children}</MainWrapper>
              <Footer />
              <FloatingWhatsApp />
              <CartDrawer />
            </StoreModeProvider>
          </ThemeProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
