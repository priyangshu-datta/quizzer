import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navigation from "@/components/Navigation";

export const metadata: Metadata = {
    title: "StudyApp - Adaptive Learning Platform",
    description: "Practice or take timed exams with intelligent feedback",
    manifest: "/manifest.json",
    appleWebApp: {
        capable: true,
        statusBarStyle: "default",
        title: "StudyApp",
    },
};

export const viewport: Viewport = {
    themeColor: "#0ea5e9",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <head>
                <link rel="icon" href="/icon-192x192.png" />
                <link rel="apple-touch-icon" href="/icon-512x512.png" />
            </head>
            <body className="antialiased min-h-screen">
                <Navigation />
                <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 animate-fade-in">
                    {children}
                </main>
            </body>
        </html>
    );
}
