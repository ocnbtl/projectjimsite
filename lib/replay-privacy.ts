import publicValues from "@/content/replay-public-values.json";

// Exact reviewed public values, never values learned from a visitor's DOM.
// Unknown/dynamic text and attributes remain masked before serialization.
const publicText = new Set(publicValues.text);
const publicAttributes = new Set(publicValues.attributes.map(([name, value]) => `${name}\0${value}`));
export function maskReplayText(text: string) {
  return publicText.has(text.trim()) ? text : text.replace(/\S/g, "*");
}
const publicOrigin = "https://masonrycolorcorrections.com";
// Derive only the already reviewed project and brand assets. A Vercel release
// changes optimizer suffixes. Never copy those parameters into the recording.
const replayImages = new Set(publicValues.attributes.flatMap(([name, src]) => {
  if (name !== "src" || !src.startsWith("/_next/image?")) return [];
  const asset = new URL(src, publicOrigin).searchParams.get("url");
  return asset && /^\/images\/(?:brand|education|projects\/aligned)\/[a-z0-9-]+\.(?:png|webp)$/.test(asset) ? [asset] : [];
}));

function publicReplayAsset(name: string, value: string) {
  const path = value.startsWith(publicOrigin + "/") ? value.slice(publicOrigin.length) : value;
  if (name === "href" && /^\/_next\/static\/(?:immutable\/)?chunks\/[a-z0-9_-]{13}\.css$/.test(path)) {
    return publicOrigin + path;
  }
  if (name === "src" && /^\/_next\/image\?url=%2Fimages%2F[a-z0-9%F.-]+&w=3840&q=75(?:&dpl=dpl_[a-zA-Z0-9]{28})?$/.test(path)) {
    const asset = new URL(path, publicOrigin).searchParams.get("url");
    if (asset && replayImages.has(asset) && path.startsWith("/_next/image?url=" + encodeURIComponent(asset) + "&")) {
      return publicOrigin + asset;
    }
  }
  return "";
}

export function maskReplayAttribute(name: string, value: string) {
  if (name === "href" || name === "src") {
    const asset = publicReplayAsset(name, value);
    if (asset) return asset;
    if (name === "src" && value.includes("/_next/image?")) return "";
  }
  if (name === "src" && /^\/_next\/static\/[a-zA-Z0-9_./-]+\.(?:woff2?|png|svg)$/.test(value)) return value;
  if (["value", "placeholder", "srcdoc", "data", "rr_dataURL"].includes(name)) return "";
  return publicAttributes.has(`${name}\0${value}`) ? value : "";
}
