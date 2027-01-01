"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Eye,
  Star,
  Image as ImageIcon,
  Youtube,
  X,
  Plus,
  Type,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  Quote,
  UserPlus,
  Loader2,
  Link2,
  FolderOpen,
  CheckCircle2,
  Crown,
  Sparkles,
} from "lucide-react";
import { ImageUploader } from "./ImageUploader";
import { isVideoUrl } from "@/lib/upload-client";
import { getYouTubeId, getYouTubeThumb, formatArticleHtml, normalizeArticleMediaUrls, normalizeMediaUrl, isValidUrl, getLinkDomain, getLinkFavicon } from "@/lib/utils";
import type { ApiCategory } from "@/lib/api";

function buildVideoFigure(src: string, figcaption: string): string {
  return `<figure>\n  <div class="video-wrapper" contenteditable="false" style="border-radius:0.75rem;overflow:hidden;margin:1rem 0;background:#000;">\n    <video src="${src}" controls playsinline preload="metadata" style="width:100%;height:auto;display:block;"></video>\n  </div>\n${figcaption}</figure>`;
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function getAdminUserRole(): string {
  if (typeof window === "undefined") return "ADMIN";
  try {
    const userStr = localStorage.getItem("umunsi_admin_user");
    if (!userStr) return "ADMIN";
    const user = JSON.parse(userStr);
    return String(user?.role || "ADMIN").toUpperCase();
  } catch {
    return "ADMIN";
  }
}

function getAdminUserCanPublish(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const userStr = localStorage.getItem("umunsi_admin_user");
    if (!userStr) return false;
    return JSON.parse(userStr)?.canPublish === true;
  } catch {
    return false;
  }
}

interface PostEditorProps {
  mode: "create" | "edit";
  postId?: string;
  initialPost?: {
    id: string;
    slug?: string;
    title?: string;
    excerpt?: string | null;
    content?: string;
    categoryId?: string | number;
    coCategoryIds?: string[];
    featuredImage?: string | null;
    status?: string;
    isFeatured?: boolean;
    tags?: string[];
    authors?: string[];
    authorId?: string;
    authorName?: string;
  };
  onSave?: () => void;
  onBack?: () => void;
  publishLabel?: string;
}

export function PostEditor({ mode, postId, initialPost, onSave, onBack, publishLabel }: PostEditorProps) {
  const router = useRouter();
  const [userRole, setUserRole] = useState<string>("ADMIN");
  const [canPublish, setCanPublish] = useState<boolean>(false);
  const isAuthorOnly = userRole === "AUTHOR";
  // Authors granted "canPublish" by an admin may edit their own posts and
  // release them; everyone else with AUTHOR role stays read-only in edit mode.
  const isRestrictedAuthor = isAuthorOnly && !canPublish;
  const canRelease = !isAuthorOnly || canPublish;
  const [title, setTitle] = useState(initialPost?.title || "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt || "");
  const [content, setContent] = useState(decodeHtmlEntities(initialPost?.content || ""));
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [apiCategories, setApiCategories] = useState<ApiCategory[]>([]);
  const [featured, setFeatured] = useState(initialPost?.isFeatured || false);
  const [coverImage, setCoverImage] = useState(initialPost?.featuredImage || "");
  const [tags, setTags] = useState<string[]>(initialPost?.tags || []);
  const [isPremium, setIsPremium] = useState((initialPost as any)?.isPremium || false);
  const [showAdsense, setShowAdsense] = useState(true);
  const [showAdsterra, setShowAdsterra] = useState(true);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorUrl, setSponsorUrl] = useState("");
  const [articlePrice, setArticlePrice] = useState<number>(0);
  const [requirePayment, setRequirePayment] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [showCoverUploader, setShowCoverUploader] = useState(false);
  const [showMediaInContent, setShowMediaInContent] = useState(false);
  const [mediaCaptionInput, setMediaCaptionInput] = useState("");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaStep, setMediaStep] = useState<"choose" | "upload" | "url" | "caption" | "youtube" | "library" | "link">("choose");
  const [authors, setAuthors] = useState<string[]>(initialPost?.authors || (initialPost as any)?.coAuthors || []);
  const [authorInput, setAuthorInput] = useState("");
  const [systemUsers, setSystemUsers] = useState<{ id: string; name: string; email: string; role?: string }[]>([]);
  const [selectedAuthorId, setSelectedAuthorId] = useState<string>(initialPost?.authorId || "");
  const [showAuthorDropdown, setShowAuthorDropdown] = useState(false);
  const [mediaLibrary, setMediaLibrary] = useState<{ url: string; caption?: string; type?: string }[]>([]);
  const [mediaLibraryLoading, setMediaLibraryLoading] = useState(false);
  const [isYouTube, setIsYouTube] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [linkPreview, setLinkPreview] = useState<{ title: string | null; description: string | null; image: string | null; siteName: string | null; domain: string; card: string | null } | null>(null);
  const [linkPreviewLoading, setLinkPreviewLoading] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const didInitContent = useRef(false);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (editorRef.current?.contains(range.commonAncestorContainer)) {
        savedRange.current = range.cloneRange();
      }
    }
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    if (savedRange.current) {
      try {
        sel.addRange(savedRange.current);
      } catch {
        // ignore
      }
    }
    if (sel.rangeCount === 0) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel.addRange(range);
    }
  };

  useEffect(() => {
    setUserRole(getAdminUserRole());
    setCanPublish(getAdminUserCanPublish());
  }, []);

  useEffect(() => {
    if (editorRef.current && !didInitContent.current) {
      editorRef.current.innerHTML = normalizeArticleMediaUrls(content || "");
      didInitContent.current = true;
    }
  }, [content]);

  // Paste handler: keep paragraphing AND formatting (bold, italic, underline,
  // links, headings, lists, images) when pasting from Word / Docs / web pages.
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const escapeHtml = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

    // --- Sanitize rich HTML (Word, Google Docs, web) keeping semantic tags ---
    const BLOCK: Record<string, string> = {
      P: "p", DIV: "p", SECTION: "p", ARTICLE: "p", PRE: "blockquote",
      H1: "h2", H2: "h2", H3: "h3", H4: "h3", H5: "h3", H6: "h3",
      BLOCKQUOTE: "blockquote", UL: "ul", OL: "ol", LI: "li",
    };
    const DROP = new Set(["STYLE", "SCRIPT", "META", "LINK", "TITLE", "XML", "HEAD", "NOSCRIPT", "TEMPLATE", "IFRAME"]);

    const sanitizeChildren = (el: Element): string => {
      let out = "";
      el.childNodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          out += escapeHtml(node.textContent || "");
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          out += sanitizeEl(node as HTMLElement);
        }
      });
      return out;
    };

    const sanitizeEl = (el: HTMLElement): string => {
      const tag = el.tagName;
      if (DROP.has(tag) || tag.endsWith(":P")) return ""; // o:p Word tags
      if (tag === "BR") return "<br>";
      if (tag === "A") {
        const href = el.getAttribute("href") || "";
        const inner = sanitizeChildren(el).trim();
        return inner ? `<a href="${escapeAttr(href)}">${inner}</a>` : "";
      }
      if (tag === "IMG") {
        const src = el.getAttribute("src") || "";
        if (!src || src.startsWith("data:") || src.startsWith("file:")) return "";
        return `<img src="${escapeAttr(src)}" alt="">`;
      }
      if (tag === "B" || tag === "STRONG") return `<strong>${sanitizeChildren(el)}</strong>`;
      if (tag === "I" || tag === "EM") return `<em>${sanitizeChildren(el)}</em>`;
      if (tag === "U" || tag === "INS") return `<u>${sanitizeChildren(el)}</u>`;
      if (tag === "S" || tag === "STRIKE" || tag === "DEL") return `<s>${sanitizeChildren(el)}</s>`;
      if (tag === "FIGURE") {
        const inner = sanitizeChildren(el);
        return inner.trim() ? `<figure>${inner}</figure>` : "";
      }
      if (tag === "FIGCAPTION") {
        const inner = sanitizeChildren(el);
        return inner.trim() ? `<figcaption>${inner}</figcaption>` : "";
      }
      if (BLOCK[tag]) {
        const inner = sanitizeChildren(el).trim();
        return inner ? `<${BLOCK[tag]}>${inner}</${BLOCK[tag]}>` : "";
      }
      // Inline wrappers (span, font, mark, etc.) — preserve bold/italic/underline styling
      let inner = sanitizeChildren(el);
      if (!inner) return "";
      const fw = el.style?.fontWeight || "";
      const fs = el.style?.fontStyle || "";
      const td = el.style?.textDecoration || "";
      if (/(bold|[6-9]00)/.test(fw)) inner = `<strong>${inner}</strong>`;
      if (/(italic|oblique)/.test(fs)) inner = `<em>${inner}</em>`;
      if (/underline/.test(td)) inner = `<u>${inner}</u>`;
      return inner;
    };

    const html = e.clipboardData.getData("text/html");
    const text = e.clipboardData.getData("text/plain");
    let out = "";

    if (html) {
      const doc = new DOMParser().parseFromString(html, "text/html");
      out = sanitizeChildren(doc.body);
      // If nothing block-level survived, wrap the inline result as a paragraph
      if (out.trim() && !/^\s*<(p|h[1-6]|ul|ol|blockquote|figure|table)[\s>]/i.test(out)) {
        out = `<p>${out}</p>`;
      }
    }

    if (!out.trim() && text) {
      // Plain text: blank lines → paragraphs; single newlines → paragraphs too
      // (Word/Docs separate paragraphs with a single line break).
      out = text
        .split(/\r?\n\s*\r?\n/)
        .flatMap((block) =>
          block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
        )
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join("");
    }

    if (!out.trim()) return;
    document.execCommand("insertHTML", false, out);
    setContent(editorRef.current?.innerHTML || "");
  };

  // SEO generator: fill title (when empty) + excerpt from the article content.
  const generateSeo = () => {
    const html = editorRef.current?.innerHTML || content || "";
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    const text = (tmp.innerText || "")
      .replace(/ /g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!text) return;

    // Title: keep existing; if empty, take first heading or first ~65 chars
    if (!title.trim()) {
      const heading = tmp.querySelector("h1,h2,h3");
      const headingText = (heading?.textContent || "").trim();
      const firstLine = headingText || text.slice(0, 65);
      setTitle(firstLine.length > 65 ? firstLine.slice(0, 65).replace(/\s+\S*$/, "") + "…" : firstLine);
    }

    // Excerpt: first ~160 chars, cut at sentence end then word boundary
    let ex = text.slice(0, 160);
    const lastStop = Math.max(ex.lastIndexOf(". "), ex.lastIndexOf("! "), ex.lastIndexOf("? "));
    if (lastStop > 80) ex = ex.slice(0, lastStop + 1);
    else if (ex.length === 160) ex = ex.replace(/\s+\S*$/, "") + "…";
    setExcerpt(ex);
  };

  useEffect(() => {
    if (initialPost?.content !== undefined) {
      setContent(decodeHtmlEntities(initialPost.content || ""));
      didInitContent.current = false;
    }
    if (initialPost) {
      setIsPremium((initialPost as any).isPremium || false);
      // Load adConfig from dedicated field
      const rawAdConfig = (initialPost as any).adConfig;
      if (rawAdConfig) {
        try {
          const parsed = typeof rawAdConfig === "string" ? JSON.parse(rawAdConfig) : rawAdConfig;
          if (parsed && typeof parsed === "object") {
            setShowAdsense(parsed.showAdsense !== false);
            setShowAdsterra(parsed.showAdsterra !== false);
            setSponsorName(parsed.sponsorName || "");
            setSponsorUrl(parsed.sponsorUrl || "");
          }
        } catch {
          // ignore
        }
      }
      // Load articlePayment from dedicated field
      const rawPayment = (initialPost as any).articlePayment;
      if (rawPayment) {
        try {
          const parsed = typeof rawPayment === "string" ? JSON.parse(rawPayment) : rawPayment;
          if (parsed && typeof parsed === "object") {
            setRequirePayment(Boolean(parsed.requirePayment));
            setArticlePrice(Number(parsed.price) || 0);
          }
        } catch {
          // ignore
        }
      }
    }
  }, [initialPost]);

  // ---- Autosave: never lose an article in progress ----
  const draftKey = `umunsi_postdraft_${mode === "edit" && postId ? postId : "new"}`;
  const draftAppliedRef = useRef(false);
  const suppressAutosaveRef = useRef(false);
  const latestDraftRef = useRef<string>("");
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [lastDraftSave, setLastDraftSave] = useState<number | null>(null);

  const applyDraft = () => {
    if (draftAppliedRef.current) return;
    draftAppliedRef.current = true;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || (!d.title && !d.content)) return;
      setTitle(d.title ?? "");
      setExcerpt(d.excerpt ?? "");
      if (d.content) {
        setContent(d.content);
        if (editorRef.current) editorRef.current.innerHTML = d.content;
      }
      if (Array.isArray(d.categoryIds)) setCategoryIds(d.categoryIds);
      if (typeof d.featured === "boolean") setFeatured(d.featured);
      if (d.coverImage) setCoverImage(d.coverImage);
      if (Array.isArray(d.tags)) setTags(d.tags);
      if (typeof d.isPremium === "boolean") setIsPremium(d.isPremium);
      if (typeof d.showAdsense === "boolean") setShowAdsense(d.showAdsense);
      if (typeof d.showAdsterra === "boolean") setShowAdsterra(d.showAdsterra);
      if (d.sponsorName) setSponsorName(d.sponsorName);
      if (d.sponsorUrl) setSponsorUrl(d.sponsorUrl);
      if (typeof d.articlePrice === "number") setArticlePrice(d.articlePrice);
      if (typeof d.requirePayment === "boolean") setRequirePayment(d.requirePayment);
      if (Array.isArray(d.authors)) setAuthors(d.authors);
      if (d.selectedAuthorId) setSelectedAuthorId(d.selectedAuthorId);
      setDraftNotice(`Draft restored from ${new Date(d.savedAt || 0).toLocaleString()}.`);
    } catch {}
  };

  const discardDraft = () => {
    try { localStorage.removeItem(draftKey); } catch {}
    setDraftNotice(null);
  };

  // Create mode has no initialPost ? restore on mount. Edit mode restores
  // right after the server values land in the effect above.
  useEffect(() => { applyDraft(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (initialPost) applyDraft(); }, [initialPost]); // eslint-disable-line react-hooks/exhaustive-deps

  // Persist the draft on every change (debounced) and flush on unmount so
  // navigating away never loses work.
  useEffect(() => {
    const snapshot = {
      title, excerpt, content, categoryIds, featured, coverImage, tags,
      isPremium, showAdsense, showAdsterra, sponsorName, sponsorUrl,
      articlePrice, requirePayment, authors, selectedAuthorId,
      savedAt: Date.now(),
    };
    latestDraftRef.current = JSON.stringify(snapshot);
    if (!draftAppliedRef.current || suppressAutosaveRef.current) return;
    const t = setTimeout(() => {
      try {
        if (snapshot.title || snapshot.content) {
          localStorage.setItem(draftKey, JSON.stringify(snapshot));
          setLastDraftSave(Date.now());
        }
      } catch {}
    }, 800);
    return () => {
      clearTimeout(t);
      try {
        if (!suppressAutosaveRef.current && (snapshot.title || snapshot.content)) {
          localStorage.setItem(draftKey, JSON.stringify(snapshot));
        }
      } catch {}
    };
  }, [title, excerpt, content, categoryIds, featured, coverImage, tags, isPremium, showAdsense, showAdsterra, sponsorName, sponsorUrl, articlePrice, requirePayment, authors, selectedAuthorId, draftKey]);

  // Flush on tab close / hard navigation.
  useEffect(() => {
    const flush = () => {
      try {
        if (!suppressAutosaveRef.current && latestDraftRef.current) {
          localStorage.setItem(draftKey, latestDraftRef.current);
        }
      } catch {}
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
    };
  }, [draftKey]);


  useEffect(() => {
    const token = localStorage.getItem("umunsi_admin_token");
    const loadCategories = async () => {
      try {
        const res = await fetch("/api/categories", {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json();
        const cats = Array.isArray(data) ? data : data?.categories;
        if (Array.isArray(cats) && cats.length > 0) {
          setApiCategories(cats);
          if (mode === "create") {
            setCategoryIds([cats[0].slug]);
          }
          return;
        }
      } catch {}

      // Fallback: fetch directly from backend API
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "https://api.umunsi.com/api";
        const directRes = await fetch(`${apiBase}/categories?page=1&limit=100`, {
          headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const directData = await directRes.json();
        const directCats = directData.categories || directData;
        if (Array.isArray(directCats) && directCats.length > 0) {
          setApiCategories(directCats);
          if (mode === "create") {
            setCategoryIds([directCats[0].slug]);
          }
          return;
        }
      } catch {}

      setSaveError("Failed to load categories. Please refresh the page.");
    };
    loadCategories();
  }, [mode]);

  // Fetch system users for author selection
  useEffect(() => {
    const token = localStorage.getItem("umunsi_admin_token");
    fetch("/api/users", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((raw) => {
        const data = Array.isArray(raw) ? raw : raw?.data || raw?.users;
        if (Array.isArray(data)) {
          setSystemUsers(data.map((u: any) => ({
            id: u.id,
            name: u.name || `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.username || u.email,
            email: u.email,
            role: u.role,
          })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode === "edit" && initialPost && apiCategories.length > 0) {
      const selectedIds: string[] = [];
      const main = apiCategories.find((c) => c.id === String(initialPost.categoryId));
      if (main) selectedIds.push(main.slug);
      (initialPost.coCategoryIds || []).forEach((id) => {
        const c = apiCategories.find((cat) => cat.id === id);
        if (c && !selectedIds.includes(c.slug)) selectedIds.push(c.slug);
      });
      if (initialPost.categoryId && selectedIds.length === 0) {
        const bySlug = apiCategories.find((c) => c.slug === String(initialPost.categoryId));
        if (bySlug) selectedIds.push(bySlug.slug);
      }
      setCategoryIds(selectedIds);
    }
  }, [mode, initialPost, apiCategories]);

  const categories = apiCategories.length > 0
    ? apiCategories.map((c) => ({ id: c.id, slug: c.slug, name: c.name }))
    : [{ id: "0", slug: "", name: "Loading..." }];

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const TAG_STOPWORDS = new Set((
    "the and for are was were with from this that these those have has had not but all can will would could should your you their they them his her its our out one two new get got make made said say says like been also about into over after before between under when where which who what how more most other some such only own same very just than then there here now"
    + " na mu ku kwa muri kuri kuva kuba niba ariko kandi cyangwa ubwo kuko none uko aho iyo icyo iki icya ubu ibi birya kiri aba bose rero nyamara ngo nkuko kubera ivyo ibyo uwo buri bwose byose kimwe uwo nyine gutyo byamera abo izo iyi uyu iryo irya"
  ).split(" "));

  const generateAutoTags = (): string[] => {
    const html = editorRef.current?.innerHTML || content || "";
    const bodyText = html.replace(/<[^>]+>/g, " ").replace(/&[a-zA-Z#0-9]+;/g, " ");
    const freq = new Map<string, number>();
    const bodyWords = bodyText.toLowerCase().match(/[a-zA-ZÀ-ÿ]{5,}/g) || [];
    for (const w of bodyWords) {
      if (!TAG_STOPWORDS.has(w)) freq.set(w, (freq.get(w) || 0) + 1);
    }

    const picked: string[] = [];
    const push = (raw: string) => {
      const t = raw.trim().replace(/\s+/g, " ");
      if (t.length < 3) return;
      if (picked.length >= 6) return;
      if (picked.some((x) => x.toLowerCase() === t.toLowerCase())) return;
      picked.push(t.charAt(0).toUpperCase() + t.slice(1));
    };

    apiCategories
      .filter((c) => categoryIds.includes(c.slug) || categoryIds.includes(c.id))
      .forEach((c) => push(c.name));

    for (const w of (title || "").match(/[a-zA-ZÀ-ÿ]{5,}/g) || []) {
      if (!TAG_STOPWORDS.has(w.toLowerCase())) push(w);
    }
    for (const w of (excerpt || "").match(/[a-zA-ZÀ-ÿ]{5,}/g) || []) {
      if (!TAG_STOPWORDS.has(w.toLowerCase())) push(w);
    }
    Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([w]) => push(w));

    return picked;
  };

  const autoTagsToSix = (base: string[]): string[] => {
    const out = [...base];
    for (const t of generateAutoTags()) {
      if (out.length >= 6) break;
      if (!out.some((x) => x.toLowerCase() === t.toLowerCase())) out.push(t);
    }
    return out;
  };

  const addAuthor = (name?: string) => {
    const value = (name || authorInput).trim();
    if (value && !authors.includes(value)) {
      setAuthors([...authors, value]);
      setAuthorInput("");
      setShowAuthorDropdown(false);
    }
  };

  const addAuthorById = (userId: string) => {
    const user = systemUsers.find((u) => u.id === userId);
    if (user) {
      setSelectedAuthorId(userId);
      if (!authors.includes(user.name)) {
        setAuthors([...authors, user.name]);
      }
      setShowAuthorDropdown(false);
    }
  };

  const removeAuthor = (name: string) => {
    setAuthors(authors.filter((a) => a !== name));
  };

  const insertMediaIntoContent = (url: string, caption: string, youtube: boolean) => {
    let html = "";
    if (youtube) {
      const videoId = getYouTubeId(url);
      if (videoId) {
        html = caption.trim()
          ? `<figure>\n  <div class="video-wrapper" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:0.75rem;margin:1rem 0;">\n    <iframe src="https://www.youtube.com/embed/${videoId}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen loading="lazy"></iframe>\n  </div>\n  <figcaption>${caption}</figcaption>\n</figure>`
          : `<div class="video-wrapper" style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:0.75rem;margin:1rem 0;">\n  <iframe src="https://www.youtube.com/embed/${videoId}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;" allowfullscreen loading="lazy"></iframe>\n</div>`;
      }
    } else {
      const safeUrl = normalizeMediaUrl(url);
      const safeCaption = (caption || "").replace(/"/g, "&quot;");
      const figcaption = caption.trim() ? `  <figcaption>${caption}</figcaption>\n` : "";
      html = isVideoUrl(safeUrl)
        ? buildVideoFigure(safeUrl, figcaption)
        : `<figure>\n  <div class="umunsi-resizable-img" contenteditable="false" style="resize: both; overflow: hidden; max-width: 100%; width: 100%; display: inline-block; border-radius: 0.75rem; min-width: 120px; min-height: 80px;">\n    <img src="${safeUrl}" alt="${safeCaption}" style="width: 100%; height: auto; display: block; border-radius: 0.75rem;" />\n  </div>\n${figcaption}</figure>`;
    }
    if (!html) return;
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    setContent(editorRef.current?.innerHTML || "");
    setShowMediaInContent(false);
    setMediaCaptionInput("");
    setMediaUrlInput("");
    setMediaStep("choose");
    setIsYouTube(false);
  };

  const insertTipCard = () => {
    // figure/span survive formatArticleHtml (divs would be converted to <p>,
    // inline styles are stripped) — styling lives in CSS classes instead.
    const html = `<figure class="umunsi-tip-card" data-umunsi-tip="true" contenteditable="false"><span class="umunsi-tip-left"><span class="umunsi-tip-badge">RWF</span><span class="umunsi-tip-text"><strong class="umunsi-tip-title">Dutere Inkunga</strong><span class="umunsi-tip-sub">Support the writer of this article</span></span></span><button type="button" class="umunsi-tip-btn">Support Writer</button></figure><p></p>`;
    restoreSelection();
    document.execCommand("insertHTML", false, html);
    setContent(editorRef.current?.innerHTML || "");
  };

  const insertLinkIntoContent = (url: string, caption: string, preview: typeof linkPreview) => {
    if (!isValidUrl(url)) return;
    const domain = getLinkDomain(url);
    const favicon = getLinkFavicon(url);
    const safeUrl = url.replace(/"/g, "&quot;");
    const label = caption.trim() || preview?.title || domain;
    const safeLabel = label.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const desc = preview?.description || "";
    const safeDesc = desc.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const img = preview?.image || favicon;

    // Rich card with image if available
    const hasImage = preview?.image || preview?.card === "image";
    const html = hasImage
      ? `<figure class="umunsi-link-card" style="margin:1rem 0;border:1px solid #e5e7eb;border-radius:0.75rem;overflow:hidden;max-width:100%;">
  <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;color:inherit;">
    <div style="position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;background:#f3f4f6;">
      <img src="${img}" alt="${safeLabel}" style="width:100%;height:100%;object-fit:cover;display:block;" loading="lazy" />
    </div>
    <div style="padding:0.75rem 1rem;">
      <div style="font-weight:700;font-size:1rem;line-height:1.3;margin-bottom:0.25rem;">${safeLabel}</div>
      ${safeDesc ? `<div style="font-size:0.85rem;color:#6b7280;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${safeDesc}</div>` : ""}
      <div style="display:flex;align-items:center;gap:0.4rem;margin-top:0.5rem;font-size:0.75rem;color:#9ca3af;">
        <img src="${favicon}" alt="" width="16" height="16" style="width:16px;height:16px;border-radius:0.2rem;" loading="lazy" />
        <span>${domain}</span>
      </div>
    </div>
  </a>
</figure>`
      : `<figure class="umunsi-link-card" style="margin:1rem 0;border:1px solid #e5e7eb;border-radius:0.75rem;overflow:hidden;">
  <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:0.75rem;padding:0.75rem 1rem;text-decoration:none;color:inherit;">
    <img src="${favicon}" alt="" width="32" height="32" style="width:32px;height:32px;border-radius:0.25rem;flex-shrink:0;" loading="lazy" />
    <div style="flex:1;min-width:0;">
      <div style="font-weight:600;font-size:0.95rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeLabel}</div>
      <div style="font-size:0.8rem;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${domain}</div>
    </div>
    <span style="color:#9ca3af;font-size:0.75rem;flex-shrink:0;">↗</span>
  </a>
</figure>`;

    restoreSelection();
    document.execCommand("insertHTML", false, html);
    setContent(editorRef.current?.innerHTML || "");
    setShowMediaInContent(false);
    setMediaCaptionInput("");
    setMediaUrlInput("");
    setMediaStep("choose");
    setIsYouTube(false);
    setLinkPreview(null);
  };

  const fetchMediaLibrary = async () => {
    setMediaLibraryLoading(true);
    try {
      const token = localStorage.getItem("umunsi_admin_token");
      const res = await fetch("/api/media", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setMediaLibrary(data.map((m: any) => ({ url: m.url || m.path || "", caption: m.caption || m.altText || "", type: m.type || "image" })));
      }
    } catch {
      // ignore
    } finally {
      setMediaLibraryLoading(false);
    }
  };

  const insertTag = (tag: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    restoreSelection();
    let ok = false;
    switch (tag) {
      case "h2": ok = document.execCommand("formatBlock", false, "H2"); break;
      case "h3": ok = document.execCommand("formatBlock", false, "H3"); break;
      case "bold": ok = document.execCommand("bold"); break;
      case "italic": ok = document.execCommand("italic"); break;
      case "quote": ok = document.execCommand("formatBlock", false, "BLOCKQUOTE"); break;
      case "list": ok = document.execCommand("insertUnorderedList"); break;
      case "image": return;
    }
    if (!ok) {
      const sel = window.getSelection();
      const selected = sel?.toString() || "";
      let replacement = "";
      switch (tag) {
        case "h2": replacement = `<h2>${selected || "Heading"}</h2>`; break;
        case "h3": replacement = `<h3>${selected || "Subheading"}</h3>`; break;
        case "bold": replacement = `<strong>${selected || "bold text"}</strong>`; break;
        case "italic": replacement = `<em>${selected || "italic text"}</em>`; break;
        case "quote": replacement = `<blockquote>${selected || "quote"}</blockquote>`; break;
        case "list": replacement = `<ul>\n  <li>${selected || "Item 1"}</li>\n  <li>Item 2</li>\n</ul>`; break;
        default: return;
      }
      document.execCommand("insertHTML", false, replacement);
    }
    setContent(editorRef.current?.innerHTML || "");
  };

  const handleSave = async (publish: boolean) => {
    if (!title.trim() || !content.trim()) {
      setSaveError("Title and content are required.");
      return;
    }
    if (categoryIds.length === 0) {
      setSaveError("Please select at least one category.");
      return;
    }

    setSaving(true);
    setSaveError("");
    try {
      const token = localStorage.getItem("umunsi_admin_token");
      const selectedCategories = apiCategories.filter((c) => categoryIds.includes(c.slug) || categoryIds.includes(c.id));
      const mainCategory = selectedCategories[0];
      const coCategories = selectedCategories.slice(1).map((c) => c.id);
      const finalTags = autoTagsToSix(tags);
      if (finalTags.length !== tags.length) setTags(finalTags);
      const body = {
        title: title.trim(),
        excerpt: excerpt.trim(),
        content: formatArticleHtml(content.trim()),
        categoryId: mainCategory ? mainCategory.id : categoryIds[0],
        coCategoryIds: coCategories,
        featuredImage: coverImage || undefined,
        status: publish || (mode === "edit" && initialPost?.status === "PUBLISHED") ? "PUBLISHED" : "DRAFT",
        publishedAt: publish ? new Date().toISOString() : undefined,
        isFeatured: featured,
        isPremium,
        tags: finalTags.length > 0 ? finalTags : undefined,
        adConfig: { showAdsense, showAdsterra, sponsorName, sponsorUrl },
        articlePayment: { requirePayment, price: articlePrice },
        coAuthors: authors.length > 0 ? authors : [],
        authorId: selectedAuthorId || undefined,
      };

      let res: Response;
      if (mode === "edit" && postId) {
        res = await fetch(`/api/posts/${postId}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch("/api/posts", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(body),
        });
      }

      const data = await res.json();
      if (res.ok) {
        suppressAutosaveRef.current = true;
        try { localStorage.removeItem(draftKey); } catch {}
      }
      if (!res.ok) {
        setSaveError(data.error || "Failed to save article.");
      } else if (onSave) {
        onSave();
      } else if (mode === "create") {
        const newId = data.data?.id || data.id;
        router.push(newId ? `/admin/posts/${newId}/edit` : "/admin/posts");
      } else {
        router.push("/admin/posts");
      }
    } catch {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const headerTitle = mode === "edit" ? "Edit Article" : "Write New Article";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-ink-100">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/posts"
            className="p-2 rounded-lg hover:bg-ink-100 text-ink-600 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-2xl font-black text-ink-900">{headerTitle}</h2>
            <p className="text-xs text-ink-400 mt-0.5">
              {mode === "edit" ? "Hindura no kuvugurura inkuru" : "Andika inkuru nshya"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-ink-400">
            {lastDraftSave ? `Auto-saved ${new Date(lastDraftSave).toLocaleTimeString()}` : "Auto-save on"}
          </span>
        </div>
      </div>

      {isRestrictedAuthor && mode === "edit" && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm font-semibold">
          Ntabwo wandika cyangwa wahindura iyi nkuru. Igihe gisigaye iri mu draft, ikeneye kurebwa no kwemejwa n'umukuru.
        </div>
      )}

      {saveError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold">
          {saveError}
        </div>
      )}

      {draftNotice && (
        <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-xl text-sm font-semibold flex items-center justify-between gap-3">
          <span>{draftNotice} Your work auto-saves as you type ? safe to leave and come back.</span>
          <button type="button" onClick={discardDraft} className="text-xs font-black underline whitespace-nowrap">Discard draft</button>
        </div>
      )}

      <div className={`grid grid-cols-1 lg:grid-cols-3 gap-6 ${isRestrictedAuthor && mode === "edit" ? "pointer-events-none opacity-60 select-none" : ""} hide-right-sidebar`}>
        <div className="lg:col-span-2 space-y-5">
          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-2 block flex items-center gap-2">
              <Type className="w-4 h-4" /> Article Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter article title..."
              className="w-full text-2xl font-black text-ink-900 border-0 outline-none placeholder:text-ink-300 bg-transparent"
            />
          </div>

          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-2 block">
              Excerpt (Short Summary)
            </label>
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Write a brief summary of the article..."
              rows={3}
              className="w-full text-ink-800 border-0 outline-none resize-none placeholder:text-ink-300"
            />
          </div>

          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-3 block flex items-center justify-between">
              <span>Article Content</span>
              <span className="text-xs font-bold text-ink-400">HTML supported</span>
            </label>

            <div className="flex items-center gap-1 mb-3 p-2 bg-ink-50 rounded-xl border border-ink-100 shadow-inner">
              <button onClick={() => insertTag("h2")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="Heading 2">
                <Heading2 className="w-4 h-4" />
              </button>
              <button onClick={() => insertTag("h3")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="Heading 3">
                <Heading3 className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-ink-200 mx-1" />
              <button onClick={() => insertTag("bold")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="Bold">
                <Bold className="w-4 h-4" />
              </button>
              <button onClick={() => insertTag("italic")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="Italic">
                <Italic className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-ink-200 mx-1" />
              <button onClick={() => insertTag("quote")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="Quote">
                <Quote className="w-4 h-4" />
              </button>
              <button onClick={() => insertTag("list")} className="p-2 rounded-lg hover:bg-white text-ink-600 transition-colors" title="List">
                <List className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-ink-200 mx-1" />
              <button
                onClick={() => { setIsYouTube(false); setMediaStep("choose"); setShowMediaInContent(true); }}
                className="p-2 rounded-lg hover:bg-white text-brand-600 transition-colors"
                title="Add Image"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <button
                onClick={() => { setShowMediaInContent(true); setMediaStep("youtube"); setIsYouTube(true); }}
                className="p-2 rounded-lg hover:bg-white text-red-600 transition-colors"
                title="Add YouTube Video"
              >
                <Youtube className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-ink-200 mx-1" />
              <button
                onClick={insertTipCard}
                className="px-2 py-1 rounded-lg hover:bg-white text-[#e5b60d] transition-colors font-black text-xs"
                title="Dutere Inkunga — Support Writer"
              >
                RWF
              </button>
            </div>

            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={() => setContent(editorRef.current?.innerHTML || "")}
              onPaste={handlePaste}
              onBlur={saveSelection}
              className="w-full min-h-[300px] p-3 text-ink-800 prose prose-base sm:prose-lg max-w-none focus:border-brand-500 outline-none
                [&_p]:text-base [&_p]:leading-relaxed [&_p]:mb-4
                [&_img]:rounded-xl [&_img]:max-w-full [&_img]:w-full [&_img]:h-auto [&_img]:my-4 [&_img]:block
                [&_figure]:my-6 [&_figure]:mx-auto
                [&_figcaption]:text-sm [&_figcaption]:text-gray-500 [&_figcaption]:italic [&_figcaption]:text-center [&_figcaption]:mt-2 [&_figcaption]:px-4 [&_figcaption]:py-2 [&_figcaption]:bg-gray-50 [&_figcaption]:rounded-lg
                [&_blockquote]:border-l-4 [&_blockquote]:border-[#e5b60d] [&_blockquote]:pl-6 [&_blockquote]:py-2 [&_blockquote]:italic [&_blockquote]:bg-gray-50/50 [&_blockquote]:rounded-r-lg
                [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-gray-900 [&_h2]:mt-6 [&_h2]:mb-4
                [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-gray-900 [&_h3]:mt-4 [&_h3]:mb-3
                [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2
                [&_.video-wrapper]:my-6 [&_.video-wrapper]:rounded-xl [&_.video-wrapper]:overflow-hidden
                [&_iframe]:border-0 [&_iframe]:w-full [&_iframe]:h-full
                [&_.umunsi-tip-card]:my-6 [&_.umunsi-tip-card]:!mx-0 [&_.umunsi-tip-card]:w-full [&_.umunsi-tip-card]:flex [&_.umunsi-tip-card]:items-center [&_.umunsi-tip-card]:justify-between [&_.umunsi-tip-card]:gap-4 [&_.umunsi-tip-card]:flex-wrap [&_.umunsi-tip-card]:p-4 [&_.umunsi-tip-card]:border-2 [&_.umunsi-tip-card]:border-[#e5b60d] [&_.umunsi-tip-card]:rounded-2xl [&_.umunsi-tip-card]:bg-gradient-to-br [&_.umunsi-tip-card]:from-amber-50 [&_.umunsi-tip-card]:to-white
                [&_.umunsi-tip-left]:flex [&_.umunsi-tip-left]:items-center [&_.umunsi-tip-left]:gap-3
                [&_.umunsi-tip-badge]:bg-[#e5b60d] [&_.umunsi-tip-badge]:text-white [&_.umunsi-tip-badge]:font-black [&_.umunsi-tip-badge]:text-xs [&_.umunsi-tip-badge]:rounded-lg [&_.umunsi-tip-badge]:px-2.5 [&_.umunsi-tip-badge]:py-1.5
                [&_.umunsi-tip-text]:flex [&_.umunsi-tip-text]:flex-col
                [&_.umunsi-tip-title]:!text-base [&_.umunsi-tip-title]:!font-black [&_.umunsi-tip-title]:!text-gray-900
                [&_.umunsi-tip-sub]:text-xs [&_.umunsi-tip-sub]:text-gray-500
                [&_.umunsi-tip-btn]:bg-[#e5b60d] [&_.umunsi-tip-btn]:!text-white [&_.umunsi-tip-btn]:font-black [&_.umunsi-tip-btn]:text-sm [&_.umunsi-tip-btn]:rounded-xl [&_.umunsi-tip-btn]:px-5 [&_.umunsi-tip-btn]:py-2.5 [&_.umunsi-tip-btn]:cursor-pointer [&_.umunsi-tip-btn]:border-0"
            />
          </div>

          {/* SEO card — what Google shows for this article */}
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-ink-700">
                SEO — Google Search
              </label>
              <button
                type="button"
                onClick={generateSeo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-colors"
                title="Fill SEO title and description from the article text"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generate SEO
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-ink-500 mb-1 block">SEO Title (shown in Google)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title Google will show..."
                  className="w-full px-3 py-2 rounded-lg border border-ink-200 text-sm font-semibold text-ink-800 focus:border-brand-500 outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-ink-500 mb-1 block">SEO Summary (meta description)</label>
                <textarea
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Short description Google shows under the title..."
                  rows={3}
                  className="w-full px-3 py-2 rounded-lg border border-ink-200 text-sm text-ink-800 focus:border-brand-500 outline-none resize-none"
                />
                <p className="text-[11px] text-ink-400 mt-1">{excerpt.length}/160 characters</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-3 block">
              Categories ? tap to select one or more
            </label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = categoryIds.includes(cat.slug);
                return (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() =>
                      setCategoryIds(
                        active ? categoryIds.filter((x) => x !== cat.slug) : [...categoryIds, cat.slug]
                      )
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                      active
                        ? "bg-brand-500 border-brand-500 text-white"
                        : "bg-ink-50 border-ink-200 text-ink-600 hover:border-brand-500"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-3 block">
              Cover Image — Optional
            </label>

            {coverImage ? (
              <div className="space-y-3">
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-ink-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverImage} alt="" className="w-full h-full object-cover object-top" />
                  <button
                    onClick={() => setCoverImage("")}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="Image URL..."
                    className="flex-1 px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-xs"
                  />
                  <button
                    onClick={() => setShowCoverUploader(true)}
                    className="px-3 py-2 bg-ink-900 hover:bg-ink-800 text-white rounded-lg text-xs font-bold whitespace-nowrap"
                  >
                    Change
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <ImageUploader
                  dashed
                  allowVideo={false}
                  onUploadComplete={(url) => {
                    setCoverImage(url);
                    setShowCoverUploader(false);
                  }}
                />
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="Or paste an image URL..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:border-blue-500 outline-none text-sm"
                />
              </div>
            )}
          </div>

          <div className="p-5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-bold text-ink-700 flex items-center gap-2">
                <Star className="w-4 h-4 text-brand-500" />
                Featured Article
              </span>
              <button
                onClick={() => setFeatured(!featured)}
                className={`relative w-12 h-6 rounded-full transition-colors ${featured ? "bg-brand-600" : "bg-ink-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${featured ? "translate-x-6" : "translate-x-0.5"}`} />
              </button>
            </label>
            <p className="text-xs text-ink-400 mt-2">
              Will appear on the homepage slider
            </p>
          </div>

          {/* Premium Article */}
          <div className="p-5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-sm font-bold text-ink-700 flex items-center gap-2">
                <Crown className="w-4 h-4 text-brand-500" />
                Premium Article (Pay to Read)
              </span>
              <button
                onClick={() => { const v = !isPremium; setIsPremium(v); if (v) setRequirePayment(true); }}
                className={`relative w-12 h-6 rounded-full transition-colors ${isPremium ? "bg-brand-600" : "bg-ink-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${isPremium ? "translate-x-6" : "translate-x-0.5"}`} />
              </button>
            </label>
            <p className="text-xs text-ink-400 mt-2">
              Premium articles are locked — readers pay via MTN MoMo then sign up at writer.umunsi.com to read.
            </p>
          </div>

          {/* Ad Controls */}
          {!isPremium && (
            <div className="p-5">
              <label className="text-sm font-bold text-ink-700 mb-3 block flex items-center gap-2">
                <Star className="w-4 h-4 text-brand-500" /> Ad Settings
              </label>
              <div className="space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-ink-600">Google AdSense</span>
                  <button
                    onClick={() => setShowAdsense(!showAdsense)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${showAdsense ? "bg-brand-600" : "bg-ink-200"}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${showAdsense ? "translate-x-6" : "translate-x-0.5"}`} />
                  </button>
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-ink-600">Adsterra Ads</span>
                  <button
                    onClick={() => setShowAdsterra(!showAdsterra)}
                    className={`relative w-12 h-6 rounded-full transition-colors ${showAdsterra ? "bg-brand-600" : "bg-ink-200"}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${showAdsterra ? "translate-x-6" : "translate-x-0.5"}`} />
                  </button>
                </label>
              </div>
            </div>
          )}

          {/* Sponsor */}
          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-3 block flex items-center gap-2">
              <Star className="w-4 h-4 text-brand-500" /> Sponsored By
            </label>
            <p className="text-xs text-ink-400 mb-3">
              Shows "Article Sponsored by..." at the top of the article. Link redirects to partner URL.
            </p>
            <input
              type="text"
              value={sponsorName}
              onChange={(e) => setSponsorName(e.target.value)}
              placeholder="Partner name (e.g. MTN Rwanda)"
              className="w-full px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm mb-2"
            />
            <input
              type="url"
              value={sponsorUrl}
              onChange={(e) => setSponsorUrl(e.target.value)}
              placeholder="https://partner-url.rw"
              className="w-full px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm"
            />
          </div>

          {/* Article Payment — Pay-per-article */}
          <div className="p-5">
            <label className="flex items-center justify-between cursor-pointer mb-3">
              <span className="text-sm font-bold text-ink-700 flex items-center gap-2">
                <Crown className="w-4 h-4 text-brand-500" />
                Require Payment for this Article
              </span>
              <button
                onClick={() => setRequirePayment(!requirePayment)}
                className={`relative w-12 h-6 rounded-full transition-colors ${requirePayment ? "bg-brand-600" : "bg-ink-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${requirePayment ? "translate-x-6" : "translate-x-0.5"}`} />
              </button>
            </label>
            <p className="text-xs text-ink-400 mb-3">
              When ON, readers must pay this price to read the full article. They get access anytime after paying.
            </p>
            {requirePayment && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-ink-500">Price (RWF):</span>
                <input
                  type="number"
                  min={0}
                  value={articlePrice}
                  onChange={(e) => setArticlePrice(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm"
                  placeholder="e.g. 500"
                />
              </div>
            )}
          </div>

          <div className="p-5">
            <label className="text-sm font-bold text-ink-700 mb-3 block flex items-center gap-2">
              <UserPlus className="w-4 h-4" /> Authors
            </label>
            <p className="text-xs text-ink-400 mb-3">
              Select from existing users or type a name. Selected authors will be shown in the article page.
            </p>

            {/* Select from existing users */}
            {!isAuthorOnly && systemUsers.length > 0 && (
              <div className="mb-3">
                <label className="text-xs font-bold text-ink-500 mb-1.5 block">Select from existing users</label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAuthorDropdown(!showAuthorDropdown)}
                    className="w-full px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm text-left bg-white flex items-center justify-between"
                  >
                    <span className="text-ink-500">
                      {selectedAuthorId
                        ? systemUsers.find((u) => u.id === selectedAuthorId)?.name || "Choose author..."
                        : "Choose existing author..."}
                    </span>
                    <Plus className="w-4 h-4 text-ink-400" />
                  </button>
                  {showAuthorDropdown && (
                    <div className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto bg-white border border-ink-200 rounded-lg shadow-lg">
                      {systemUsers
                        .filter((u) => !authors.includes(u.name))
                        .map((user) => (
                          <button
                            key={user.id}
                            type="button"
                            onClick={() => addAuthorById(user.id)}
                            className="w-full px-3 py-2 text-left text-sm hover:bg-ink-50 flex items-center gap-2 border-b border-ink-50 last:border-0"
                          >
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-semibold text-ink-700 truncate">{user.name}</div>
                              <div className="text-xs text-ink-400 truncate">{user.email} · {user.role || "AUTHOR"}</div>
                            </div>
                          </button>
                        ))}
                      {systemUsers.filter((u) => !authors.includes(u.name)).length === 0 && (
                        <p className="px-3 py-2 text-xs text-ink-400 text-center">All users already added.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Manual entry */}
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={authorInput}
                onChange={(e) => setAuthorInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAuthor())}
                placeholder="Or type author name..."
                className="flex-1 px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm"
              />
              <button onClick={() => addAuthor()} className="px-3 py-2 bg-ink-900 text-white rounded-lg text-sm font-bold">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {authors.map((name) => (
                <div key={name} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-ink-50 border border-ink-100">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                    {name.charAt(0).toUpperCase()}
                  </div>
                  <span className="flex-1 text-sm font-semibold text-ink-700 truncate">{name}</span>
                  <button onClick={() => removeAuthor(name)} className="p-1 rounded-lg hover:bg-red-50 text-ink-400 hover:text-red-600 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {authors.length === 0 && (
                <p className="text-xs text-ink-400 text-center py-2">No authors added.</p>
              )}
            </div>
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-ink-700">
                Tags (Keywords)
              </label>
              <button
                onClick={() => setTags(autoTagsToSix(tags))}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition-colors"
                title="Auto-generate tags from the article"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                placeholder="Add tag..."
                className="flex-1 px-3 py-2 rounded-lg border border-ink-200 focus:border-brand-500 outline-none text-sm"
              />
              <button onClick={addTag} className="px-3 py-2 bg-ink-900 text-white rounded-lg text-sm font-bold">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span key={tag} className="flex items-center gap-1 px-3 py-1 rounded-lg bg-brand-50 text-brand-700 text-xs font-bold">
                  #{tag}
                  <button onClick={() => setTags(tags.filter((t) => t !== tag))} className="hover:text-brand-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="p-5 space-y-4 wizard-publish-bar">
            {saveError && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold">
                {saveError}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors"
                >
                  ← Edit text
                </button>
              )}
              {(!canRelease || mode === "edit") && !(isRestrictedAuthor && mode === "edit") && (
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  disabled={saving}
                  className="px-6 py-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-800 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {mode === "edit" && initialPost?.status === "PUBLISHED" ? "Save Changes" : "Save Draft"}
                </button>
              )}
              {canRelease && (
                <button
                  type="button"
                  onClick={() => handleSave(true)}
                  disabled={saving}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {publishLabel || "Publish Now"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {showMediaInContent && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
          onClick={() => { setShowMediaInContent(false); setIsYouTube(false); setMediaStep("choose"); }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-black text-ink-900 flex items-center gap-2">
                {isYouTube ? <Youtube className="w-5 h-5 text-red-600" /> : <ImageIcon className="w-5 h-5 text-brand-600" />}
                {isYouTube ? "Add YouTube Video" : "Add Image to Article"}
              </h3>
              <button onClick={() => { setShowMediaInContent(false); setIsYouTube(false); setMediaStep("choose"); }} className="p-2 rounded-lg hover:bg-ink-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {mediaStep === "choose" && (
              <div className="space-y-3">
                <button onClick={() => { setIsYouTube(false); setMediaStep("upload"); }} className="w-full p-4 border-2 border-dashed border-brand-300 hover:border-brand-500 hover:bg-brand-50 rounded-xl text-sm font-bold text-brand-600 flex items-center justify-center gap-3 transition-colors">
                  <ImageIcon className="w-6 h-6" /> Upload from Device
                </button>
                <button onClick={() => { setIsYouTube(false); setMediaStep("url"); }} className="w-full p-4 border-2 border-ink-200 hover:border-ink-400 hover:bg-ink-50 rounded-xl text-sm font-bold text-ink-600 flex items-center justify-center gap-3 transition-colors">
                  <Link2 className="w-6 h-6" /> Paste Image URL
                </button>
                <button onClick={() => { setIsYouTube(false); fetchMediaLibrary(); setMediaStep("library"); }} className="w-full p-4 border-2 border-ink-200 hover:border-ink-400 hover:bg-ink-50 rounded-xl text-sm font-bold text-ink-600 flex items-center justify-center gap-3 transition-colors">
                  <FolderOpen className="w-6 h-6" /> Pick from Media Library
                </button>
                <button onClick={() => { setIsYouTube(true); setMediaStep("youtube"); }} className="w-full p-4 border-2 border-red-200 hover:border-red-400 hover:bg-red-50 rounded-xl text-sm font-bold text-red-600 flex items-center justify-center gap-3 transition-colors">
                  <Youtube className="w-6 h-6" /> Add YouTube Video
                </button>
                <button onClick={() => { setIsYouTube(false); setMediaStep("link"); }} className="w-full p-4 border-2 border-blue-200 hover:border-blue-400 hover:bg-blue-50 rounded-xl text-sm font-bold text-blue-600 flex items-center justify-center gap-3 transition-colors">
                  <Link2 className="w-6 h-6" /> Add Link (Social Media)
                </button>
              </div>
            )}

            {mediaStep === "upload" && (
              <div className="space-y-4">
                <ImageUploader
                  multiple
                  onUploadComplete={(url) => { setMediaUrlInput(url); setMediaStep("caption"); }}
                  onUploadMultiple={(urls) => {
                    if (!urls.length) return;
                    const html = urls
                      .map((url) => {
                        const safeUrl = normalizeMediaUrl(url);
                        if (isVideoUrl(safeUrl)) return buildVideoFigure(safeUrl, "");
                        return `<figure>\n  <div class="umunsi-resizable-img" contenteditable="false" style="resize: both; overflow: hidden; max-width: 100%; width: 100%; display: inline-block; border-radius: 0.75rem; min-width: 120px; min-height: 80px;">\n    <img src="${safeUrl}" alt="" style="width: 100%; height: auto; display: block; border-radius: 0.75rem;" />\n  </div>\n</figure>`;
                      })
                      .join("\n\n");
                    restoreSelection();
                    document.execCommand("insertHTML", false, html);
                    setContent(editorRef.current?.innerHTML || "");
                    setShowMediaInContent(false);
                    setMediaStep("choose");
                    setMediaUrlInput("");
                    setMediaCaptionInput("");
                    setIsYouTube(false);
                  }}
                  onClose={() => setMediaStep("choose")}
                />
              </div>
            )}

            {mediaStep === "url" && (
              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-ink-200 focus:border-brand-500 outline-none text-sm"
                  />
                  <button onClick={() => mediaUrlInput.trim() && setMediaStep("caption")} disabled={!mediaUrlInput.trim()} className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-sm disabled:opacity-50 transition-colors">
                    Next
                  </button>
                </div>
                {mediaUrlInput && (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-ink-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrlInput} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                )}
                <button onClick={() => setMediaStep("choose")} className="text-sm text-ink-400 hover:text-ink-600 font-semibold">&larr; Back</button>
              </div>
            )}

            {mediaStep === "youtube" && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-bold text-ink-700 mb-1.5 block">YouTube URL</label>
                  <input
                    type="text"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full px-4 py-2.5 rounded-xl border border-ink-200 focus:border-red-500 outline-none text-sm"
                  />
                </div>
                {mediaUrlInput && getYouTubeId(mediaUrlInput) && (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getYouTubeThumb(mediaUrlInput) || ""} alt="YouTube preview" className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center">
                        <Youtube className="w-7 h-7 text-white" fill="white" />
                      </div>
                    </div>
                  </div>
                )}
                {mediaUrlInput && !getYouTubeId(mediaUrlInput) && (
                  <p className="text-xs text-red-500 font-semibold">Invalid YouTube URL. Use a link like https://www.youtube.com/watch?v=...</p>
                )}
                <div className="flex gap-3">
                  <button onClick={() => setMediaStep("choose")} className="px-4 py-2.5 bg-ink-100 hover:bg-ink-200 text-ink-700 font-bold rounded-xl text-sm transition-colors">Back</button>
                  <button onClick={() => getYouTubeId(mediaUrlInput) && setMediaStep("caption")} disabled={!getYouTubeId(mediaUrlInput)} className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-sm disabled:opacity-50 transition-colors">
                    Next: Add Caption
                  </button>
                </div>
              </div>
            )}

            {mediaStep === "link" && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-bold text-ink-700 mb-1.5 block">Link URL (Facebook, Instagram, X, student.umunsi.com, any URL)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={mediaUrlInput}
                      onChange={(e) => setMediaUrlInput(e.target.value)}
                      placeholder="https://student.umunsi.com/alumni/feed"
                      className="flex-1 px-4 py-2.5 rounded-xl border border-ink-200 focus:border-blue-500 outline-none text-sm"
                    />
                    {isValidUrl(mediaUrlInput) && (
                      <button
                        onClick={async () => {
                          setLinkPreviewLoading(true);
                          setLinkPreview(null);
                          try {
                            const res = await fetch(`/api/link-preview?url=${encodeURIComponent(mediaUrlInput)}`);
                            const data = await res.json();
                            if (!data.error) setLinkPreview(data);
                          } catch {
                            // ignore
                          } finally {
                            setLinkPreviewLoading(false);
                          }
                        }}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-colors whitespace-nowrap"
                      >
                        Preview
                      </button>
                    )}
                  </div>
                </div>

                {/* Loading state */}
                {linkPreviewLoading && (
                  <div className="flex items-center justify-center py-8 border border-gray-200 rounded-xl bg-gray-50">
                    <Loader2 className="w-6 h-6 text-blue-500 animate-spin mr-2" />
                    <span className="text-sm text-gray-500 font-semibold">Fetching preview...</span>
                  </div>
                )}

                {/* Rich preview card */}
                {!linkPreviewLoading && linkPreview && (
                  <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                    {linkPreview.image && (
                      <div className="relative w-full aspect-video overflow-hidden bg-gray-100">
                        <img src={linkPreview.image} alt={linkPreview.title || "Preview"} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      </div>
                    )}
                    <div className="p-3">
                      {linkPreview.title && (
                        <div className="font-bold text-sm text-gray-900 mb-1 line-clamp-2">{linkPreview.title}</div>
                      )}
                      {linkPreview.description && (
                        <div className="text-xs text-gray-500 line-clamp-2 mb-2">{linkPreview.description}</div>
                      )}
                      <div className="flex items-center gap-1.5 text-xs text-gray-400">
                        <img src={getLinkFavicon(mediaUrlInput)} alt="" width={16} height={16} className="w-4 h-4 rounded" />
                        <span>{linkPreview.domain}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Fallback simple preview when no rich data yet */}
                {!linkPreviewLoading && !linkPreview && mediaUrlInput && isValidUrl(mediaUrlInput) && (
                  <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl bg-gray-50">
                    <img src={getLinkFavicon(mediaUrlInput)} alt="" width={32} height={32} className="w-8 h-8 rounded" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate">{getLinkDomain(mediaUrlInput)}</div>
                      <div className="text-xs text-gray-500 truncate">{mediaUrlInput}</div>
                    </div>
                    <Link2 className="w-5 h-5 text-gray-400" />
                  </div>
                )}

                {mediaUrlInput && !isValidUrl(mediaUrlInput) && (
                  <p className="text-xs text-red-500 font-semibold">Please enter a valid URL starting with http:// or https://</p>
                )}

                <div>
                  <label className="text-sm font-bold text-ink-700 mb-1.5 block">Label (Optional)</label>
                  <input
                    type="text"
                    value={mediaCaptionInput}
                    onChange={(e) => setMediaCaptionInput(e.target.value)}
                    placeholder="Text shown for this link (e.g. Follow us on Facebook)"
                    className="w-full px-4 py-2.5 rounded-xl border border-ink-200 focus:border-blue-500 outline-none text-sm"
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertLinkIntoContent(mediaUrlInput, mediaCaptionInput, linkPreview); } }}
                  />
                  <p className="text-xs text-ink-400 mt-1">Click "Preview" to fetch the post image and title. Leave label empty to use the page title.</p>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => { setMediaStep("choose"); setLinkPreview(null); }} className="px-4 py-2.5 bg-ink-100 hover:bg-ink-200 text-ink-700 font-bold rounded-xl text-sm transition-colors">Back</button>
                  <button onClick={() => insertLinkIntoContent(mediaUrlInput, mediaCaptionInput, linkPreview)} disabled={!isValidUrl(mediaUrlInput)} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm disabled:opacity-50 transition-colors">
                    <Plus className="w-4 h-4 inline mr-1" /> Insert Link into Article
                  </button>
                </div>
              </div>
            )}

            {mediaStep === "library" && (
              <div className="space-y-4">
                {mediaLibraryLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                  </div>
                ) : mediaLibrary.length === 0 ? (
                  <div className="text-center py-12">
                    <FolderOpen className="w-12 h-12 text-ink-300 mx-auto mb-3" />
                    <p className="text-sm text-ink-400 font-semibold">No media in library yet.</p>
                    <p className="text-xs text-ink-400 mt-1">Upload images first to see them here.</p>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-ink-500 font-semibold">Select an image from your media library:</p>
                    <div className="grid grid-cols-3 gap-3 max-h-80 overflow-y-auto">
                      {mediaLibrary
                        .filter((m) => m.type !== "youtube" && !m.url?.includes("youtube"))
                        .map((media, i) => (
                          <button
                            key={i}
                            onClick={() => { setMediaUrlInput(media.url); setMediaCaptionInput(media.caption || ""); setMediaStep("caption"); }}
                            className="relative aspect-square rounded-xl overflow-hidden border-2 border-transparent hover:border-brand-500 transition-colors group"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={media.url} alt={media.caption || ""} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                              <CheckCircle2 className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </button>
                        ))}
                    </div>
                  </>
                )}
                <button onClick={() => setMediaStep("choose")} className="text-sm text-ink-400 hover:text-ink-600 font-semibold">&larr; Back</button>
              </div>
            )}

            {mediaStep === "caption" && mediaUrlInput && (
              <div className="space-y-4">
                {isYouTube ? (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={getYouTubeThumb(mediaUrlInput) || ""} alt="YouTube preview" className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center">
                        <Youtube className="w-7 h-7 text-white" fill="white" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-ink-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrlInput} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                )}
                <div>
                  <label className="text-sm font-bold text-ink-700 mb-1.5 block">Caption (Optional)</label>
                  <input
                    type="text"
                    value={mediaCaptionInput}
                    onChange={(e) => setMediaCaptionInput(e.target.value)}
                    placeholder={isYouTube ? "Describe this video..." : "Describe this image..."}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink-200 focus:border-brand-500 outline-none text-sm"
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); insertMediaIntoContent(mediaUrlInput, mediaCaptionInput, isYouTube); } }}
                  />
                  <p className="text-xs text-ink-400 mt-1">
                    {isYouTube ? "Caption will appear below the video. Leave empty to skip." : "Caption will appear below the image. Leave empty to skip."}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setMediaStep(isYouTube ? "youtube" : "choose")} className="px-4 py-2.5 bg-ink-100 hover:bg-ink-200 text-ink-700 font-bold rounded-xl text-sm transition-colors">Back</button>
                  <button onClick={() => insertMediaIntoContent(mediaUrlInput, mediaCaptionInput, isYouTube)} className={`flex-1 py-2.5 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors ${isYouTube ? "bg-red-600 hover:bg-red-700" : "bg-brand-600 hover:bg-brand-700"}`}>
                    <Plus className="w-4 h-4" /> Insert into Article
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
