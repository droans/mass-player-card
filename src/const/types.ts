import { HomeAssistant, Themes } from "custom-card-helpers";
import {
  HassEntity,
  HassEntityAttributeBase,
} from "home-assistant-js-websocket";
import {
  getRecommendationsServiceResponse,
  recommendationItem,
  recommendationItems,
  recommendationSection,
} from "mass-queue-types/packages/mass_queue/actions/get_recommendations";
import {
  getQueuePartialServiceResponse,
  getQueueServiceResponse,
  getQueueServiceSchema,
} from "mass-queue-types/packages/music_assistant/actions/get_queue";

import { queueItem } from "mass-queue-types/packages/mass_queue/actions/get_queue_items";
import {
  MediaItem,
  QueueItemSchema,
} from "mass-queue-types/packages/music_assistant/types";
import { QueueConfig } from "../config/player-queue";
import { ImageURLWithFallbacks } from "../utils/thumbnails";
import { MediaTypes, RepeatMode, Thumbnail } from "./enums";

export interface ExtendedHass extends Omit<HomeAssistant, "states"> {
  entities: ExtendedEntitiesBase;
  states: ExtendedHassEntities;
  themes: ExtendedThemes;
  /** Added in Home Assistant 2026.4 with this signature. */
  formatEntityName?: (
    stateObject: HassEntity,
    name?: EntityName,
  ) => string | undefined;
}

/**
 * One part of a structured name, mirroring `EntityNameItem` in the Home
 * Assistant frontend. A name is resolved against the entity's registry context,
 * so it can be composed from the device, area or floor name.
 */
export type EntityNameItem =
  | { type: "entity" | "device" | "area" | "floor" }
  | { type: "text"; text: string };

export type EntityName = string | EntityNameItem | EntityNameItem[];

interface ExtendedEntityBase {
  entity_id: string;
  device_id: string;
}
type ExtendedEntitiesBase = Record<string, ExtendedEntityBase>;

export interface ExtendedHassEntity extends HassEntity {
  attributes: ExtendedHassEntityAttributes;
}
export type ExtendedHassEntities = Record<
  string,
  ExtendedHassEntity | undefined
>;

interface ExtendedHassEntityAttributes extends HassEntityAttributeBase {
  app_id?: string;
  active_queue?: string;
  entity_picture?: string;
  entity_picture_local?: string;
  group_members?: string[];
  is_volume_muted?: boolean;
  mass_player_type?: string;
  media_album_name?: string;
  media_artist?: string;
  media_title?: string;
  media_content_id?: string;
  media_content_type?: string;
  media_duration?: number;
  media_position?: number;
  repeat?: RepeatMode;
  shuffle?: boolean;
  volume_level?: number;
  supported_features: number;
}

export interface ExtendedThemes extends Themes {
  darkMode: boolean;
  default_dark_theme: string;
  theme: string;
}

export interface FavoriteItems {
  albums: MediaBrowserItem[];
  artists: MediaBrowserItem[];
  audiobooks: MediaBrowserItem[];
  playlists: MediaBrowserItem[];
  podcasts: MediaBrowserItem[];
  radios: MediaBrowserItem[];
  tracks: MediaBrowserItem[];
}

export interface ListImageData {
  url: string;
  fallback: string;
}

export interface ListItemData {
  option: string;
  icon: string;
  image?: ListImageData;
  title: string;
  subtitle?: string;
  disabled?: boolean;
}
export type ListItems = ListItemData[];

export type MassGetQueueServiceDataSchema = getQueueServiceSchema;

export type MassGetQueueServiceResponseSchema = getQueueServiceResponse;

export interface MediaBrowserItem {
  name: string;
  media_content_id: string;
  media_content_type: MediaTypes;
  image: string;
}

export interface MediaRecommendationSection {
  title: string;
  items: MediaCardItem[];
}

export interface newMediaBrowserItemsConfig {
  favorites: mediaBrowserSectionConfig;
  recents: mediaBrowserSectionConfig;
  recommendations: mediaBrowserSectionConfig;
  custom: customSectionConfig[];
  search: mediaBrowserSectionConfig;
}
export interface MediaBrowserItemsConfig {
  main: MediaCardItem[];
  [str: string]: MediaCardItem[];
}

export interface mediaBrowserSectionConfig {
  main: MediaCardItem[];
  [str: string]: MediaCardItem[];
}

export interface customSectionConfig {
  name: string;
  mediaType: MediaTypes;
  cards: MediaCardItem[];
}

export type mediaBrowserSectionSubtypes =
  "favorites" | "recents" | "recommendations";

export type mediaCardData = mediaCardEnqueueType | mediaCardSectionData;

export type mediaCardEnqueueType =
  | mediaCardCollectionType
  | mediaCardItemData
  | mediaCardServiceData
  | mediaCardRecommendationData;

export type mediaCardCollectionType =
  | mediaCardPlaylistData
  | mediaCardAlbumData
  | mediaCardArtistData
  | mediaCardPodcastData
  | mediaCardTracksData;

export interface mediaCardItemData {
  type: "item";
  media_content_id: string;
  media_content_type: string;
}

export interface mediaCardServiceData {
  type: "service";
  media_content_id: string;
  media_content_type: string;
  service?: string;
  media_artist?: string;
}
export interface mediaCardRecommendationData {
  type: "service";
  media_content_id: string;
  media_content_type: string;
}

export interface mediaCardSectionData {
  type: "section";
  subtype: mediaBrowserSectionSubtypes;
  section: string;
}

export interface mediaCardCollectionData {
  media_content_id: string;
  media_image: string;
  media_title: string;
  media_artist?: string;
}

export interface mediaCardPlaylistData extends mediaCardCollectionData {
  type: "playlist";
}

export interface mediaCardAlbumData extends mediaCardCollectionData {
  type: "album";
  media_artist: string;
}

export interface mediaCardTracksData extends mediaCardCollectionData {
  type: "tracks";
  dynamic?: boolean;
}

export interface mediaCardArtistData extends mediaCardCollectionData {
  type: "artist";
}

export interface mediaCardPodcastData extends mediaCardCollectionData {
  type: "podcast";
}
export interface mediaPlaylistCard extends Omit<MediaCardItem, "data"> {
  data: mediaCardPlaylistData;
}

export interface MediaCardItem {
  title: string;
  thumbnail: string;
  fallback: Thumbnail;
  data: mediaCardData;
}

export type MediaLibraryItem = MediaItem;

// eslint-disable-next-line unicorn/prevent-abbreviations
export type ServiceNoParams = () => void;

export type SubscriptionUnsubscribe = () => Promise<void>;

export interface PlayerData {
  playing: boolean;
  muted: boolean;
  track_title: string;
  track_artist: string;
  track_album: string;
  track_artwork: string;
  shuffle: boolean;
  repeat: RepeatMode;
  player_name: string;
  volume: number;
  favorite: boolean;
}
export interface OptionalPlayerData {
  playing?: boolean;
  muted?: boolean;
  track_title?: string;
  track_artist?: string;
  track_album?: string;
  track_artwork?: string;
  shuffle?: boolean;
  repeat?: RepeatMode;
  player_name?: string;
  volume?: number;
  favorite?: boolean;
}

export interface PlaylistDialogItem {
  image: ImageURLWithFallbacks;
  name: string;
  uri: string;
}

export interface QueueItem extends Omit<queueItem, "playing"> {
  playing?: boolean;
  show_action_buttons: boolean;
  show_artist_name: boolean;
  show_move_up_next: boolean;
}

export type QueueItems = QueueItem[];

export interface QueueSection {
  active_player_entity: string;
  config: QueueConfig;
  hass: ExtendedHass;
}

export type RecommendationItem = recommendationItem;
export type RecommendationItems = recommendationItems;
export type RecommendationResponse = getRecommendationsServiceResponse;

export type RecommendationSection = recommendationSection;

export interface getQueueResponse extends Omit<
  Omit<getQueuePartialServiceResponse, "current_item">,
  "next_item"
> {
  current_item: QueueItemSchema | null;
  next_item: QueueItemSchema | null;
}

export type MediaImageType =
  | "thumb"
  | "landscape"
  | "fanart"
  | "logo"
  | "clearart"
  | "banner"
  | "cutout"
  | "back"
  | "discart"
  | "other";

export interface MediaItemImage {
  type: MediaImageType;
  path: string;
  provider: string;
  remotely_accessible: boolean;
}

export type UIServicesHass = Pick<
  ExtendedHass,
  | "themes"
  | "language"
  | "locale"
  | "connected"
  | "callService"
  | "callWS"
  | "sendWS"
  | "formatEntityName"
  | "config"
>;

export type PlayersHass = Pick<ExtendedHass, "states" | "connected">;

interface MediaItemLinkType {
  type: string;
  url: string;
}
interface MediaItemChapter {
  position: number;
  name: string;
  start: number;
  end: number | null;
}

export interface MediaItemMetadata {
  description: string | null;
  review: string | null;
  explicit: boolean | null;
  images: MediaItemImage[] | null;
  grouping: string | null;
  genres: string[] | null;
  mood: string | null;
  style: string | null;
  copyright: string | null;
  lyrics: string | null;
  lrc_lyrics: string | null;
  label: string | null;
  links: MediaItemLinkType[] | null;
  performers: string[] | null;
  preview: string | null;
  popularity: number | null;
  release_date: string | null;
  languages: string[] | null;
  chapters: MediaItemChapter | null;
  last_refresh: number | null;
}

export interface ShowToastParameters {
  id?: string;
  message: string;
  supportingText?: string;
  announceMessage?: string;
  dismiss?: () => void;
  duration?: number;
  dismissable?: boolean;
  bottomOffset?: number;
}
