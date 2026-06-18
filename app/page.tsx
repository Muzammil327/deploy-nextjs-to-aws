"use client";

import { useState, useEffect, useRef } from "react";

const API = "http://localhost:3001";

type ImageItem = {
  key: string;
  url: string;
  lastModified: string;
  size: number;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [images, setImages] = useState<ImageItem[]>([]);
  const [listLoading, setListLoading] = useState(false);

  // for edit mode
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  async function fetchImages() {
    setListLoading(true);
    try {
      const res = await fetch(`${API}/images`);
      const data = await res.json();
      setImages(data);
    } catch {
      // silently fail on list
    } finally {
      setListLoading(false);
    }
  }

  useEffect(() => {
    fetchImages();
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0] ?? null;
    setFile(selected);
    setError(null);
    setPreview(selected ? URL.createObjectURL(selected) : null);
  }

  async function handleUpload() {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch(`${API}/upload`, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      setFile(null);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchImages();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(key: string) {
    if (!confirm("Delete this image?")) return;
    try {
      await fetch(`${API}/images/${key}`, { method: "DELETE" });
      setImages((prev) => prev.filter((img) => img.key !== key));
    } catch {
      alert("Delete failed");
    }
  }

  function handleEditClick(key: string) {
    setEditingKey(key);
    setTimeout(() => editInputRef.current?.click(), 50);
  }

  async function handleEditFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected || !editingKey) return;
    try {
      const form = new FormData();
      form.append("image", selected);
      form.append("key", editingKey);
      const res = await fetch(`${API}/images/${editingKey}`, {
        method: "PUT",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Edit failed");
      setEditingKey(null);
      fetchImages();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Edit failed");
      setEditingKey(null);
    }
    if (editInputRef.current) editInputRef.current.value = "";
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black py-12 px-4">
      <div className="mx-auto max-w-2xl flex flex-col gap-8">

        {/* Upload card */}
        <div className="rounded-2xl bg-white dark:bg-zinc-900 p-8 shadow-md flex flex-col gap-5">
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Upload Image to S3
          </h1>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-zinc-600 dark:text-zinc-400
              file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0
              file:text-sm file:font-medium file:bg-zinc-900 file:text-white
              dark:file:bg-zinc-50 dark:file:text-zinc-900 cursor-pointer"
          />

          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Preview"
              className="w-full h-52 object-cover rounded-xl"
            />
          )}

          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="h-11 rounded-full bg-zinc-900 text-white text-sm font-medium
              disabled:opacity-40 hover:bg-zinc-700 transition-colors
              dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {loading ? "Uploading…" : "Upload"}
          </button>

          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>

        {/* Hidden input for edit replacement */}
        <input
          ref={editInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleEditFileChange}
        />

        {/* Image gallery */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-zinc-800 dark:text-zinc-200">
            Uploaded Images
          </h2>

          {listLoading && (
            <p className="text-sm text-zinc-400">Loading…</p>
          )}

          {!listLoading && images.length === 0 && (
            <p className="text-sm text-zinc-400">No images uploaded yet.</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {images.map((img) => (
              <div
                key={img.key}
                className="rounded-xl overflow-hidden bg-white dark:bg-zinc-900 shadow"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.key}
                  className="w-full h-44 object-cover"
                />
                <div className="p-3 flex items-center justify-between gap-2">
                  <p className="text-xs text-zinc-500 truncate flex-1">
                    {img.key.replace("uploads/", "")}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditClick(img.key)}
                      className="text-xs px-3 py-1.5 rounded-full border border-zinc-300
                        dark:border-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800
                        transition-colors text-zinc-700 dark:text-zinc-300"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(img.key)}
                      className="text-xs px-3 py-1.5 rounded-full bg-red-500 text-white
                        hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
