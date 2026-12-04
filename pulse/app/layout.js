import "./globals.css";

export const metadata = {
  title: "Pulse",
  description: "Student feedback, understood and acted on."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
