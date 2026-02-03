import { SocketProvider } from "@/lib/SocketProvider";
import { LocationProvider } from "@/lib/LocationProvider";
import Footer from "@/components/Footer";
import { Jersey_15 } from "next/font/google";
import "./globals.css";

const jersey15 = Jersey_15({
  variable: "--font-jersey-15",
  weight: "400",
  subsets: ["latin"]
});

export const metadata = {
  title: "Pixel Drift",
  description: "A live interactive experience presented by For Good & Company",
  robots: {
    index: false,
    follow: false
  },
  icons: {
    icon: "/favicon.svg"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={[
          `min-h-dvh flex flex-col`,
          `bg-[url('/pixel-gradient-1200.jpg')] bg-cover bg-center bg-no-repeat bg-black`,
          `text-white ${jersey15.className} antialiased`
        ].join(" ")}
      >
        <LocationProvider>
          <SocketProvider>
            <header className="p-2 bg-black gradient-border-bottom">
              <h1 className="text-center">Pixel Drift</h1>
            </header>
            <main className="relative grow z-10 max-w-md mx-auto p-6">{children}</main>
            <Footer />
            <div className="fixed inset-0 w-screen min-h-screen gradient-background opacity-30 -z-10" />
            <div className="fixed inset-0 w-screen min-h-screen bg-black/50 -z-10" />
          </SocketProvider>
        </LocationProvider>
      </body>
    </html>
  );
}
