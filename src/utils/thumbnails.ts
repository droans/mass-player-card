import {
  DarkModeThumbnails,
  ImageSizeNumeric,
  LightModeThumbnails,
} from "../const/common";
import { Thumbnail } from "../const/enums";
import { UIServicesHass } from "../const/types";
import { generateProxiedImageURLForMedia } from "./url";

interface getImageURLWithFallbackParameters {
  hass: UIServicesHass | undefined;
  mediaUri: string;
  mediaImage: string;
  configEntryId: string | undefined;
  token: string | undefined;
  fallbackThumbnail: Thumbnail;
  imageSize?: ImageSizeNumeric;
}

export interface ImageURLWithFallbacks {
  imageUrl: string;
  fallbackUrl?: string;
  fallbackThumbnail: string;
}

export function getImageURLWithFallbacks(
  options: getImageURLWithFallbackParameters,
): ImageURLWithFallbacks {
  const thumbnail = getThumbnail(options.hass, options.fallbackThumbnail);
  const result: ImageURLWithFallbacks = {
    imageUrl: options.mediaImage,
    fallbackThumbnail: thumbnail,
  };
  if (options.hass && options.configEntryId && options.token) {
    const proxyUrl = generateProxiedImageURLForMedia({
      configEntryId: options.configEntryId,
      token: options.token,
      mediaUri: options.mediaUri,
      imageSize: options.imageSize,
    });
    result.fallbackUrl = proxyUrl;
  }

  return result;
}

export function getThumbnail(
  hass: UIServicesHass | undefined,
  thumbnail: Thumbnail,
): string {
  if (!hass) {
    return LightModeThumbnails[thumbnail];
  }
  if (hass.themes.darkMode) {
    return DarkModeThumbnails[thumbnail];
  }
  return LightModeThumbnails[thumbnail];
}

export function handleImageFallback(
  images: (string | undefined | null)[],
): (event_: Event | string) => void {
  let fallbackIndex = 0;
  const filteredImages = images.filter((img) => {
    // set min length in case non-imgs come through.
    return (img?.length ?? 0) > 10;
  }) as string[];
  function onErrorFallback(event: Event | string) {
    const event_ = event as Event;
    const target = event_.target as HTMLImageElement;
    if (fallbackIndex >= filteredImages.length) {
      return;
    }
    const fallbackImg = filteredImages[fallbackIndex];
    target.src = fallbackImg;
    fallbackIndex++;
  }
  return onErrorFallback;
}
