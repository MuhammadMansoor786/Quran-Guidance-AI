import React, { useEffect } from 'react';
import { QuranProvider, useQuran } from './context/QuranContext.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { useLanguage } from './context/LanguageContext.tsx';
import { Header } from './components/Header.tsx';
import AuthPage from './components/AuthPage';
import { Phase1RecitationChecker } from './components/Phase1RecitationChecker.tsx';
import { Phase2AudioListening } from './components/Phase2AudioListening.tsx';
import { Phase3QuranStatistics } from './components/Phase3QuranStatistics.tsx';
import { Phase4MasnoonDuain } from './components/Phase4MasnoonDuain.tsx';
import { Phase5UserDashboard } from './components/Phase5UserDashboard.tsx';
import { Phase5ZakatUshrCalculator } from './components/Phase5ZakatUshrCalculator.tsx';
import { Phase6HalalChecker } from './components/Phase6HalalChecker.tsx';
import { Phase7SpiritualGuidance } from './components/Phase7SpiritualGuidance.tsx';
import { Phase8InheritanceCalculator } from './components/Phase8InheritanceCalculator.tsx';
import { PhaseQuranOpinionAI } from './components/PhaseQuranOpinionAI.tsx';
import { ModernChatDashboard } from './components/ModernChatDashboard.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { BookOpen, Heart, Sparkles } from 'lucide-react';

const AppContent: React.FC = () => {
  const { activeTab, setActiveTab, clientPreviewMode, updateUser } = useQuran();
  const { isAuthenticated, isAuthReady, user } = useAuth();
  const { t, isRTL } = useLanguage();

  useEffect(() => {
    if (user?.name && user.email) {
      updateUser({ name: user.name, email: user.email });
    }
  }, [user?.email, user?.name]);

  useEffect(() => {
    if (activeTab === 'admin' && (!user?.is_admin || clientPreviewMode)) {
      setActiveTab('progress');
    }
  }, [activeTab, clientPreviewMode, setActiveTab, user?.is_admin]);

  if (!isAuthReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-950 text-sm text-stone-300">
        {t('Verifying your account...')}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="min-h-screen bg-stone-950 text-stone-100 flex flex-col font-sans selection:bg-emerald-600 selection:text-white">
      {/* Sticky Header */}
      <Header />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'opinion' && <PhaseQuranOpinionAI />}
        {activeTab === 'guidance' && <Phase7SpiritualGuidance />}
        {activeTab === 'inheritance' && <Phase8InheritanceCalculator />}
        {activeTab === 'recite' && <Phase1RecitationChecker />}
        {activeTab === 'listen' && <Phase2AudioListening />}
        {activeTab === 'stats' && <Phase3QuranStatistics />}
        {activeTab === 'duas' && <Phase4MasnoonDuain />}
        {activeTab === 'zakat' && <Phase5ZakatUshrCalculator />}
        {activeTab === 'halal' && <Phase6HalalChecker />}
        {activeTab === 'dashboard' && <ModernChatDashboard />}
        {activeTab === 'progress' && <Phase5UserDashboard />}
        {activeTab === 'admin' && user?.is_admin && <AdminDashboard />}
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 border-t border-stone-800/80 py-8 px-4 text-center text-xs text-stone-400 mt-12">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-center space-x-2 text-emerald-400 font-arabic text-base">
            <span dir="rtl" lang="ar">رَبِّ زِدْنِي عِلْمًا</span>
            <span dir="ltr">— {t('My Lord, increase me in knowledge.')} (Surah Ta-Ha 20:114)</span>
          </div>

          <p className="text-stone-400 max-w-xl mx-auto leading-relaxed">
            {t('Quran Guidance AI is dedicated to authentic Quran memorization, recitation correction, listening, and Islamic knowledge.')}
          </p>

          <div className="flex items-center justify-center space-x-4 pt-2 text-[11px] text-stone-500">
            <span>{t('114 Verified Surahs')}</span>
            <span>•</span>
            <span dir="ltr">Hafs 'an 'Asim Standard</span>
            <span>•</span>
            <span>{t('Authentic Hadith References')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

const AuthenticatedQuranProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  return <QuranProvider key={user?.id ?? 'guest'}>{children}</QuranProvider>;
};

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AuthenticatedQuranProvider>
          <AppContent />
        </AuthenticatedQuranProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
