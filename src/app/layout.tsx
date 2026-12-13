import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { Suspense } from "react";
import "./globals.css";
import { cn } from "@/lib/utils";
import GuestAIChatbotBoundary from "@/components/guest-portal/GuestAIChatbotBoundary";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Grand Azure Everywhere",
  description: "Luxury hotels in Karachi, Islamabad and Lahore",
  icons: {
    icon: "/grand-azure-icon-premium.svg",
    apple: "/grand-azure-icon-premium.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full antialiased font-sans",
        inter.variable,
        playfair.variable
      )}
    >
      <body className="min-h-full flex flex-col overflow-x-clip bg-background text-body">
        {children}
        <Toaster position="top-right" />
        <Suspense fallback={null}>
          <GuestAIChatbotBoundary />
        </Suspense>
      </body>
    </html>
  );
}
