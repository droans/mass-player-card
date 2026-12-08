import {
  getImageWSServiceResponse,
  getImageWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_image";
import { MediaTypes } from "mass-queue-types/packages/music_assistant/types";
import { DarkModeThumbnails, LightModeThumbnails } from "../const/common";
import { Thumbnail } from "../const/enums";
import { Icons } from "../const/icons";
import { getSearchMediaButtons } from "../const/media-browser";
import { UIServicesHass } from "../const/types";
import { generateProxiedImageURLForMedia } from "./url";

interface getImageURLWithFallbackParameters {
  hass: UIServicesHass;
  mediaUri: string;
  mediaImage: string;
  configEntryId: string;
  token: string;
  fallbackThumbnail: Thumbnail;
}

export interface ImageURLWithFallbacks {
  imageUrl: string;
  fallbackUrl: string;
  fallbackThumbnail: string;
}

export function getImageURLWithFallbacks(
  options: getImageURLWithFallbackParameters,
): ImageURLWithFallbacks {
  const thumbnail = getThumbnail(options.hass, options.fallbackThumbnail);
  const proxyUrl = generateProxiedImageURLForMedia({
    configEntryId: options.configEntryId,
    token: options.token,
    mediaUri: options.mediaUri,
  });
  return {
    imageUrl: options.mediaImage,
    fallbackUrl: proxyUrl,
    fallbackThumbnail: thumbnail,
  };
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
export function getMediaTypeSvg(
  mediaType: MediaTypes,
  icons: Icons,
  hass: UIServicesHass,
) {
  const data = getSearchMediaButtons(icons, hass);
  const result = data.find((item) => {
    return (item.option as MediaTypes) == mediaType;
  });
  return result?.icon ?? Thumbnail.CLEFT;
}

async function getMediaImage(
  hass: UIServicesHass,
  mediaUri: string,
  entityIdOrConfigEntryId: string,
  forceDownload = false,
  fallbackThumbnail: Thumbnail = Thumbnail.DISC,
) {
  const _entityConfigEntryData = entityIdOrConfigEntryId.startsWith(
    `media_player.`,
  )
    ? { entity_id: entityIdOrConfigEntryId }
    : { config_entry_id: entityIdOrConfigEntryId };
  const data: getImageWSServiceSchema = {
    type: "mass_queue/get_image",
    media_uri: mediaUri,
    force_download: forceDownload,
    ..._entityConfigEntryData,
  };
  const resp = await hass.callWS<getImageWSServiceResponse>(data);
  if (resp.status) {
    return resp.image;
  }
  return getThumbnail(hass, fallbackThumbnail);
}

export function getTrackFallbackImg(
  hass: UIServicesHass,
  currentURL: string,
  defaultImgURL: string,
  fallbackImg?: string,
  thumbnail: Thumbnail = Thumbnail.CLEFT,
): string {
  const thumb = getThumbnail(hass, thumbnail);
  const fallback = fallbackImg?.length ? fallbackImg : thumb;
  const defaultImg = defaultImgURL.length > 0 ? defaultImgURL : fallback;
  if (currentURL == "" || currentURL == document.location.href) {
    return defaultImg;
  }
  if (currentURL == defaultImg) {
    return fallback;
  }
  if (currentURL == fallbackImg) {
    return thumb;
  }
  return defaultImg;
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
