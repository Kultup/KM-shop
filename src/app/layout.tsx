import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/context/ThemeContext";
import { CartProvider } from "@/context/CartContext";
import { DepartmentProvider } from "@/context/DepartmentContext";
import { ToastProvider } from "@/components/Toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getSessionUser } from "@/lib/auth";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Країна Мрій 🌈 | Дитячий Інтернет-Магазин",
  description: "Великий асортимент дитячих товарів та іграшок. Швидка доставка по всій Україні.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();

  return (
    <html lang="uk" className="h-full">
      <body className={`${inter.variable} ${outfit.variable} font-sans flex flex-col min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0b0f19] dark:text-slate-100 antialiased transition-colors duration-300`}>
        <ThemeProvider>
          <CartProvider>
            <DepartmentProvider>
              <ToastProvider>
                <Header user={user} />
                <main className="flex-grow pt-24 pb-16 px-4 md:px-8 max-w-7xl mx-auto w-full transition-all duration-300">
                  {children}
                </main>
                <Footer />
              </ToastProvider>
            </DepartmentProvider>
          </CartProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
