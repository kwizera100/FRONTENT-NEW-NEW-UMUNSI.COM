"use client";

import { useRef, useState } from "react";
import { Upload, Loader2, X, Image as ImageIcon, Link2, CheckCircle2, Video } from "lucide-react";
import { uploadMediaFile, isVideoFile } from "@/lib/upload-client";

interface ImageUploaderProps {
  onUploadComplete?: (url: string) => void;
  onUploadMultiple?: (urls: string[]) => void;
  onClose?: () => void;
  showUrlOption?: boolean;
  compact?: boolean;
  dashed?: boolean;
  multiple?: boolean;
  /** Allow video files in addition to images (default true). */
  allowVideo?: boolean;
}

export function ImageUploader({ onUploadComplete, onUploadMultiple, onClose, showUrlOption = true, compact = false, dashed = false, multiple = false, allowVideo = true }: ImageUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const [previewIsVideo, setPreviewIsVideo] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = useState("");

  const accept = allowVideo ? "image/*,video/*" : "image/*";

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    setUploading(true);
    setProgress(0);

    const fileList = Array.from(files);
    if (fileList.length === 1) {
      setPreviewIsVideo(isVideoFile(fileList[0]));
      setPreview(URL.createObjectURL(fileList[0]));
    } else {
      setPreview("");
    }

    const urls: string[] = [];
    const errors: string[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (!allowVideo && isVideoFile(file)) {
        errors.push(`Videos are not allowed here: ${file.name}`);
        continue;
      }
      try {
        const url = await uploadMediaFile(file, (p) => setProgress(Math.round(((i + p / 100) / fileList.length) * 100)));
        if (url) urls.push(url);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : "Upload failed");
      }
    }

    setUploading(false);

    if (errors.length > 0) {
      setError(errors[0] + (errors.length > 1 ? ` (+${errors.length - 1} more)` : ""));
    }

    if (urls.length === 1 && onUploadComplete) {
      onUploadComplete(urls[0]);
    } else if (urls.length > 0 && onUploadMultiple) {
      onUploadMultiple(urls);
    } else if (urls.length > 0 && onUploadComplete) {
      urls.forEach(onUploadComplete);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleUrlSubmit = () => {
    if (urlInput.trim()) {
      onUploadComplete?.(urlInput.trim());
      setUrlInput("");
    }
  };

  if (dashed) {
    return (
      <div className="space-y-2">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${dragOver ? "border-blue-400 bg-blue-50" : "border-gray-300 hover:border-blue-400"}`}
        >
          {uploading ? (
            <Loader2 className="w-12 h-12 text-gray-400 mx-auto mb-3 animate-spin" />
          ) : (
            <Upload className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          )}
          <p className="text-gray-500 mb-2">
            {uploading ? `Uploading... ${progress}%` : "Upload from device or paste a URL"}
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-block px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg text-sm cursor-pointer transition-colors disabled:opacity-50"
          >
            Upload Image
          </button>
          <p className="text-xs text-gray-400 mt-2">Not required</p>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }}
        />
      </div>
    );
  }

  if (compact) {
    return (
      <div className="space-y-3">
        <div className="flex gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex-1 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? `Uploading... ${progress}%` : allowVideo ? "Upload Image / Video" : "Upload Image"}
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-3 py-2.5 bg-ink-100 hover:bg-ink-200 text-ink-600 rounded-xl transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mode tabs */}
      {showUrlOption && (
        <div className="flex gap-2 p-1 bg-ink-50 rounded-xl">
          <button
            onClick={() => setMode("upload")}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
              mode === "upload" ? "bg-white text-brand-600 shadow-sm" : "text-ink-400"
            }`}
          >
            <Upload className="w-4 h-4" /> Upload from Device
          </button>
          <button
            onClick={() => setMode("url")}
            className={`flex-1 py-2 px-4 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
              mode === "url" ? "bg-white text-brand-600 shadow-sm" : "text-ink-400"
            }`}
          >
            <Link2 className="w-4 h-4" /> Media URL
          </button>
        </div>
      )}

      {/* Upload mode */}
      {mode === "upload" && (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              dragOver
                ? "border-brand-500 bg-brand-50"
                : "border-ink-200 hover:border-brand-400 hover:bg-ink-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              multiple={multiple}
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-10 h-10 text-brand-500 animate-spin" />
                <p className="text-sm font-semibold text-ink-600">Uploading {previewIsVideo ? "video" : "media"}... {progress}%</p>
                <div className="w-full max-w-xs h-2 bg-ink-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            ) : preview ? (
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-32 h-32 rounded-xl overflow-hidden bg-ink-900">
                  {previewIsVideo ? (
                    <video src={preview} muted className="w-full h-full object-cover" />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-white drop-shadow-lg" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-green-600">{previewIsVideo ? "Video" : "Image"} uploaded successfully!</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center">
                  {allowVideo ? <Video className="w-7 h-7 text-brand-600" /> : <Upload className="w-7 h-7 text-brand-600" />}
                </div>
                <div>
                  <p className="font-bold text-ink-700 text-sm">
                    {allowVideo ? "Drag an image or video here or click to select" : "Drag an image here or click to select"}
                  </p>
                  <p className="text-xs text-ink-400 mt-1">
                    {allowVideo ? "Photos and videos — stored on Cloudflare R2" : "Any image type — no size limit"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm text-red-600 font-semibold">{error}</p>
            </div>
          )}
        </>
      )}

      {/* URL mode */}
      {mode === "url" && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/ifoto.jpg"
              className="flex-1 px-4 py-2.5 rounded-xl border border-ink-200 focus:border-brand-500 outline-none text-sm"
            />
            <button
              onClick={handleUrlSubmit}
              disabled={!urlInput.trim()}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-sm disabled:opacity-50 transition-colors"
            >
              Confirm
            </button>
          </div>
          {urlInput && (
            <div className="relative aspect-video rounded-xl overflow-hidden bg-ink-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urlInput} alt="Preview" className="w-full h-full object-contain" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
