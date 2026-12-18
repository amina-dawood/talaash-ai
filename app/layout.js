import "./globals.css";

export const metadata = {
  title: "TALAASH AI — Opportunities matched to you",
  description:
    "Discover scholarships, internships, jobs, and tenders across Pakistan matched to your profile with DNotifier AI.",
};

export const viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
        {children}
      </body>
    </html>
  );
}
