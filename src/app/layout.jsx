import { JetBrains_Mono, Outfit, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta-google',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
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
      className={`${plusJakartaSans.variable} ${outfit.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#F4F8FC] font-sans text-[#0B1C30] antialiased selection:bg-[#5B9BD5]/25 selection:text-[#0B2545]">
        {children}
      </body>
    </html>
  );
}
