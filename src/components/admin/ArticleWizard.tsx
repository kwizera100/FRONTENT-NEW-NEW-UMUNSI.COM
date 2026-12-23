'use client';

import { useState, useEffect } from 'react';
import { PostEditor } from './PostEditor';
import '@/app/admin/posts/new/hide-sidebar.css';
import { Image as ImageIcon, X, Menu, LayoutDashboard, FileText, PenSquare, FolderTree, Users, MessageCircle, Coins, Crown, CreditCard, Settings, ChevronDown, ArrowLeft } from 'lucide-react';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/posts', label: 'Articles', icon: FileText },
  { href: '/admin/posts/new', label: 'New Article', icon: PenSquare },
  { href: '/admin/media', label: 'Media', icon: ImageIcon },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/comments', label: 'Comments', icon: MessageCircle },
  { href: '/admin/earnings', label: 'Earnings', icon: Coins },
  { href: '/admin/payment', label: 'Payment & Ads', icon: Crown },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function ArticleWizard() {
  const [step, setStep] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState('');
  const [featured, setFeatured] = useState(false);
  const [premium, setPremium] = useState(false);
  const [showAdsense, setShowAdsense] = useState(true);
  const [showAdsterra, setShowAdsterra] = useState(true);
  const [sponsorName, setSponsorName] = useState('');
  const [sponsorUrl, setSponsorUrl] = useState('');
  const [requirePayment, setRequirePayment] = useState(false);
  const [articlePrice, setArticlePrice] = useState(0);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const token = localStorage.getItem('umunsi_admin_token');
        const res = await fetch('/api/categories', {
          headers: token ? { Authorization: 'Bearer ' + token } : {},
        });
        const data = await res.json();
        const cats = Array.isArray(data) ? data : data?.categories;
        if (Array.isArray(cats)) {
          setCategories(cats);
        }
      } catch {}
    };
    loadCategories();
  }, []);

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCoverImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublish = () => {
    // Go back to step 1 and trigger the actual publish from PostEditor
    setStep(1);
    setTimeout(() => {
      const publishButtons = Array.from(document.querySelectorAll('button'));
      for (const btn of publishButtons) {
        if (btn.textContent?.includes('Publish Now') || btn.textContent?.includes('Publish')) {
          (btn as HTMLButtonElement).click();
          return;
        }
      }
    }, 100);
  };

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

      {step === 1 && (
        <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <div className='hide-right-sidebar'>
            <PostEditor mode='create' />
          </div>
          <div className='fixed bottom-6 right-6'>
            <button 
              onClick={() => setStep(2)}
              className='px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-colors'
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
          <h1 className='text-2xl font-bold text-gray-900 mb-8'>Almost done</h1>
          
          <div className='mb-8'>
            <label className='block text-sm font-bold text-gray-700 mb-2'>
              Cover Image — Optional
            </label>
            {coverImage ? (
              <div className='relative aspect-[16/9] rounded-xl overflow-hidden bg-gray-100'>
                <img src={coverImage} alt='Cover' className='w-full h-full object-cover' />
                <button
                  onClick={() => setCoverImage('')}
                  className='absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center'
                >
                  <X className='w-4 h-4' />
                </button>
              </div>
            ) : (
              <div className='border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors'>
                <ImageIcon className='w-12 h-12 text-gray-400 mx-auto mb-3' />
                <p className='text-gray-500 mb-2'>Upload from device or paste a URL</p>
                <input
                  type='file'
                  accept='image/*'
                  onChange={handleCoverUpload}
                  className='hidden'
                  id='cover-upload'
                />
                <label
                  htmlFor='cover-upload'
                  className='inline-block px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg text-sm cursor-pointer transition-colors'
                >
                  Upload Image
                </label>
                <p className='text-xs text-gray-400 mt-2'>Not required</p>
              </div>
            )}
          </div>

          <div className='mb-8'>
            <label className='block text-sm font-bold text-gray-700 mb-2'>
              Categories (hold Ctrl / Cmd to select more than one)
            </label>
            <select 
              multiple
              value={selectedCategories}
              onChange={(e) => {
                const options = Array.from(e.target.selectedOptions).map((o) => o.value);
                setSelectedCategories(options);
              }}
              className='w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none min-h-[150px]'
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className='space-y-6 mb-8'>
            <div className='flex items-center gap-3'>
              <input
                type='checkbox'
                id='featured'
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className='w-5 h-5 rounded border-gray-300'
              />
              <label htmlFor='featured' className='text-sm font-medium text-gray-700'>
                Featured Article
              </label>
            </div>

            <div className='flex items-center gap-3'>
              <input
                type='checkbox'
                id='premium'
                checked={premium}
                onChange={(e) => setPremium(e.target.checked)}
                className='w-5 h-5 rounded border-gray-300'
              />
              <label htmlFor='premium' className='text-sm font-medium text-gray-700'>
                Premium Article (Pay to Read)
              </label>
            </div>

            <div className='space-y-3'>
              <p className='text-sm font-bold text-gray-700'>Ad Settings</p>
              <div className='flex items-center gap-3'>
                <input type='checkbox' id='adsense' checked={showAdsense} onChange={(e) => setShowAdsense(e.target.checked)} className='w-5 h-5' />
                <label htmlFor='adsense' className='text-sm text-gray-600'>Google AdSense</label>
              </div>
              <div className='flex items-center gap-3'>
                <input type='checkbox' id='adsterra' checked={showAdsterra} onChange={(e) => setShowAdsterra(e.target.checked)} className='w-5 h-5' />
                <label htmlFor='adsterra' className='text-sm text-gray-600'>Adsterra Ads</label>
              </div>
              <div className='flex gap-2'>
                <input
                  type='text'
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder='Sponsored By'
                  className='flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm'
                />
                <input
                  type='text'
                  value={sponsorUrl}
                  onChange={(e) => setSponsorUrl(e.target.value)}
                  placeholder='Partner URL'
                  className='flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm'
                />
              </div>
            </div>

            <div className='space-y-3'>
              <div className='flex items-center gap-3'>
                <input
                  type='checkbox'
                  id='payment'
                  checked={requirePayment}
                  onChange={(e) => setRequirePayment(e.target.checked)}
                  className='w-5 h-5 rounded border-gray-300'
                />
                <label htmlFor='payment' className='text-sm font-medium text-gray-700'>
                  Require Payment for this Article
                </label>
              </div>
              {requirePayment && (
                <input
                  type='number'
                  value={articlePrice}
                  onChange={(e) => setArticlePrice(Number(e.target.value))}
                  placeholder='Price'
                  className='w-32 px-3 py-2 rounded-lg border border-gray-300 text-sm'
                />
              )}
            </div>

            <div className='space-y-3'>
              <p className='text-sm font-bold text-gray-700'>Authors</p>
              <select className='w-full px-3 py-2 rounded-lg border border-gray-300 text-sm'>
                <option>Choose existing author...</option>
              </select>
              <p className='text-xs text-gray-400'>No authors added.</p>
            </div>
          </div>

          <div className='flex justify-between items-center'>
            <button 
              onClick={() => setStep(1)}
              className='px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors'
            >
              ← Edit text
            </button>
            <button 
              onClick={handlePublish}
              type='button'
              className='px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors cursor-pointer'
            >
              Last Publish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
