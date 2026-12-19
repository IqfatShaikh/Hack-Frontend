import { Inter, JetBrains_Mono, Manrope } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta-google',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-outfit-google',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono-google',
  display: 'swap',
});

export const metadata = {
  title: 'AQUANEX — AI-Powered Water Intelligence & Management',
  description:
    'Municipal water intelligence, leakage detection, tanker logistics, IoT monitoring, and AI Voice Operations.',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#F4F8FC] font-sans text-[#0B1C30] antialiased selection:bg-[#5B9BD5]/25 selection:text-[#0B2545]">
        {children}
      </body>
    </html>
  );
}
