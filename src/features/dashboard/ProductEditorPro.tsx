"use client";
import NextImage from "next/image";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Video,
  Sparkles,
  Plus,
  Trash2,
  Layers,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  Upload,
  FileText,
} from "lucide-react";
import { createProduct, createBulkProducts, uploadProductImage, uploadProductModel, type BulkProductItem } from "@/lib/actions/products";
import { compressImageToWebP, type CompressionResult } from "@/lib/image-compression";
import { Button } from "@/components/ui/Button";
import { ProductCard } from "@/features/products/ProductCard";
import type { Product } from "@/types/product";
import { isProductGlbUrl, isProductImageFile, isProductVideoFile, isProductVideoUrl } from "@/lib/product-media";

const SHOE_SIZES = ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44", "45"];
const SHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Única"];
const DEFAULT_SHOE_RUN = ["38", "39", "40", "41", "42"];
const FULL_SHOE_RUN = ["37", "38", "39", "40", "41", "42", "43"];
const COMMON_SHIRT_RUN = ["S", "M", "L", "XL"];
const CATEGORIES = ["Calzado", "Camisas", "Accesorios"] as const;

type VariantDraft = { size: string; color: string; stock: string };
type StoreOption = { id: string; name: string };

async function extractVideoPoster(videoFile: File, frameTime = 0.4): Promise<Blob | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(videoFile);
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";

    const cleanup = () => URL.revokeObjectURL(url);

    video.onloadeddata = () => {
      video.currentTime = Math.min(Math.max(0, frameTime), Math.max(0, (video.duration || 1) - 0.05));
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 720;
        canvas.height = video.videoHeight || 720;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          cleanup();
          resolve(null);
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            resolve(blob);
          },
          "image/webp",
          0.82,
        );
      } catch {
        cleanup();
        resolve(null);
      }
    };

    video.onerror = () => {
      cleanup();
      resolve(null);
    };
  });
}

async function detectDominantShoeColor(blobOrUrl: Blob | string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = typeof blobOrUrl === "string" ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          if (typeof blobOrUrl !== "string") URL.revokeObjectURL(objectUrl);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, 64, 64);
        // Analizar solo la zona central donde está el zapato (ignorando bordes/fondo)
        const { data } = ctx.getImageData(16, 16, 32, 32);
        let rSum = 0, gSum = 0, bSum = 0, count = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
          if (a < 128) continue;
          // Ignorar blanco puro de fondo si lo hubiera
          if (r > 240 && g > 240 && b > 240) continue;
          rSum += r; gSum += g; bSum += b; count++;
        }
        if (typeof blobOrUrl !== "string") URL.revokeObjectURL(objectUrl);
        if (count === 0) return resolve("Blanco");
        const r = rSum / count, g = gSum / count, b = bSum / count;
        const brightness = (r + g + b) / 3;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;
        if (brightness < 65) return resolve("Negro");
        if (brightness > 205 && sat < 0.18) return resolve("Blanco");
        if (sat < 0.2) return resolve("Gris");
        if (b > r && b > g) return resolve("Azul");
        if (g > r && g > b) return resolve("Verde");
        if (r > 180 && g > 140 && b < 110) return resolve("Arena");
        return resolve("Negro / Blanco");
      } catch {
        if (typeof blobOrUrl !== "string") URL.revokeObjectURL(objectUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      if (typeof blobOrUrl !== "string") URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

const QUICK_DESCRIPTIONS = [
  { label: "Urbano Pro", text: "Silueta urbana con amortiguación superior, suela de alto agarre y acabado impecable para uso diario." },
  { label: "Running / Ligero", text: "Construcción ultraligera y transpirable con retorno de energía en cada pisada." },
  { label: "Clásico Street", text: "Diseño atemporal en materiales de alta resistencia y confort anatómico." },
];

type ProductBackgroundPreset = { id: string; label: string; group: "professional" | "kids"; src: string };

const PRODUCT_BACKGROUND_PRESETS: ProductBackgroundPreset[] = [
  { id: "ocean", label: "Acuario / Mar", group: "professional", src: "/product-backgrounds/ocean.svg" },
  { id: "black-matte", label: "Negro mate", group: "professional", src: "/product-backgrounds/black-matte.svg" },
  { id: "charcoal", label: "Gris carbón", group: "professional", src: "/product-backgrounds/charcoal.svg" },
  { id: "studio", label: "Gris estudio", group: "professional", src: "/product-backgrounds/studio.svg" },
  { id: "white", label: "Blanco catálogo", group: "professional", src: "/product-backgrounds/white.svg" },
  { id: "ivory", label: "Marfil", group: "professional", src: "/product-backgrounds/ivory.svg" },
  { id: "bone", label: "Hueso", group: "professional", src: "/product-backgrounds/bone.svg" },
  { id: "blush", label: "Rosado suave", group: "professional", src: "/product-backgrounds/blush.svg" },
  { id: "dusty-rose", label: "Rosa elegante", group: "professional", src: "/product-backgrounds/dusty-rose.svg" },
  { id: "beige", label: "Beige cálido", group: "professional", src: "/product-backgrounds/beige.svg" },
  { id: "taupe", label: "Topo", group: "professional", src: "/product-backgrounds/taupe.svg" },
  { id: "kids-blue", label: "Azul pastel", group: "kids", src: "/product-backgrounds/kids-blue.svg" },
  { id: "kids-pink", label: "Rosa pastel", group: "kids", src: "/product-backgrounds/kids-pink.svg" },
  { id: "mint", label: "Verde menta", group: "kids", src: "/product-backgrounds/mint.svg" },
  { id: "lavender", label: "Lavanda", group: "kids", src: "/product-backgrounds/lavender.svg" },
  { id: "butter-yellow", label: "Amarillo mantequilla", group: "kids", src: "/product-backgrounds/butter-yellow.svg" },
  { id: "peach", label: "Durazno suave", group: "kids", src: "/product-backgrounds/peach.svg" },
  { id: "sky-blue", label: "Celeste", group: "kids", src: "/product-backgrounds/sky-blue.svg" },
  { id: "kids-cream", label: "Crema", group: "kids", src: "/product-backgrounds/kids-cream.svg" },
  { id: "aqua", label: "Aqua suave", group: "kids", src: "/product-backgrounds/aqua.svg" },
  { id: "lilac", label: "Lila", group: "kids", src: "/product-backgrounds/lilac.svg" },
];

function loadProductCanvasImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar la imagen para componer el fondo."));
    image.src = src;
  });
}

async function composeProductBackground(
  cutoutUrl: string,
  preset: ProductBackgroundPreset,
  customBackgroundUrl?: string,
): Promise<File> {
  const cutout = await loadProductCanvasImage(cutoutUrl);
  const width = cutout.naturalWidth || 1200;
  const height = cutout.naturalHeight || 1200;
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1800 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo preparar el fondo del producto.");

  const background = await loadProductCanvasImage(customBackgroundUrl || preset.src);
  const backgroundScale = Math.max(canvas.width / background.naturalWidth, canvas.height / background.naturalHeight);
  const drawWidth = background.naturalWidth * backgroundScale;
  const drawHeight = background.naturalHeight * backgroundScale;
  context.drawImage(background, (canvas.width - drawWidth) / 2, (canvas.height - drawHeight) / 2, drawWidth, drawHeight);

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(cutout, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.94));
  if (!blob) throw new Error("No se pudo generar la imagen con el nuevo fondo.");
  return new File([blob], "producto-con-fondo.webp", { type: "image/webp" });
}

const QUICK_PRESETS = [
  {
    label: "Urbano Air Pro",
    name: "Orígenes Air Pro",
    color: "Blanco / Negro",
    price: "249900",
    description: "Silueta urbana con amortiguación superior, suela de alto agarre y acabado impecable para uso diario.",
  },
  {
    label: "Street Classic",
    name: "Orígenes Street Retro",
    color: "Negro / Gum",
    price: "229900",
    description: "Diseño atemporal en materiales de alta resistencia y confort anatómico.",
  },
  {
    label: "Speed Runner",
    name: "Orígenes Speed Runner",
    color: "Gris / Azul",
    price: "269900",
    description: "Construcción ultraligera y transpirable con retorno de energía en cada pisada.",
  },
];

function parseBulkText(text: string): BulkProductItem[] {
  if (!text || typeof text !== "string") return [];
  const lines = text.split("\n").map((line) => line.trim()).filter((line) => line.length > 0 && !line.startsWith("#"));
  const results: BulkProductItem[] = [];

  for (const line of lines) {
    const delimiter = line.includes("|") ? "|" : line.includes(";") ? ";" : ",";
    const parts = line.split(delimiter).map((p) => p.trim());
    if (parts.length < 2) continue;

    if (parts[0].toLowerCase().includes("nombre") || parts[0].toLowerCase().includes("product")) continue;

    const name = parts[0];
    const priceNum = Number(parts[1].replace(/[^0-9.]/g, ""));
    if (!name || isNaN(priceNum) || priceNum <= 0) continue;

    const color = parts[2] || "Negro";
    const sizesStr = parts[3] || "37:3,38:3,39:3,40:3,41:3,42:3,43:3";

    const sizes: { size: string; stock: number }[] = [];
    const sizeTokens = sizesStr.split(/[,;\s]+/).filter(Boolean);
    for (const token of sizeTokens) {
      if (token.includes(":")) {
        const [s, st] = token.split(":");
        const size = s.trim();
        const stock = parseInt(st.trim(), 10) || 3;
        if (size) sizes.push({ size, stock });
      } else if (token.trim()) {
        sizes.push({ size: token.trim(), stock: 3 });
      }
    }

    results.push({
      name,
      category: "Calzado",
      basePrice: priceNum,
      color,
      sizes: sizes.length > 0 ? sizes : FULL_SHOE_RUN.map((size) => ({ size, stock: 3 })),
      description: "Modelo importado de catálogo por lote.",
    });
  }

  return results;
}

export const ProductEditorPro = ({ stores, canChooseStore }: { stores: StoreOption[]; canChooseStore: boolean }) => {
  const router = useRouter();
  const [localObjectUrl, setLocalObjectUrl] = useState("");
  const [videoPreviewUrl, setVideoPreviewUrl] = useState("");
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const [sourceVideoUrl, setSourceVideoUrl] = useState("");
  const [processedVideoUrl, setProcessedVideoUrl] = useState("");
  const [backgroundImageUrl, setBackgroundImageUrl] = useState("");
  const [processingVideo, setProcessingVideo] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("");
  const [processingCatalog, setProcessingCatalog] = useState(false);
  const [catalogImageUrl, setCatalogImageUrl] = useState("");
  const [catalogApproved, setCatalogApproved] = useState(false);
  const [catalogRequired, setCatalogRequired] = useState(false);
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState<string>("Calzado");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [discountPrice, setDiscountPrice] = useState("");
  const [sku, setSku] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [processingImage, setProcessingImage] = useState(false);
  const [cutoutImageUrl, setCutoutImageUrl] = useState("");
  const [selectedProductBackground, setSelectedProductBackground] = useState("studio");
  const [customProductBackgroundUrl, setCustomProductBackgroundUrl] = useState("");
  const [model3dUrl, setModel3dUrl] = useState("");
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [mainColor, setMainColor] = useState("Negro");
  const [variants, setVariants] = useState<VariantDraft[]>(
    DEFAULT_SHOE_RUN.map((size) => ({ size, color: "Negro", stock: "3" })),
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // MODO DE EDICIÓN: INDIVIDUAL (CÁMARA/FORM) O LOTE (EXCEL/CSV/TEXTO)
  const [editorTab, setEditorTab] = useState<"single" | "bulk">("single");
  const [bulkText, setBulkText] = useState("");
  const [bulkItems, setBulkItems] = useState<BulkProductItem[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  const handleBulkTextChange = (value: string) => {
    setBulkText(value);
    setBulkItems(parseBulkText(value));
  };

  const handleBulkFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        setBulkText(content);
        setBulkItems(parseBulkText(content));
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const handleImportBulk = async () => {
    if (bulkItems.length === 0) return;
    setBulkLoading(true);
    setMessage(null);
    try {
      const res = await createBulkProducts(
        bulkItems.map((item) => ({ ...item, storeId: storeId || undefined })),
      );
      if (!res.success) throw new Error(res.error || "No se pudo realizar la importación masiva.");
      setMessage({ text: `✅ ¡Éxito! Se importaron ${res.count} productos al inventario correctamente.`, ok: true });
      setBulkText("");
      setBulkItems([]);
      router.refresh();
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : "Error durante la importación masiva.", ok: false });
    } finally {
      setBulkLoading(false);
    }
  };

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<"photo" | "video">("photo");
  const [recording, setRecording] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const availableSizes =
    category === "Camisas" ? SHIRT_SIZES : category === "Accesorios" ? ["Única", ...SHIRT_SIZES] : SHOE_SIZES;

  useEffect(() => {
    return () => {
      if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [localObjectUrl]);

  useEffect(() => () => { if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl); }, [videoPreviewUrl]);
  useEffect(() => () => { if (customProductBackgroundUrl) URL.revokeObjectURL(customProductBackgroundUrl); }, [customProductBackgroundUrl]);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => setMessage({ text: "No se pudo iniciar la vista previa de la cámara. Revisa los permisos del navegador.", ok: false }));
    }
  }, [cameraOpen]);

  const closeCamera = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.onstop = null;
      recorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setRecording(false);
    setCameraOpen(false);
  };

  const openCamera = async (mode: "photo" | "video") => {
    setCameraMode(mode);
    setMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage({ text: "Este navegador no permite abrir la cámara desde la página. Usa «Elegir archivo» como alternativa.", ok: false });
      return;
    }
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      setCameraOpen(true);
    } catch {
      setMessage({ text: "No se pudo abrir la cámara. Permite el acceso en el navegador y verifica que la página use HTTPS; también puedes elegir un archivo.", ok: false });
    }
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (blob) {
      closeCamera();
      await processMediaFile(new File([blob], "foto-producto.jpg", { type: "image/jpeg" }));
    }
  };

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      setMessage({ text: "La grabación desde el navegador no está disponible. Usa «Elegir video» para grabar con la cámara del dispositivo.", ok: false });
      return;
    }
    const mimeType = ["video/mp4", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      setMessage({ text: "Este navegador no permite grabar MP4 o WebM. Usa «Elegir video» para seleccionar una grabación del dispositivo.", ok: false });
      return;
    }
    chunksRef.current = [];
    const recorder = new MediaRecorder(stream, { mimeType });
    recorderRef.current = recorder;
    recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
    recorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: mimeType });
      const extension = mimeType === "video/mp4" ? "mp4" : "webm";
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      setRecording(false);
      setCameraOpen(false);
      if (blob.size) await processMediaFile(new File([blob], `giro-360.${extension}`, { type: mimeType }));
    };
    recorder.start();
    setRecording(true);
  };

  const stopRecording = () => { if (recorderRef.current?.state === "recording") recorderRef.current.stop(); };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    if (nextCategory === "Camisas") {
      setVariants(COMMON_SHIRT_RUN.map((size) => ({ size, color: mainColor || "Negro", stock: "3" })));
    } else if (nextCategory === "Accesorios") {
      setVariants([{ size: "Única", color: mainColor || "Negro", stock: "5" }]);
    } else {
      setVariants(DEFAULT_SHOE_RUN.map((size) => ({ size, color: mainColor || "Negro", stock: "3" })));
    }
  };

  const handleMainColorChange = (nextColor: string) => {
    setMainColor(nextColor);
    const clean = nextColor.trim() || "Negro";
    setVariants((current) => current.map((v) => ({ ...v, color: clean })));
  };

  const updateVariant = (index: number, field: keyof VariantDraft, value: string) => {
    setVariants((current) =>
      current.map((variant, position) => (position === index ? { ...variant, [field]: value } : variant)),
    );
  };

  const addFullShoeRun = () => {
    const targetColor = mainColor.trim() || "Negro";
    setVariants(FULL_SHOE_RUN.map((size) => ({ size, color: targetColor, stock: "3" })));
  };

  const applyQuickPreset = (preset: (typeof QUICK_PRESETS)[number]) => {
    setProductName(preset.name);
    setCategory("Calzado");
    setBasePrice(preset.price);
    handleMainColorChange(preset.color);
    setDescription(preset.description);
    setVariants(FULL_SHOE_RUN.map((size) => ({ size, color: preset.color, stock: "3" })));
    setMediaStatus(`Plantilla "${preset.name}" aplicada. Solo falta la foto o video para publicar.`);
  };

  const resetForm = () => {
    setProductName("");
    setDescription("");
    setBasePrice("");
    setDiscountPrice("");
    setSku("");
    setImageUrl("");
    setGalleryUrls([]);
    setCutoutImageUrl("");
    setSelectedProductBackground("studio");
    setCustomProductBackgroundUrl("");
    setCatalogImageUrl("");
    setCatalogApproved(false);
    setCatalogRequired(false);
    setModel3dUrl("");
    setSourceVideoUrl("");
    setProcessedVideoUrl("");
    setBackgroundImageUrl("");
    setProcessingMessage("");
    if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
    setVideoPreviewUrl("");
    setMainColor("Negro");
    if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
    setLocalObjectUrl("");
    setMediaStatus(null);
    setVariants(DEFAULT_SHOE_RUN.map((size) => ({ size, color: "Negro", stock: "3" })));
  };

  const generateCatalogImage = async (sourceImageUrl: string) => {
    setProcessingCatalog(true);
    setCatalogImageUrl("");
    setCatalogApproved(false);
    setMessage(null);
    setMediaStatus("La fotografía original está guardada. Generando imagen comercial de catálogo...");
    try {
      const response = await fetch("/api/studio/bria/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: sourceImageUrl, backgroundColor: "#FFFFFF" }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success || typeof result.imageUrl !== "string") {
        throw new Error(result?.error || "No se pudo generar la imagen comercial.");
      }
      setCatalogImageUrl(result.imageUrl);
      setMediaStatus("Imagen comercial generada. Revísala y apruébala antes de publicar.");
      return true;
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "No se pudo generar la imagen de catálogo.", ok: false });
      setMediaStatus("La fotografía original se conservó. Puedes volver a intentar la generación.");
      return false;
    } finally {
      setProcessingCatalog(false);
    }
  };

  const processMediaFile = async (file: File) => {

    setUploadingMedia(true);
    setMessage(null);
    setMediaStatus(null);

    try {
      const isVideo = isProductVideoFile(file);
      if (isVideo && file.size > 25 * 1024 * 1024) throw new Error("El video supera el límite actual de 25 MB. Reduce su duración o resolución y vuelve a seleccionarlo.");
      if (!isVideo && !isProductImageFile(file)) {
        throw new Error("Formato no compatible. Selecciona una imagen o un video MP4, WebM o MOV.");
      }

      if (isVideo) {
        if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
        setVideoPreviewUrl(URL.createObjectURL(file));
        let posterReady = Boolean(imageUrl.trim());
        const posterBlob = await extractVideoPoster(file);
        if (posterBlob) {
          if (!imageUrl.trim()) {
            const posterForm = new FormData();
            posterForm.append("file", new File([posterBlob], "poster.webp", { type: "image/webp" }));
            const posterRes = await uploadProductImage(posterForm);
            if (posterRes.success && posterRes.url && !posterRes.isVideo) {
              setImageUrl(posterRes.url);
              posterReady = true;
            }
          }
        }

        const videoForm = new FormData();
        videoForm.append("file", file);
        const videoRes = await uploadProductImage(videoForm);
        if (!videoRes.success || !videoRes.url || !videoRes.isVideo) {
          throw new Error(videoRes.error || "El servidor no identificó el archivo como video.");
        }

        setCatalogRequired(false);
        setCatalogApproved(false);
        setCatalogImageUrl("");
        setModel3dUrl(videoRes.url);
        setSourceVideoUrl(videoRes.url);
        setProcessedVideoUrl("");
        setMediaStatus(posterReady
          ? "Video cargado como MP4/WebM y portada guardada por separado."
          : "Video cargado correctamente. No se pudo crear la portada; puedes elegir una foto aparte.");
      } else {
        setCutoutImageUrl("");
        setCustomProductBackgroundUrl("");
        if (model3dUrl === sourceVideoUrl || model3dUrl === processedVideoUrl) setModel3dUrl("");
        setSourceVideoUrl("");
        setProcessedVideoUrl("");
        if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl);
        setVideoPreviewUrl("");
        const result: CompressionResult = await compressImageToWebP(file, 1400, 0.86);
        if (localObjectUrl && localObjectUrl !== result.previewUrl) {
          URL.revokeObjectURL(localObjectUrl);
        }
        setLocalObjectUrl(result.previewUrl);

        const detectedColor = await detectDominantShoeColor(result.previewUrl);
        if (detectedColor) {
          handleMainColorChange(detectedColor);
        }

        const fileToUpload = result.compressedFile || file;
        const formData = new FormData();
        formData.append("file", fileToUpload, fileToUpload.name || "product.webp");
        const uploadRes = await uploadProductImage(formData);

        if (!uploadRes.success || !uploadRes.url) {
          throw new Error(uploadRes.error || "No se pudo subir la foto.");
        }

        setImageUrl(uploadRes.url);
        setCatalogRequired(false);
        setCatalogApproved(false);
        setCatalogImageUrl("");

        try {
          const bgResponse = await fetch("/api/studio/bria/image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ imageUrl: uploadRes.url }),
          });
          const bgResult = await bgResponse.json().catch(() => null);
          if (bgResponse.ok && bgResult?.imageUrl) {
            setImageUrl(bgResult.imageUrl);
            setCutoutImageUrl(bgResult.imageUrl);
            setMediaStatus(`Foto lista, optimizada y fondo eliminado automáticamente (${result.originalSizeKb} KB).`);
          } else {
            setMediaStatus(
              result.usedFallback || file.size < 20_480
                ? `Foto cargada con baja resolución (${result.originalSizeKb} KB); puede verse pixelada en la tienda.`
                : `Foto lista y optimizada (${result.originalSizeKb} KB → ${result.compressedSizeKb} KB).`,
            );
          }
        } catch {
          setMediaStatus(
            result.usedFallback || file.size < 20_480
              ? `Foto cargada con baja resolución (${result.originalSizeKb} KB); puede verse pixelada en la tienda.`
              : `Foto lista y optimizada (${result.originalSizeKb} KB → ${result.compressedSizeKb} KB).`,
          );
        }
      }
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "Error procesando la foto o video.",
        ok: false,
      });
    } finally {
      setUploadingMedia(false);
    }
  };

  const saveCurrentVideoFrame = async () => {
    const video = videoPreviewRef.current;
    if (!video || !video.videoWidth) {
      setMessage({ text: "Espera a que el video cargue antes de seleccionar la portada.", ok: false });
      return;
    }
    setUploadingMedia(true);
    setMessage(null);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No se pudo preparar el fotograma seleccionado.");
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.84));
      if (!blob) throw new Error("No se pudo generar la portada desde este fotograma.");
      const formData = new FormData();
      formData.append("file", new File([blob], "poster.webp", { type: "image/webp" }));
      const result = await uploadProductImage(formData);
      if (!result.success || !result.url || result.isVideo) throw new Error(result.error || "No se pudo guardar la portada.");
      setImageUrl(result.url);
      setMediaStatus("Portada actualizada con el fotograma que seleccionaste.");
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "No se pudo actualizar la portada.", ok: false });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleBackgroundChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setMessage(null);
    try {
      if (!isProductImageFile(file)) throw new Error("Selecciona una imagen JPG, PNG o WebP para el fondo.");
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProductImage(formData);
      if (!result.success || !result.url || result.isVideo) throw new Error(result.error || "No se pudo subir el fondo.");
      setBackgroundImageUrl(result.url);
      setMediaStatus("Fondo personalizado cargado y listo para el reemplazo IA.");
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "No se pudo cargar el fondo.", ok: false });
    } finally {
      setUploadingMedia(false);
      input.value = "";
    }
  };

  const processVideoWithBria = async (mode: "remove" | "replace") => {
    if (!sourceVideoUrl) {
      setMessage({ text: "Primero carga el video del zapato.", ok: false });
      return;
    }
    if (mode === "replace" && !backgroundImageUrl) {
      setMessage({ text: "Carga primero una imagen para usarla como nuevo fondo.", ok: false });
      return;
    }
    const duration = videoPreviewRef.current?.duration;
    if (duration && duration > 60) {
      setMessage({ text: "Bria admite videos de hasta 60 segundos. Recorta la grabación y vuelve a cargarla.", ok: false });
      return;
    }
    setProcessingVideo(true);
    setProcessingMessage("Enviando video al motor IA...");
    setMessage(null);
    setProcessedVideoUrl("");
    try {
      const submitResponse = await fetch("/api/studio/bria", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: sourceVideoUrl, mode, backgroundUrl: mode === "replace" ? backgroundImageUrl : undefined }),
      });
      const submitted = await submitResponse.json().catch(() => null);
      if (!submitResponse.ok || !submitted?.requestId) throw new Error(submitted?.error || "No se pudo iniciar el procesamiento IA.");
      for (let attempt = 0; attempt < 120; attempt++) {
        setProcessingMessage(`Procesando video con IA... (${Math.min(attempt + 1, 120) * 5}s)`);
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const statusResponse = await fetch(`/api/studio/bria/${encodeURIComponent(submitted.requestId)}?mode=${mode}`, { cache: "no-store" });
        const status = await statusResponse.json().catch(() => null);
        if (!statusResponse.ok) throw new Error(status?.error || "No se pudo consultar el procesamiento IA.");
        if (status?.status === "failed") throw new Error(status.error || "Bria no pudo procesar este video.");
        if (status?.status === "completed" && status.videoUrl) {
          setProcessedVideoUrl(status.videoUrl);
          setProcessingMessage("");
          setMediaStatus(mode === "remove" ? "Fondo eliminado. Revisa el WebM transparente antes de usarlo." : "Fondo reemplazado. Revisa el video antes de usarlo.");
          if (status.warning) setMessage({ text: `Bria informa: ${status.warning}`, ok: false });
          return;
        }
      }
      throw new Error("El procesamiento tardó más de 10 minutos. Puedes volver a intentarlo sin perder el video original.");
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Error procesando el video con IA.", ok: false });
      setProcessingMessage("");
    } finally {
      setProcessingVideo(false);
    }
  };

  const handleMediaChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) await processMediaFile(file);
    input.value = "";
  };

  const handleGalleryChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;
    const remaining = 5 - galleryUrls.length;
    if (remaining <= 0) {
      setMessage({ text: "Puedes agregar hasta cinco fotografías adicionales.", ok: false });
      input.value = "";
      return;
    }
    setUploadingMedia(true);
    setMessage(null);
    const uploaded: string[] = [];
    try {
      for (const file of files.slice(0, remaining)) {
        if (!isProductImageFile(file)) throw new Error("Todas las vistas adicionales deben ser imágenes JPG, PNG o WebP.");
        const compressed = await compressImageToWebP(file, 1400, 0.86);
        const uploadFile = compressed.compressedFile || file;
        const formData = new FormData();
        formData.append("file", uploadFile, uploadFile.name || "vista-producto.webp");
        const result = await uploadProductImage(formData);
        if (!result.success || !result.url || result.isVideo) throw new Error(result.error || "No se pudo subir una de las fotografías.");
        uploaded.push(result.url);
      }
      setGalleryUrls((current) => [...current, ...uploaded].slice(0, 5));
      setMediaStatus(`${uploaded.length} fotografía(s) adicional(es) cargada(s).`);
    } catch (error) {
      if (uploaded.length) setGalleryUrls((current) => [...current, ...uploaded].slice(0, 5));
      setMessage({ text: error instanceof Error ? error.message : "No se pudieron subir las vistas adicionales.", ok: false });
    } finally {
      setUploadingMedia(false);
      input.value = "";
    }
  };

  const removeGalleryImage = (url: string) => setGalleryUrls((current) => current.filter((item) => item !== url));

  const handleCustomProductBackground = (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    if (!isProductImageFile(file) || file.size > 12 * 1024 * 1024) {
      setMessage({ text: "Selecciona una imagen JPG, PNG o WebP de máximo 12 MB.", ok: false });
      input.value = "";
      return;
    }
    setCustomProductBackgroundUrl(URL.createObjectURL(file));
    setMediaStatus("Fondo personalizado listo para previsualizar.");
    input.value = "";
  };

  const applyProductBackground = async () => {
    if (!cutoutImageUrl) return;
    const preset = PRODUCT_BACKGROUND_PRESETS.find((item) => item.id === selectedProductBackground) ?? PRODUCT_BACKGROUND_PRESETS[1];
    setUploadingMedia(true);
    setMessage(null);
    try {
      const composedFile = await composeProductBackground(cutoutImageUrl, preset, customProductBackgroundUrl || undefined);
      const formData = new FormData();
      formData.append("file", composedFile, composedFile.name);
      const result = await uploadProductImage(formData);
      if (!result.success || !result.url || result.isVideo) throw new Error(result.error || "No se pudo guardar la imagen con el fondo.");
      setGalleryUrls((current) => Array.from(new Set([imageUrl, cutoutImageUrl, ...current].filter(Boolean))).slice(0, 5));
      setImageUrl(result.url);
      setCatalogImageUrl("");
      setCatalogApproved(false);
      setCatalogRequired(false);
      setMediaStatus(customProductBackgroundUrl ? "Fondo personalizado aplicado. La imagen quedó lista para publicar." : `Fondo "${preset.label}" aplicado y guardado.`);
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "No se pudo aplicar el fondo.", ok: false });
    } finally {
      setUploadingMedia(false);
    }
  };

  const processImageWithBria = async () => {
    if (!imageUrl) return;
    const accepted = window.confirm("Eliminar el fondo con IA usa el servicio Bria y puede consumir créditos o generar un cobro en tu cuenta. ¿Deseas continuar?");
    if (!accepted) return;
    setProcessingImage(true);
    setMessage(null);
    try {
      const response = await fetch("/api/studio/bria/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.imageUrl) throw new Error(result?.error || "No se pudo eliminar el fondo.");
      setGalleryUrls((current) => Array.from(new Set([imageUrl, ...current])).slice(0, 5));
      setCutoutImageUrl(result.imageUrl);
      setSelectedProductBackground("studio");
      setCustomProductBackgroundUrl("");
      setImageUrl(result.imageUrl);
      setCatalogImageUrl("");
      setCatalogApproved(false);
      setCatalogRequired(false);
      setMediaStatus("Fondo eliminado con IA. Ahora puedes elegir un fondo predeterminado o subir uno propio.");
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "No se pudo procesar la fotografía con IA.", ok: false });
    } finally {
      setProcessingImage(false);
    }
  };

  const handleModelChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    setMessage(null);
    setMediaStatus(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadProductModel(formData);
      if (!result.success || !result.url) throw new Error(result.error || "No se pudo subir el modelo 3D.");
      setModel3dUrl(result.url);
      setSourceVideoUrl("");
      setProcessedVideoUrl("");
      setMediaStatus("Modelo 3D GLB cargado. Se mostrará con rotación automática y controles.");
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Error subiendo el modelo 3D.", ok: false });
    } finally {
      setUploadingMedia(false);
      input.value = "";
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (uploadingMedia || processingImage) return;

    const validVariants = variants.filter((v) => v.size.trim() && v.color.trim() && Number(v.stock) >= 0);
    if (validVariants.length === 0) {
      setMessage({ text: "Agrega al menos una talla con stock.", ok: false });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const result = await createProduct({
        name: productName,
        category,
        description: description.trim() || undefined,
        basePrice: Number(basePrice),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        imageUrl: imageUrl.trim() || "",
        galleryUrls,
        model3dUrl: model3dUrl.trim() || "",
        storeId,
        sku: sku.trim() || undefined,
        variants: validVariants.map((variant) => ({
          size: variant.size.trim(),
          color: variant.color.trim(),
          stock: Number(variant.stock),
        })),
      });

      if (!result.success) throw new Error(result.error || "No se pudo publicar el producto.");
      setMessage({ text: "✅ Zapato publicado en la vitrina en tiempo real.", ok: true });
      resetForm();
      router.refresh();
    } catch (error) {
      setMessage({
        text: error instanceof Error ? error.message : "No se pudo publicar el producto.",
        ok: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const previewImageUrl = (catalogImageUrl || imageUrl).trim() || localObjectUrl || "/placeholder-shoe.svg";
  const parsedBasePrice = Number(basePrice) > 0 ? Number(basePrice) : 249900;
  const parsedDiscount =
    discountPrice && Number(discountPrice) > 0 && Number(discountPrice) < parsedBasePrice
      ? Number(discountPrice)
      : null;

  const totalDraftStock = variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock) || 0), 0);

  const previewProduct: Product = useMemo(
    () => ({
      id: "preview-card",
      name: productName.trim() || "Orígenes Barrio 01",
      description: description.trim() || "Diseño urbano de alta comodidad para tu día a día.",
      basePrice: parsedBasePrice,
      discountPrice: parsedDiscount,
      isSpecial: Boolean(parsedDiscount),
      salesCount: 0,
      category,
      active: true,
      imageUrl: previewImageUrl,
      galleryUrls,
      model3dUrl: model3dUrl.trim() || null,
      variants: variants
        .filter((v) => v.size.trim() && v.color.trim())
        .map((v, idx) => ({
          id: `preview-${idx}-${v.size}-${v.color}`,
          productId: "preview-card",
          storeId: storeId || "preview-store",
          size: v.size.trim(),
          color: v.color.trim(),
          stock: Math.max(0, Number(v.stock) || 0),
        })),
    }),
    [productName, category, description, parsedBasePrice, parsedDiscount, previewImageUrl, galleryUrls, model3dUrl, variants, storeId],
  );

  return (
    <div className="space-y-6">
      {/* PESTAÑAS DE NAVEGACIÓN: MODO INDIVIDUAL VS IMPORTACIÓN POR LOTE */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditorTab("single")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase transition-all active:scale-95 cursor-pointer touch-manipulation ${
              editorTab === "single"
                ? "bg-[#cca758] text-slate-950 shadow-[0_0_16px_rgba(182,242,58,0.25)]"
                : "border border-slate-800 bg-[#090e1a] text-slate-400 hover:text-white"
            }`}
          >
            <Camera size={16} /> Publicar 1 a 1 (Cámara / Formulario)
          </button>

          <button
            type="button"
            onClick={() => setEditorTab("bulk")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black uppercase transition-all active:scale-95 cursor-pointer touch-manipulation ${
              editorTab === "bulk"
                ? "bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.25)]"
                : "border border-slate-800 bg-[#090e1a] text-slate-400 hover:text-white"
            }`}
          >
            <FileSpreadsheet size={16} /> Importar por Lote (CSV / Excel / Texto)
          </button>
        </div>
      </div>

      {editorTab === "bulk" ? (
        <div className="rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-5 shadow-2xl space-y-6 sm:p-7">
          <div>
            <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-400/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300">
              Migración Masiva de Inventario
            </span>
            <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white">
              Carga por Lote desde Excel / CSV o Texto
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Migra de tu sistema anterior sin pensarlo: pega las líneas formateadas o sube tu archivo CSV/Excel exportado.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-400/40 bg-[#090e1a] p-6 text-center transition hover:border-cyan-400">
              <Upload className="mb-2 text-cyan-300" size={32} />
              <span className="text-sm font-black uppercase text-white">Sube tu archivo .CSV o .TXT</span>
              <span className="mt-1 text-[11px] text-slate-400">Exportado desde Excel o tu sistema anterior</span>
              <input type="file" accept=".csv,.txt,.tsv" onChange={handleBulkFileUpload} className="sr-only" />
            </label>

            <div className="space-y-2">
              <label className="text-xs font-black uppercase text-cyan-300">O pega el texto formateado (Nombre | Precio | Color | Tallas)</label>
              <textarea
                value={bulkText}
                onChange={(e) => handleBulkTextChange(e.target.value)}
                rows={5}
                placeholder={`Ejemplo:\nNike Air Max 90 | 249900 | Negro | 38:3,39:5,40:4,41:2\nAdidas Samba OG | 229900 | Blanco | 37:2,38:4,39:3\nPuma Suede Classic | 199900 | Rojo | 38:2,39:2`}
                className="w-full rounded-2xl border border-slate-700 bg-[#090e1a] p-3 font-mono text-xs text-white placeholder:text-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {bulkItems.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-cyan-400/30 bg-[#090e1a] p-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-black uppercase text-cyan-300 flex items-center gap-2">
                  <FileText size={16} /> Previsualización del Lote ({bulkItems.length} Productos)
                </span>
                <span className="text-xs font-bold text-slate-400">
                  Total pares: {bulkItems.reduce((sum, item) => sum + item.sizes.reduce((s, sz) => s + sz.stock, 0), 0)}
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {bulkItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-900/90 p-3 text-xs">
                    <div>
                      <p className="font-black text-white">{item.name}</p>
                      <p className="text-[10px] text-slate-400">Color: {item.color} · Tallas: {item.sizes.map((s) => `${s.size} (${s.stock})`).join(", ")}</p>
                    </div>
                    <span className="font-black text-[#cca758]">${item.basePrice.toLocaleString("es-CO")}</span>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                disabled={bulkLoading}
                onClick={handleImportBulk}
                className="w-full rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 py-4 text-xs font-black uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105"
              >
                {bulkLoading ? "Importando lote..." : `⚡ IMPORTAR TODO EL LOTE (${bulkItems.length} PRODUCTOS)`}
              </Button>
            </div>
          )}

          {message && (
            <p
              role="status"
              className={`rounded-xl border px-4 py-3 text-sm font-bold ${
                message.ok
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                  : "border-rose-500/40 bg-rose-500/15 text-rose-200"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 rounded-[1.75rem] border border-slate-800 bg-[#0e1525] p-4 shadow-2xl sm:rounded-[2rem] sm:p-7 xl:grid-cols-[1.15fr_0.85fr] xl:gap-10">
        <div className="space-y-5">
          <div>
            <span className="inline-block rounded-full border border-[#cca758]/30 bg-[#cca758]/15 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-[#cca758]">
              Publicación Rápida · Sin URLs
            </span>
            <h2 className="mt-2 font-['Space_Grotesk'] text-2xl font-black uppercase tracking-tight text-white">
              Subir nuevo modelo
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              1. Toma la foto o sube un video corto · 2. Pon nombre y precio · 3. Publica al instante.
            </p>
          </div>

          {/* PLANTILLAS RÁPIDAS EN 1 TOQUE PARA MIGRACIÓN ACELERADA */}
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                <Sparkles size={14} /> Plantillas Rápidas (Carga en 1 toque)
              </span>
              <span className="text-[10px] font-semibold text-emerald-200/80">Llena datos + serie 37–43 en 0.1s</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyQuickPreset(preset)}
                  className="rounded-xl border border-emerald-400/40 bg-slate-900/90 px-3 py-1.5 text-xs font-black uppercase text-emerald-300 transition-all hover:bg-emerald-400 hover:text-slate-950 active:scale-95 shadow-sm"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* PASO 1: FOTO O VIDEO DIRECTO DESDE CÁMARA O GALERÍA */}
          <div className="space-y-2">
            <span className="field-label mb-0 flex items-center gap-2 text-[#cca758]">
              1. Foto o video corto del zapato (Cámara o Galería)
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2 rounded-2xl border border-[#cca758]/40 bg-[#090e1a] p-3 text-center">
                <Camera className="mx-auto text-[#cca758]" size={28} />
                <span className="block text-sm font-black uppercase text-white">Foto del par</span>
                <Button type="button" onClick={() => openCamera("photo")} disabled={uploadingMedia} className="w-full">Abrir cámara</Button>
                <label className="block cursor-pointer text-xs font-bold text-slate-300 underline">Elegir foto<input type="file" accept="image/*" onChange={handleMediaChange} disabled={uploadingMedia} className="sr-only" /></label>
              </div>
              <div className="space-y-2 rounded-2xl border border-cyan-400/40 bg-[#090e1a] p-3 text-center">
                <Video className="mx-auto text-cyan-300" size={28} />
                <span className="block text-sm font-black uppercase text-white">Video giro 360°</span>
                <Button type="button" onClick={() => openCamera("video")} disabled={uploadingMedia} className="w-full">Abrir cámara</Button>
                <label className="block cursor-pointer text-xs font-bold text-slate-300 underline">Elegir video<input type="file" accept="video/*" onChange={handleMediaChange} disabled={uploadingMedia} className="sr-only" /></label>
              </div>
            </div>
            <div className="rounded-xl border border-cyan-400/25 bg-[#090e1a] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-black uppercase text-cyan-200">Más fotografías del zapato</p>
                  <p className="mt-1 text-[11px] text-slate-400">Agrega hasta cinco vistas: lateral, suela, parte trasera y detalles.</p>
                </div>
                <label className="cursor-pointer rounded-lg border border-cyan-400/40 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/10">
                  Agregar vistas
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleGalleryChange} disabled={uploadingMedia} className="sr-only" />
                </label>
              </div>
              {galleryUrls.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {galleryUrls.map((url, index) => (
                    <div key={url} className="relative">
                      <NextImage src={url} alt={`Vista adicional ${index + 1}`} width={120} height={120} unoptimized className="aspect-square w-full rounded-lg bg-slate-900 object-contain" />
                      <button type="button" onClick={() => removeGalleryImage(url)} aria-label={`Eliminar vista ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-black/80 p-1 text-rose-300">
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {imageUrl && (
              <div className="rounded-xl border border-violet-400/25 bg-violet-400/5 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black uppercase text-violet-200">Eliminar fondo con IA</p>
                    <p className="mt-1 text-[11px] text-slate-300">Procesa la foto principal con Bria RMBG 3.0. Puede consumir créditos de tu cuenta.</p>
                  </div>
                  <Button type="button" onClick={processImageWithBria} disabled={processingImage || uploadingMedia} className="shrink-0">
                    {processingImage ? <><Loader2 className="mr-2 animate-spin" size={15} /> Procesando</> : "Quitar fondo"}
                  </Button>
                </div>
              </div>
            )}
            {cutoutImageUrl && (
              <section className="space-y-3 rounded-2xl border border-emerald-400/30 bg-emerald-400/5 p-3">
                <div>
                  <p className="text-xs font-black uppercase text-emerald-200">Fondos para tus productos</p>
                  <p className="mt-1 text-[11px] text-slate-300">Elige un escenario listo o carga una imagen propia. La foto original se conserva en la galería.</p>
                </div>
                {(["professional", "kids"] as const).map((group) => (
                  <div key={group} className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-300">{group === "professional" ? "Fondos profesionales" : "Fondos infantiles"}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {PRODUCT_BACKGROUND_PRESETS.filter((preset) => preset.group === group).map((preset) => (
                        <button key={preset.id} type="button" onClick={() => { setSelectedProductBackground(preset.id); setCustomProductBackgroundUrl(""); }} aria-pressed={selectedProductBackground === preset.id && !customProductBackgroundUrl} className={`rounded-xl border p-2 text-left transition ${selectedProductBackground === preset.id && !customProductBackgroundUrl ? "border-[#cca758] ring-2 ring-[#cca758]/25" : "border-slate-700"}`}>
                          <span className="mb-2 block h-14 rounded-lg bg-cover bg-center" style={{ backgroundImage: `url("${preset.src}")` }} />
                          <span className="block text-[10px] font-bold text-slate-100">{preset.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-cyan-400/50 bg-cyan-400/5 px-3 py-3 text-xs font-bold text-cyan-200 hover:bg-cyan-400/10">
                  {customProductBackgroundUrl ? "Cambiar mi fondo personalizado" : "Subir mi propio fondo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCustomProductBackground} disabled={uploadingMedia || processingImage} className="sr-only" />
                </label>
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-cover bg-center" style={{ backgroundImage: `url("${customProductBackgroundUrl || (PRODUCT_BACKGROUND_PRESETS.find((item) => item.id === selectedProductBackground) ?? PRODUCT_BACKGROUND_PRESETS[1]).src}")` }}>
                  <NextImage src={cutoutImageUrl} alt="Vista previa del zapato sin fondo" width={640} height={480} unoptimized className="mx-auto h-48 w-full object-contain p-3" />
                </div>
                <Button type="button" onClick={applyProductBackground} disabled={uploadingMedia || processingImage} className="w-full">
                  {uploadingMedia ? "Aplicando fondo..." : "Aplicar fondo y guardar fotografía"}
                </Button>
              </section>
            )}
            {uploadingMedia && (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-[#090e1a] p-3 text-xs font-bold text-[#cca758]">
                <Loader2 className="animate-spin" size={18} />
                Subiendo y optimizando archivo...
              </div>
            )}
            <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-[11px] leading-relaxed text-slate-300">
              <p className="mb-1 font-black uppercase text-cyan-200">Cómo grabar el giro desde el celular</p>
              <ol className="list-inside list-decimal space-y-1">
                <li>Usa la cámara trasera y graba un solo zapato; la foto principal puede mostrar el par completo.</li>
                <li>Deja el celular fijo. Gira el zapato lentamente sobre una base giratoria hasta completar una vuelta.</li>
                <li>Haz una vuelta continua de 10 a 15 segundos, con luz y fondo constantes. No hagas zoom ni muevas la cámara.</li>
                <li>Graba en MP4, 720p o 1080p, y mantén el archivo por debajo de 25 MB.</li>
              </ol>
              <p className="mt-2 text-slate-400">Al subir el video, la aplicación crea una portada automáticamente. Si tomas una foto aparte, esa foto se conserva como portada del producto.</p>
            </div>

            {videoPreviewUrl && (
              <div className="space-y-2 rounded-2xl border border-cyan-400/25 bg-[#090e1a] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wide text-cyan-200">Revisar video y elegir portada</span>
                  <span className="text-[10px] text-slate-400">Fotograma manual</span>
                </div>
                <video ref={videoPreviewRef} src={videoPreviewUrl} controls playsInline preload="metadata" className="max-h-64 w-full rounded-xl bg-black object-contain" />
                <Button type="button" onClick={saveCurrentVideoFrame} disabled={uploadingMedia} className="w-full">Usar fotograma actual como portada</Button>
                <p className="text-[11px] leading-relaxed text-slate-400">Reproduce el video, pausa cuando el zapato se vea mejor y guarda ese fotograma. La portada se conserva separada del video.</p>
              </div>
            )}
            {sourceVideoUrl && (
              <div className="space-y-3 rounded-2xl border border-violet-400/30 bg-violet-400/5 p-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-wide text-violet-200">Studio AI · Fondo del producto</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-300">Elimina el fondo y conserva transparencia en WebM, o sube una imagen para componer un escenario comercial. El video original se mantiene intacto.</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Button type="button" onClick={() => processVideoWithBria("remove")} disabled={processingVideo || uploadingMedia} className="w-full">Eliminar fondo</Button>
                  <label className="flex cursor-pointer items-center justify-center rounded-xl border border-violet-300/30 bg-violet-300/10 px-3 py-2 text-center text-xs font-bold text-violet-100 hover:bg-violet-300/20">{backgroundImageUrl ? "Cambiar fondo" : "Subir fondo comercial"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleBackgroundChange} disabled={processingVideo || uploadingMedia} className="sr-only" /></label>
                </div>
                {backgroundImageUrl && <div className="flex items-center gap-3 rounded-xl bg-black/20 p-2"><NextImage src={backgroundImageUrl} alt="Fondo comercial seleccionado" width={80} height={56} unoptimized className="h-14 w-20 rounded-lg object-cover" /><div className="min-w-0 flex-1 text-xs text-slate-300">Fondo listo para aplicar al video.</div><Button type="button" onClick={() => processVideoWithBria("replace")} disabled={processingVideo || uploadingMedia} className="shrink-0">Aplicar fondo</Button></div>}
                {processingVideo && <div className="flex items-center gap-2 rounded-xl bg-black/30 p-3 text-xs text-violet-100"><Loader2 className="animate-spin" size={16}/>{processingMessage}</div>}
                {processedVideoUrl && <div className="space-y-2 rounded-xl border border-emerald-400/25 bg-black/20 p-3"><p className="text-xs font-bold text-emerald-200">Resultado IA listo para revisar</p><video src={processedVideoUrl} controls playsInline className="max-h-64 w-full rounded-lg bg-[#111] object-contain"/><div className="grid grid-cols-2 gap-2"><Button type="button" onClick={() => { setModel3dUrl(processedVideoUrl); setMediaStatus("Video procesado seleccionado para la ficha del producto."); }} className="w-full">Usar resultado</Button><Button type="button" variant="outline" onClick={() => { setModel3dUrl(sourceVideoUrl); setMediaStatus("Video original restaurado en la ficha."); }} className="w-full">Usar original</Button></div></div>}
                <p className="text-[10px] text-slate-400">Límite del proveedor: 60 segundos por video. El procesamiento requiere BRIA_API_TOKEN en el servidor.</p>
              </div>
            )}
            {processingCatalog && <div className="flex items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-400/10 p-3 text-xs font-bold text-violet-200"><Loader2 className="animate-spin" size={16} /> Generando fotografía comercial con IA. No cierres esta pantalla.</div>}
            {catalogRequired && imageUrl && !catalogImageUrl && !processingCatalog && <Button type="button" onClick={() => generateCatalogImage(imageUrl)} className="w-full">Reintentar generación de imagen comercial</Button>}
            {catalogImageUrl && <div className="space-y-2 rounded-xl border border-lime-400/30 bg-lime-400/5 p-3"><p className="text-xs font-black uppercase text-lime-200">Resultado de catálogo · 2000 × 2000</p><div className="grid grid-cols-2 gap-2"><div className="space-y-1"><p className="text-[10px] font-bold uppercase text-slate-400">Original</p><NextImage src={imageUrl} alt="Fotografía original del producto" width={500} height={500} unoptimized className="h-40 w-full rounded-lg bg-white object-contain" /></div><div className="space-y-1"><p className="text-[10px] font-bold uppercase text-lime-200">Catálogo IA</p><NextImage src={catalogImageUrl} alt="Fotografía comercial generada para el producto" width={500} height={500} unoptimized className="h-40 w-full rounded-lg bg-white object-contain" /></div></div><p className="text-[11px] text-slate-300">Compara el resultado con la foto original. La tarjeta de la derecha utiliza esta imagen.</p><Button type="button" disabled={catalogApproved || processingCatalog} onClick={() => { setCatalogApproved(true); setMediaStatus("Imagen de catálogo aprobada. Ya puedes publicar la tarjeta."); }} className="w-full">{catalogApproved ? "Imagen de catálogo aprobada" : "Aprobar imagen y usar en la tarjeta"}</Button></div>}
            {mediaStatus && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-400" />
                <span>{mediaStatus}</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-cyan-400/25 bg-[#090e1a] p-4">
            <label className="field-label mb-2 flex items-center gap-2 text-cyan-300">
              Modelo 3D real (opcional · archivo .glb)
            </label>
            <input
              type="file"
              accept=".glb,model/gltf-binary"
              onChange={handleModelChange}
              disabled={uploadingMedia}
              className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-cyan-400/15 file:px-3 file:py-2 file:font-bold file:text-cyan-300 hover:file:bg-cyan-400/25 disabled:opacity-50"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Sube un modelo GLB para que el cliente pueda girar el artículo en 3D. Si no tienes el archivo, publica con foto o video 360°.
            </p>
            {model3dUrl && <p className="mt-2 text-xs font-bold text-emerald-300">{isProductGlbUrl(model3dUrl) ? "Modelo 3D real listo para la previsualización." : isProductVideoUrl(model3dUrl) ? "Video 360° listo para la previsualización." : "Archivo de producto listo para la previsualización."}</p>}
          </div>

          {/* PASO 2: NOMBRE, PRECIO Y COLOR EN 10 SEGUNDOS */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_0.9fr]">
            <label className="block">
              <span className="field-label">2. Nombre del modelo</span>
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Ej. Orígenes Air Blanco"
                required
                className="field-input"
              />
            </label>
            <label className="block">
              <span className="field-label">Precio (COP)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="249900"
                required
                className="field-input"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Color principal</span>
              <input
                value={mainColor}
                onChange={(e) => handleMainColorChange(e.target.value)}
                placeholder="Negro / Blanco"
                className="field-input"
              />
            </label>
            <label className="block">
              <span className="field-label">Categoría</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="field-input"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* PASO 3: TALLAS Y CANTIDADES LISTAS */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="field-label mb-0">3. Tallas disponibles y unidades</span>
              <div className="flex flex-wrap items-center gap-2">
                {category === "Calzado" && (
                  <button
                    type="button"
                    onClick={addFullShoeRun}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-black uppercase text-cyan-300 transition hover:bg-cyan-500/20"
                  >
                    <Layers size={12} /> Serie 37–43
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setVariants((v) => [
                      ...v,
                      {
                        size: category === "Camisas" ? "M" : category === "Accesorios" ? "Única" : "43",
                        color: mainColor.trim() || "Negro",
                        stock: "3",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#cca758]/40 bg-[#cca758]/15 px-2.5 py-1 text-[10px] font-black uppercase text-[#cca758] transition hover:bg-[#cca758]/25"
                >
                  <Plus size={12} /> Otra talla
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variants.map((variant, index) => (
                <div
                  key={index}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#090e1a] p-2"
                >
                  <select
                    value={variant.size}
                    onChange={(e) => updateVariant(index, "size", e.target.value)}
                    aria-label="Talla"
                    className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-bold text-white"
                  >
                    {!availableSizes.includes(variant.size) && (
                      <option value={variant.size}>{variant.size}</option>
                    )}
                    {availableSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    max="10000"
                    value={variant.stock}
                    onChange={(e) => updateVariant(index, "stock", e.target.value)}
                    aria-label="Unidades"
                    className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-bold text-[#cca758]"
                  />
                  <button
                    type="button"
                    disabled={variants.length === 1}
                    onClick={() => setVariants((v) => v.filter((_, i) => i !== index))}
                    className="p-1 text-rose-400 transition hover:text-rose-300 disabled:opacity-30"
                    aria-label="Quitar talla"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* OPCIONES AVANZADAS PLEGABLES (NO ESTORBAN) */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#090e1a]/70 p-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-xs font-bold uppercase tracking-wider text-slate-300"
            >
              <span>Opciones avanzadas (oferta, descripción, sede)</span>
              {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAdvanced && (
              <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="field-label">Precio en oferta (opcional)</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={discountPrice}
                      onChange={(e) => setDiscountPrice(e.target.value)}
                      placeholder="219900"
                      className="field-input"
                    />
                  </label>
                  <label className="block">
                    <span className="field-label">SKU (opcional, se genera solo)</span>
                    <input
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      maxLength={80}
                      className="field-input uppercase"
                      placeholder="Automático"
                    />
                  </label>
                </div>

                {canChooseStore && stores.length > 1 && (
                  <label className="block">
                    <span className="field-label">Sede</span>
                    <select
                      value={storeId}
                      onChange={(event) => setStoreId(event.target.value)}
                      className="field-input"
                    >
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {store.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="field-label mb-0">Asistente de descripción (1 toque)</span>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_DESCRIPTIONS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => setDescription(item.text)}
                          className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-300 transition hover:bg-cyan-400 hover:text-slate-950"
                        >
                          + {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Material, suela o detalles del modelo..."
                    className="field-input resize-none"
                  />
                </div>
                <label className="hidden">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    maxLength={1000}
                    placeholder="Material, suela o detalles del modelo..."
                    className="field-input resize-none"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* VISTA PREVIA EXACTA DE LA TARJETA EN VITRINA */}
        <div className="flex flex-col justify-between rounded-[1.5rem] border border-slate-800 bg-[#080d18] p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-[#cca758]">
              <Sparkles size={14} /> Así se verá en la tienda
            </span>
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-300">
              {totalDraftStock} pares
            </span>
          </div>

          <div className="mx-auto w-full max-w-sm">
            <ProductCard product={previewProduct} previewMode />
          </div>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            Tarjeta idéntica a la vitrina pública de clientes.
          </p>
        </div>
      </div>

      {cameraOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" role="dialog" aria-modal="true" aria-label="Captura de producto">
          <div className="w-full max-w-xl space-y-3 rounded-2xl border border-slate-700 bg-[#0e1525] p-4">
            <div className="flex items-center justify-between"><h3 className="font-bold text-white">{cameraMode === "photo" ? "Tomar foto" : "Grabar giro 360°"}</h3><button type="button" onClick={closeCamera} className="text-sm text-slate-300">Cerrar</button></div>
            <div className="relative overflow-hidden rounded-xl bg-black"><video ref={videoRef} autoPlay muted playsInline className="max-h-[65vh] w-full object-contain" /><div className="pointer-events-none absolute inset-[12%] rounded-2xl border border-dashed border-lime-300/80"><span className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-[10px] font-bold text-lime-200">Mantén el zapato dentro del marco</span><span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-[10px] text-white">Gira el zapato; no muevas el celular</span></div></div>
            {cameraMode === "photo" ? <Button type="button" onClick={capturePhoto} className="w-full">Capturar foto</Button> : <Button type="button" onClick={recording ? stopRecording : startRecording} className="w-full">{recording ? "Detener y usar video" : "Iniciar grabación"}</Button>}
            {cameraMode === "video" && <p className="text-center text-xs text-slate-400">La grabación directa usa MP4 o WebM según lo que admita el navegador. También puedes seleccionar un video desde la galería.</p>}
          </div>
        </div>
      )}

      {message && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-bold ${
            message.ok
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/15 text-rose-200"
          }`}
        >
          {message.text}
        </p>
      )}

      <Button
        type="submit"
        disabled={loading || uploadingMedia || processingImage || !storeId || stores.length === 0}
        className="w-full rounded-2xl bg-gradient-to-r from-[#cca758] to-emerald-400 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-[0_8px_28px_rgba(16,185,129,0.25)] transition hover:brightness-105 disabled:opacity-40"
      >
        {loading ? "Publicando en la tienda..." : "⚡ Publicar modelo ahora"}
      </Button>
    </form>
  )}
</div>
);
};


