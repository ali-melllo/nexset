import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/spots", "/games", "/explore", "/events", "/learn"].map((p) => ({ url: `https://nexset.vercel.app${p}` })); }
