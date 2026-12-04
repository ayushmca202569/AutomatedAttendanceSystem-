import "./globals.css";

export const metadata = {
  title: "AttendWise",
  description: "Attendance management and analytics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
