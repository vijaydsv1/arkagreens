import { useEffect, useState } from "react";
import { fetchSiteImages, mediaUrl } from "@/lib/api";

/**
 * Photos the admin has uploaded for named spots on the site. Until they load
 * (or if the API is unreachable) every spot falls back to the image bundled
 * with the frontend, so the site never shows a broken picture.
 */
export function useSiteImages() {
  const [images, setImages] = useState<Record<string, string>>({});

  useEffect(() => {
    let live = true;
    fetchSiteImages()
      .then((data) => live && setImages(data))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (key: string, fallback: string) => (images[key] ? mediaUrl(images[key]) : fallback);
}
