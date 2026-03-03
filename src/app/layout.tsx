// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "POS",
  description: "Point of Sale System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#17171a",
              border: "1px solid #2a2a2e",
              color: "#e8e4dc",
              fontFamily: "'DM Mono', monospace",
            },
          }}
        />
      </body>
    </html>
  );
}
