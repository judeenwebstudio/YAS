"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Upload, X, Star, ArrowLeft, ArrowRight, AlertCircle, Loader2 } from "lucide-react";

export interface UploadedImage {
  id?: string;
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  alt?: string;
  sortOrder: number;
  isPrimary: boolean;
  uploading?: boolean;
  progress?: number;
  error?: string;
}

interface ProductImageUploaderProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
}

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 8 * 1024 * 1024; // 8 MB

export function ProductImageUploader({ images, onChange }: ProductImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const updateImages = (newImages: UploadedImage[]) => {
    const processed = newImages.map((img, idx) => ({
      ...img,
      sortOrder: idx,
    }));

    const hasPrimary = processed.some((img) => img.isPrimary);
    if (!hasPrimary && processed.length > 0) {
      processed[0].isPrimary = true;
    }

    imagesRef.current = processed;
    onChange(processed);
  };

  const updateImageState = (tempId: string, updates: Partial<UploadedImage>) => {
    const current = imagesRef.current;
    const updated = current.map((img) => (img.id === tempId ? { ...img, ...updates } : img));
    updateImages(updated);
  };

  const uploadFileToServer = async (file: File, tempId: string) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.timeout = 60000;
        xhr.open("POST", "/api/uploads/product-image");

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const percent = Math.round((e.loaded / e.total) * 100);
            updateImageState(tempId, { progress: percent });
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.success && res.secureUrl) {
                updateImageState(tempId, {
                  url: res.secureUrl,
                  publicId: res.publicId,
                  width: res.width,
                  height: res.height,
                  uploading: false,
                  progress: 100,
                  error: undefined,
                });
                resolve();
              } else {
                reject(new Error(res.error || "Server upload failed"));
              }
            } catch {
              reject(new Error("Failed to parse server upload response."));
            }
          } else {
            let errorMsg = `Server Upload Error (HTTP ${xhr.status})`;
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.error) errorMsg = res.error;
            } catch {}
            reject(new Error(errorMsg));
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error connecting to server upload endpoint."));
        };

        xhr.ontimeout = () => {
          reject(new Error("Image upload request timed out after 60 seconds."));
        };

        xhr.send(formData);
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      updateImageState(tempId, { uploading: false, error: message });
    }
  };

  const handleFiles = (files: FileList | File[]) => {
    setGlobalError(null);
    const validFiles: File[] = [];

    Array.from(files).forEach((file) => {
      if (!ALLOWED_TYPES.includes(file.type.toLowerCase())) {
        setGlobalError(`File "${file.name}" has invalid format. Only JPG, JPEG, PNG, and WebP are allowed.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setGlobalError(`File "${file.name}" exceeds maximum allowed size of 8 MB.`);
        return;
      }
      validFiles.push(file);
    });

    if (validFiles.length === 0) return;

    const currentImages = imagesRef.current;
    const newEntries: UploadedImage[] = validFiles.map((file, idx) => {
      const tempId = `temp-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);

      // Trigger server upload
      uploadFileToServer(file, tempId);

      return {
        id: tempId,
        url: previewUrl,
        sortOrder: currentImages.length + idx,
        isPrimary: currentImages.length === 0 && idx === 0,
        uploading: true,
        progress: 0,
      };
    });

    updateImages([...currentImages, ...newEntries]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleRemove = (index: number) => {
    const next = imagesRef.current.filter((_, i) => i !== index);
    if (imagesRef.current[index]?.isPrimary && next.length > 0) {
      next[0].isPrimary = true;
    }
    updateImages(next);
  };

  const setPrimary = (index: number) => {
    const next = imagesRef.current.map((img, i) => ({
      ...img,
      isPrimary: i === index,
    }));
    updateImages(next);
  };

  const moveImage = (index: number, direction: "left" | "right") => {
    const current = imagesRef.current;
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= current.length) return;

    const next = [...current];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    updateImages(next);
  };

  return (
    <div className="product-images-uploader">
      <div className="uploader-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <div>
          <h4 style={{ margin: "0 0 4px 0", fontSize: "15px", fontWeight: 700, color: "#0f172a" }}>Product Images</h4>
          <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
            Drag and drop images, reorder, and select a primary image for storefront cards.
          </p>
        </div>
        <span style={{ fontSize: "12px", fontWeight: 600, padding: "4px 10px", borderRadius: "12px", background: "#f1f5f9", color: "#475569" }}>
          {images.filter((img) => !img.uploading && !img.error).length} Uploaded
        </span>
      </div>

      {globalError && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", padding: "12px 16px", borderRadius: "6px", marginBottom: "12px", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "13px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertCircle style={{ width: "16px", height: "16px" }} />
            <span>{globalError}</span>
          </div>
          <button type="button" onClick={() => setGlobalError(null)} style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer" }}>
            <X style={{ width: "16px", height: "16px" }} />
          </button>
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        className={`dropzone ${isDragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: isDragging ? "2px dashed #2563eb" : "2px dashed #cbd5e1",
          background: isDragging ? "#eff6ff" : "#f8fafc",
          borderRadius: "8px",
          padding: "24px",
          textAlign: "center",
          cursor: "pointer",
          transition: "all 0.2s ease",
          marginBottom: images.length > 0 ? "16px" : "0",
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/jpg"
          multiple
          className="hidden-file-input"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        <div className="dropzone-content">
          <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "#e2e8f0", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "#475569", marginBottom: "8px" }}>
            <Upload style={{ width: "20px", height: "20px" }} />
          </div>
          <h4 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: 700, color: "#0f172a" }}>Drag & drop product images here</h4>
          <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#64748b" }}>or click to browse from your device</p>
          <span style={{ fontSize: "12px", color: "#94a3b8" }}>
            Supported formats: JPG, JPEG, PNG, WebP · Max 8 MB per file
          </span>
        </div>
      </div>

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "12px" }}>
          {images.map((img, idx) => (
            <div
              key={img.id || img.url || idx}
              style={{
                position: "relative",
                borderRadius: "8px",
                border: img.isPrimary ? "2px solid #2563eb" : img.error ? "1px solid #ef4444" : "1px solid #e2e8f0",
                background: "#ffffff",
                overflow: "hidden",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={{ position: "relative", width: "100%", height: "130px", background: "#f8fafc" }}>
                <Image
                  src={img.url}
                  alt={img.alt || `Product image ${idx + 1}`}
                  fill
                  unoptimized
                  sizes="160px"
                  style={{ objectFit: "cover" }}
                />

                {img.uploading && (
                  <div style={{ position: "absolute", inset: 0, background: "rgba(15,23,42,0.7)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#ffffff", padding: "8px" }}>
                    <Loader2 style={{ width: "20px", height: "20px", animation: "spin 1s linear infinite", marginBottom: "4px" }} />
                    <span style={{ fontSize: "12px", fontWeight: 700 }}>{img.progress ?? 0}%</span>
                  </div>
                )}

                {img.isPrimary && !img.uploading && (
                  <span style={{ position: "absolute", top: "6px", left: "6px", background: "#2563eb", color: "#ffffff", fontSize: "10px", fontWeight: 700, padding: "2px 6px", borderRadius: "4px", display: "inline-flex", alignItems: "center", gap: "3px" }}>
                    <Star style={{ width: "10px", height: "10px", fill: "#ffffff" }} /> Featured
                  </span>
                )}
              </div>

              {img.error ? (
                <div style={{ padding: "8px", background: "#fef2f2", color: "#dc2626", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <AlertCircle style={{ width: "12px", height: "12px", flexShrink: 0 }} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{img.error}</span>
                </div>
              ) : (
                <div style={{ padding: "6px 8px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#ffffff", borderTop: "1px solid #f1f5f9" }}>
                  <button
                    type="button"
                    title={img.isPrimary ? "Primary storefront image" : "Set as primary image"}
                    onClick={() => setPrimary(idx)}
                    disabled={img.uploading}
                    style={{
                      background: "none",
                      border: "none",
                      color: img.isPrimary ? "#2563eb" : "#64748b",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: img.uploading ? "not-allowed" : "pointer",
                      padding: "2px",
                      display: "flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    <Star style={{ width: "12px", height: "12px", fill: img.isPrimary ? "#2563eb" : "none" }} />
                    {img.isPrimary ? "Primary" : "Set"}
                  </button>

                  <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                    <button
                      type="button"
                      title="Move left"
                      disabled={idx === 0 || img.uploading}
                      onClick={() => moveImage(idx, "left")}
                      style={{ background: "none", border: "none", color: idx === 0 ? "#cbd5e1" : "#475569", cursor: "pointer", padding: "2px" }}
                    >
                      <ArrowLeft style={{ width: "12px", height: "12px" }} />
                    </button>
                    <button
                      type="button"
                      title="Move right"
                      disabled={idx === images.length - 1 || img.uploading}
                      onClick={() => moveImage(idx, "right")}
                      style={{ background: "none", border: "none", color: idx === images.length - 1 ? "#cbd5e1" : "#475569", cursor: "pointer", padding: "2px" }}
                    >
                      <ArrowRight style={{ width: "12px", height: "12px" }} />
                    </button>
                    <button
                      type="button"
                      title="Remove image"
                      onClick={() => handleRemove(idx)}
                      style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: "2px" }}
                    >
                      <X style={{ width: "14px", height: "14px" }} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
