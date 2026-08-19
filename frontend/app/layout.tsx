import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HackGrade — AI-Assisted PPT Triage System",
  description: "AI-assisted triage system for hackathon PPT/PDF submissions with zero automated rejections.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased text-ivory-100 selection:bg-teal-500 selection:text-background">
        {children}
      </body>
    </html>
  );
}
