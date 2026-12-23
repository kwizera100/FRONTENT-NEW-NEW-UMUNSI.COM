"use client";

import { useState, useEffect } from "react";
import { PostEditor } from "./PostEditor";
import { Image as ImageIcon, X, Settings } from "lucide-react";

export function ArticleWizard() {
  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [featured, setFeatured] = useState(false);
  const [premium, setPremium] = useState(false);
  const [showAdsense, setShowAdsense] = useState(true);
  const [showAdsterra, setShowAdsterra] = useState(true);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorUrl, setSponsorUrl] = useState("");
  const [requirePayment, setRequirePayment] = useState(false);
  const [articlePrice, setArticlePrice] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showRightMenu, setShowRightMenu] = useState(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const token = localStorage.getItem("umunsi_admin_token");
        const res = await fetch("/api/categories", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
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

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-100 px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="text-sm font-medium text-gray-500">
            Step {step} of 2 - {step === 1 ? "Write" : "Last Publish"}
          </div>
          {step === 2 && (
            <button
              onClick={() => setShowRightMenu(!showRightMenu)}
              className="p-2 rounded-lg hover:bg-gray-100"
            >
              <Settings className="w-5 h-5 text-gray-600" />
            </button>
          )}
        </div>
      </header>

      {step === 1 && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <PostEditor mode="create" />
          <div className="fixed bottom-6 right-6">
            <button 
              onClick={() => setStep(2)}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-colors"
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-8">Almost done</h1>
          
          <div className="mb-8">
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Cover Image
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-blue-400 transition-colors cursor-pointer">
              <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">Upload from device or paste a URL</p>
            </div>
          </div>

          <div className="mb-8">
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Category
            </label>
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none"
            >
              <option value="">Select category...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div className="flex justify-between items-center">
            <button 
              onClick={() => setStep(1)}
              className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
            >
              ← Edit text
            </button>
            <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors">
              Last Publish
            </button>
          </div>
        </div>
      )}

      {showRightMenu && (
        <>
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setShowRightMenu(false)}
          />
          <div className="fixed top-16 right-4 z-50 w-80 bg-white rounded-2xl shadow-2xl p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Article Settings</h3>
              <button onClick={() => setShowRightMenu(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="featured"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300"
              />
              <label htmlFor="featured" className="text-sm font-medium text-gray-700">
                Featured Article
              </label>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="premium"
                checked={premium}
                onChange={(e) => setPremium(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300"
              />
              <label htmlFor="premium" className="text-sm font-medium text-gray-700">
                Premium Article
              </label>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-bold text-gray-700">Ad Settings</p>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="adsense" checked={showAdsense} onChange={(e) => setShowAdsense(e.target.checked)} className="w-5 h-5" />
                <label htmlFor="adsense" className="text-sm text-gray-600">Google AdSense</label>
              </div>
              <div className="flex items-center gap-3">
                <input type="checkbox" id="adsterra" checked={showAdsterra} onChange={(e) => setShowAdsterra(e.target.checked)} className="w-5 h-5" />
                <label htmlFor="adsterra" className="text-sm text-gray-600">Adsterra Ads</label>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="Sponsor name"
                  className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
                <input
                  type="text"
                  value={sponsorUrl}
                  onChange={(e) => setSponsorUrl(e.target.value)}
                  placeholder="Sponsor URL"
                  className="flex-1 px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="payment"
                  checked={requirePayment}
                  onChange={(e) => setRequirePayment(e.target.checked)}
                  className="w-5 h-5 rounded border-gray-300"
                />
                <label htmlFor="payment" className="text-sm font-medium text-gray-700">
                  Require Payment
                </label>
              </div>
              {requirePayment && (
                <input
                  type="number"
                  value={articlePrice}
                  onChange={(e) => setArticlePrice(Number(e.target.value))}
                  placeholder="Price"
                  className="w-32 px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
              )}
            </div>

            <div className="space-y-3">
              <p className="text-sm font-bold text-gray-700">Tags</p>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    e.preventDefault();
                    setTags([...tags, tagInput.trim()]);
                    setTagInput("");
                  }
                }}
                placeholder="Add tag and press Enter"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {tags.map((tag, i) => (
                  <span key={i} className="px-3 py-1 bg-blue-50 text-blue-600 text-xs font-bold rounded-full flex items-center gap-1">
                    {tag}
                    <button onClick={() => setTags(tags.filter((_, j) => j !== i))} className="text-blue-400 hover:text-blue-700">×</button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
