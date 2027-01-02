"use client";


import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import Link from "next/link";
import { Target, Eye, Heart, Zap, Users, Award, Globe, GraduationCap, PenLine, Crown } from "lucide-react";

const BRANDS = [
  { icon: Globe, name: "Umunsi.com", url: "https://www.umunsi.com", desc: "Rwanda's leading entertainment & news platform — breaking stories, sports, tech and lifestyle in Kinyarwanda." },
  { icon: GraduationCap, name: "UCLASS — Student.umunsi.com", url: "https://student.umunsi.com", desc: "Our digital school platform: report cards, marks and class updates for students, teachers and parents." },
  { icon: PenLine, name: "UMUNSI MEDIA — Writer.umunsi.com", url: "https://writer.umunsi.com", desc: "The writers' desk of the Umunsi network — where our journalists and contributors publish." },
];

export default function AboutPage() {
  return (
    <>
      <Header />
      <div className="px-4 sm:px-6 lg:px-8 py-10 lg:py-16 max-w-4xl">
        <h1 className="text-4xl lg:text-5xl font-black text-ink-900 mb-4">
          About Us
        </h1>
        <p className="text-xl text-ink-500 mb-12">
          Entertainment, Health and Social Life through Education — home of the Umunsimedia students' app.
        </p>

        <div className="prose prose-lg max-w-none mb-12">
          <p className="text-ink-700 leading-relaxed text-lg">
            Umunsi.com is Rwanda's homegrown digital media network, delivering breaking news,
            sports, technology, entertainment and lifestyle stories to readers in Rwanda and
            across the diaspora — every hour of every day.
          </p>
        </div>

        {/* Our Brands */}
        <h2 className="text-2xl lg:text-3xl font-black text-ink-900 mb-6">Our Brands</h2>
        <div className="grid grid-cols-1 gap-5 mb-12">
          {BRANDS.map((b) => (
            <a
              key={b.name}
              href={b.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-start gap-5 bg-white rounded-2xl border border-ink-100 p-6 hover:border-brand-300 hover:shadow-md transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                <b.icon className="w-6 h-6 text-brand-600" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-ink-900 group-hover:text-brand-600 transition-colors">{b.name}</h3>
                <p className="text-ink-500 text-sm mt-1 leading-relaxed">{b.desc}</p>
              </div>
            </a>
          ))}
        </div>

        {/* Leadership */}
        <div className="bg-ink-900 rounded-3xl p-8 lg:p-10 mb-12 flex items-center gap-6">
          <div className="w-16 h-16 rounded-2xl bg-brand-600 flex items-center justify-center shrink-0">
            <Crown className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-brand-400 text-xs font-bold uppercase tracking-widest mb-1">Founder & Chief Executive Officer</p>
            <h2 className="text-2xl lg:text-3xl font-black text-white">KWIZERA Jean de Dieu</h2>
            <p className="text-white/60 text-sm mt-1">Visionary behind the Umunsi media network — building Rwanda's digital future.</p>
          </div>
        </div>

        {/* Values */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 my-12">
          {[
            { icon: Target, title: "Our Mission", desc: "Truthful, high-quality stories that matter to Rwandans." },
            { icon: Eye, title: "Our Vision", desc: "To be Rwanda's number one digital media family." },
            { icon: Heart, title: "Community", desc: "Built by Rwandans, for Rwandans — one family." },
            { icon: Zap, title: "Speed", desc: "Breaking stories first, every single day." },
            { icon: Users, title: "Our People", desc: "A growing network of writers, teachers and creators." },
            { icon: Award, title: "Excellence", desc: "Professional standards in every story we publish." },
          ].map((value) => (
            <div
              key={value.title}
              className="bg-white rounded-2xl border border-ink-100 p-6"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center mb-4">
                <value.icon className="w-6 h-6 text-brand-600" />
              </div>
              <h3 className="font-bold text-lg text-ink-900 mb-2">{value.title}</h3>
              <p className="text-ink-500 text-sm">{value.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-gradient-to-br from-brand-600 to-brand-800 rounded-3xl p-10 lg:p-14 text-center text-white">
          <h2 className="text-3xl font-black mb-4">Want to work with us?</h2>
          <p className="text-white/80 mb-8 max-w-2xl mx-auto">
            We are always looking for new writers, photographers and talented contributors.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center px-8 py-3 bg-white text-brand-700 font-bold rounded-xl hover:bg-brand-50 transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </div>
      <Footer />
    </>
  );
}
