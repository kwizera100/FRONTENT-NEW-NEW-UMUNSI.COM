'use client';

import { useState } from 'react';
import { PostEditor } from './PostEditor';
import '@/app/admin/posts/new/hide-sidebar.css';
import { Image as ImageIcon, X, Menu, LayoutDashboard, FileText, PenSquare, FolderTree, Users, MessageCircle, Coins, Crown, CreditCard, Music, Settings, BookOpen, ChevronDown, ArrowLeft } from 'lucide-react';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/posts', label: 'Articles', icon: FileText },
  { href: '/admin/posts/new', label: 'New Article', icon: PenSquare },
  { href: '/admin/media', label: 'Media', icon: ImageIcon },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/comments', label: 'Comments', icon: MessageCircle },
  { href: '/admin/earnings', label: 'Earnings', icon: Coins },
  { href: '/admin/d2f', label: 'Music Sales', icon: Music },
  { href: '/admin/stories', label: 'Stories', icon: BookOpen },
  { href: '/admin/payment', label: 'Payment & Ads', icon: Crown },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function ArticleWizard() {
  const [step, setStep] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);

  const scrollDown = () => {
    window.scrollBy({ top: 300, behavior: 'smooth' });
  };

  const scrollUp = () => {
    window.scrollBy({ top: -300, behavior: 'smooth' });
  };

  return (
    <div className='min-h-screen bg-white relative'>
      <header className='border-b border-gray-100 px-4 sm:px-6 lg:px-8 py-4'>
        <div className='max-w-5xl mx-auto flex items-center justify-between'>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
          >
            <Menu className='w-6 h-6 text-gray-700' />
          </button>
          <div className='text-sm font-medium text-gray-500'>
            Step {step} of 2 - {step === 1 ? 'Write' : 'Last Publish'}
          </div>
          <div className='flex items-center gap-2'>
            <button
              onClick={scrollUp}
              className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
            >
              <ChevronDown className='w-6 h-6 text-gray-700 rotate-180' />
            </button>
            <button
              onClick={scrollDown}
              className='p-2 hover:bg-gray-100 rounded-lg transition-colors'
            >
              <ChevronDown className='w-6 h-6 text-gray-700' />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <>
          <div
            className='fixed inset-0 bg-black/50 z-40'
            onClick={() => setMenuOpen(false)}
          />
          <div className='fixed top-16 left-4 z-50 bg-white rounded-xl shadow-2xl p-4 w-72 border border-gray-200 flex flex-col max-h-[80vh]'>
            <div className='flex items-center justify-between mb-4 shrink-0'>
              <h3 className='text-sm font-bold text-gray-900'>Navigation</h3>
              <button
                onClick={() => setMenuOpen(false)}
                className='p-1 hover:bg-gray-100 rounded-lg transition-colors'
              >
                <X className='w-4 h-4 text-gray-500' />
              </button>
            </div>
            <nav className='space-y-1 overflow-y-auto flex-1 pr-2'>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    className='flex items-center gap-3 px-4 py-3 hover:bg-gray-100 rounded-lg text-gray-700 font-medium transition-colors'
                  >
                    <Icon className='w-5 h-5 text-gray-500 shrink-0' />
                    {item.label}
                  </a>
                );
              })}
            </nav>
            <div className='mt-4 pt-4 border-t border-gray-200 shrink-0'>
              <a
                href='/admin/posts'
                className='flex items-center gap-3 px-4 py-3 hover:bg-gray-100 rounded-lg text-gray-700 font-medium transition-colors'
              >
                <ArrowLeft className='w-5 h-5 text-gray-500 shrink-0' />
                Back to Articles
              </a>
            </div>
          </div>
        </>
      )}

      {/* PostEditor stays MOUNTED in both steps so the article and its
          real publish button keep working. CSS swaps which column shows. */}
      <div className={step === 1 ? 'wizard-step-1' : 'wizard-step-2'}>
        <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          {step === 2 && (
            <h1 className='text-2xl font-bold text-gray-900 mb-8'>Almost done</h1>
          )}
          <PostEditor
            mode='create'
            publishLabel='Last Publish'
            onBack={() => { setStep(1); window.scrollTo({ top: 0 }); }}
            onSave={() => { window.location.href = '/admin/posts'; }}
          />
        </div>
      </div>

      {step === 1 && (
        <div className='fixed bottom-6 right-6 z-30'>
          <button
            onClick={() => { setStep(2); window.scrollTo({ top: 0 }); }}
            className='px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-colors'
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
