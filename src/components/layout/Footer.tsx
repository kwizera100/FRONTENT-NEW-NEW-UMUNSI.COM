"use client";

import Link from "next/link";
import { Shield, FileText, Phone, Rss, Map } from "lucide-react";
import { AdSenseInline } from "@/components/ads/AdSenseInline";

export function Footer() {
  return (
    <footer className="bg-[#1a1a1a] text-white mt-16">
      {/* Site-wide ad — every public page fires at least one ad request so
          AdSense page views track real visitors (skipped for subscribers) */}
      <div className="px-4 sm:px-6 lg:px-8 pt-8">
        <div className="max-w-4xl mx-auto">
          <AdSenseInline slot="5694241340" />
        </div>
      </div>
      {/* Main footer */}
      {/* Main footer */}
      <div className="px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center mb-6">
              <img
                src="/images/umunsi-text-logo.jpg"
                alt="Umunsi.com"
                width={180}
                height={45}
                className="h-10 w-auto brightness-0 invert"
                loading="eager"
              />
            </Link>
            <p className="text-white/60 text-sm leading-relaxed">
              Entertainment, Health and Social Life through Education. Home of Umunsimedia.com students App
            </p>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-[#e5b60d] font-bold mb-5 flex items-center gap-2">
              <FileText className="w-4 h-4" /> Legal
            </h4>
            <ul className="space-y-3 text-sm text-white/70">
              <li>
                <Link href="/about" className="hover:text-[#e5b60d] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#e5b60d] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#e5b60d] transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <a href="/rss.xml" className="hover:text-[#e5b60d] transition-colors inline-flex items-center gap-2">
                  <Rss className="w-4 h-4 text-[#e5b60d]" /> RSS Feed
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-[#e5b60d] transition-colors inline-flex items-center gap-2">
                  <Map className="w-4 h-4 text-[#e5b60d]" /> Sitemap
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#e5b60d]" />
                Accredited by DPO (Data Protection)
              </li>
            </ul>
          </div>

          {/* Our Brands */}
          <div>
            <h4 className="text-[#e5b60d] font-bold mb-5">Our Brands</h4>
            <ul className="space-y-3 text-sm text-white/70">
              <li>
                <Link href="https://umunsi.com" className="hover:text-[#e5b60d] transition-colors">
                  Umunsi.com
                </Link>
              </li>
              <li>
                <Link href="https://umunsimedia.com" className="hover:text-[#e5b60d] transition-colors">
                  Umunsimedia
                </Link>
              </li>
              <li>
                <Link href="https://student.umunsi.com" className="hover:text-[#e5b60d] transition-colors">
                  student.umunsi.com
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-[#e5b60d] font-bold mb-5 flex items-center gap-2">
              <Phone className="w-4 h-4" /> Contact
            </h4>
            <p className="text-white/70 text-sm">
              Call us: <span className="text-white font-semibold">0791859465</span>
            </p>
          </div>
        </div>
      </div>

      {/* Our Partners */}
      <div className="border-t border-white/10">
        <div className="px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-center gap-4 mb-9">
            <span className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent to-[#e5b60d]/60" />
            <h4 className="text-[#e5b60d] font-bold tracking-[0.3em] text-xs sm:text-sm text-center">OUR PARTNERS</h4>
            <span className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent to-[#e5b60d]/60" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14">
            <img
              src="/images/partners/uwa-social.png"
              alt="Uwa Social App"
              className="h-14 sm:h-16 w-auto object-contain opacity-75 grayscale-[35%] hover:opacity-100 hover:grayscale-0 hover:scale-105 transition-all duration-300"
              loading="lazy"
            />
            <img
              src="/images/partners/el-classico-beach.png"
              alt="El Classico Beach — Chez West"
              className="h-16 sm:h-20 w-auto object-contain opacity-75 grayscale-[35%] hover:opacity-100 hover:grayscale-0 hover:scale-105 transition-all duration-300"
              loading="lazy"
            />
            <img
              src="/images/partners/zero-six-cakes.png"
              alt="Zero Six Cakes Bakery"
              className="h-16 sm:h-20 w-auto object-contain opacity-75 grayscale-[35%] hover:opacity-100 hover:grayscale-0 hover:scale-105 transition-all duration-300"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/50">
          <p>© {new Date().getFullYear()} Umunsi.com. All rights reserved.</p>
          <p className="font-semibold text-[#e5b60d]">Designed by UMUNSI SITE Ltd</p>
        </div>
      </div>
    </footer>
  );
}
