import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getProductModel3dUrl,
  isProductGlbUrl,
  isProductImageFile,
  isProductVideoFile,
  isProductVideoUrl,
} from "../src/lib/product-media.ts";

test("detects MP4 uploads when the browser reports a generic MIME type", () => {
  assert.equal(isProductVideoFile({ name: "giro-360.MP4", type: "application/octet-stream" }), true);
});

test("detects video MIME types even when the filename has no extension", () => {
  assert.equal(isProductVideoFile({ name: "recording", type: "video/mp4" }), true);
});

test("does not classify videos as product images", () => {
  assert.equal(isProductImageFile({ name: "giro-360.mp4", type: "application/octet-stream" }), false);
  assert.equal(isProductImageFile({ name: "poster.webp", type: "image/webp" }), true);
});

test("detects video and GLB storage URLs with query strings", () => {
  assert.equal(isProductVideoUrl("https://storage.example.com/videos/shoe.mp4?token=abc"), true);
  assert.equal(isProductGlbUrl("https://storage.example.com/models/shoe.glb?token=abc"), true);
  assert.equal(isProductVideoUrl("https://storage.example.com/products/shoe.webp"), false);
});

test("keeps valid public media URLs and rejects local object URLs for saved products", () => {
  assert.equal(getProductModel3dUrl("https://storage.example.com/videos/shoe.mp4"), "https://storage.example.com/videos/shoe.mp4");
  assert.equal(getProductModel3dUrl("blob:https://store.example/123"), null);
});
