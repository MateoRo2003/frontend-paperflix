import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import './webview.css';
import { AuthProvider } from '@/hooks/useAuth';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { StageProvider } from '@/contexts/StageContext';
import AppShell from '@/components/AppShell';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'PaperFlix - Plataforma Educativa',
  description: 'Recursos educativos digitales para docentes y alumnos',
};

// Pre-hydration script: sets wv-mode + saved theme on desktop teacher routes
// before first paint to prevent a flash of legacy violet styles.
const STAGE_PREHYDRATE = `(function(){try{if(location.pathname.indexOf('/admin')===0||window.innerWidth<768)return;var t=localStorage.getItem('pf_theme');var cls=t==='claro'?'claro':'violet';document.documentElement.classList.add('wv-mode',cls);document.body.classList.add('wv-body');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable} suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: STAGE_PREHYDRATE }} />
        <AuthProvider>
          <SettingsProvider>
            <StageProvider>
              <AppShell>{children}</AppShell>
            </StageProvider>
          </SettingsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
