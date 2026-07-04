import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Investment Research Agent",
  description: "Structured investment decision analytics platform powered by LangGraph.js and Gemini.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
