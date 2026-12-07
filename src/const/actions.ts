import {
  baseMassQueueServiceSchema,
  baseMassQueueServiceWithResponseSchema,
} from "mass-queue-types/packages/mass_queue/utils";
import { MediaItem } from "mass-queue-types/packages/music_assistant/types";
import { EnqueueOptions } from "./enums";
import {
  mediaCardAlbumData,
  mediaCardArtistData,
  mediaCardData,
  mediaCardPlaylistData,
  mediaCardServiceData,
  mediaCardTracksData,
} from "./types";

export type QueueService = (queue_item_id: string) => void;
export type QueueItemSelectedService = (queue_item_id: string) => void;

export type PlayerSelectedService = (player_entity: string) => void;

export type PlayerJoinService = (group_member: string[]) => Promise<void>;

export type PlayerUnjoinService = (player_entity: string[]) => Promise<void>;

export type PlayerTransferService = (target_player: string) => void;

export type BrowserItemSelectedService = (
  content_id: string,
  content_type: string,
) => void;

export type CardSelectedService = (
  data: mediaCardData,
  target: HTMLElement,
) => void;

export type GoToArtistService = (
  data: mediaCardAlbumData | mediaCardServiceData,
) => Promise<void>;
export type GoToAlbumService = (data: mediaCardServiceData) => Promise<void>;
export type GoToDynamicPlaylistService = (
  data:
    | mediaCardAlbumData
    | mediaCardArtistData
    | mediaCardPlaylistData
    | mediaCardTracksData
    | mediaCardServiceData,
) => void;

export type CardEnqueueService = (
  data: mediaCardData,
  enqueue: EnqueueOptions,
) => void;
export type SimilarTracksEnqueueService = (
  contentIds: string | string[],
  enqueue: EnqueueOptions,
) => void;

export interface skipServiceData {
  entity: string;
  skip_seconds: number;
}

export interface getSimilarServiceData {
  config_entry_id: string;
  uri: string;
}

export interface getArtistAlbumsServiceData {
  config_entry_id: string;
  uri: string;
}

export interface setCrossfadeServiceData {
  entity: string;
  enabled: boolean;
}

export type setAutoplayServiceData = setCrossfadeServiceData;

export interface setCrossfadeServiceSchema extends baseMassQueueServiceSchema {
  service: "set_crossfade";
  service_data: setCrossfadeServiceData;
}

export interface setAutoplayServiceSchema extends baseMassQueueServiceSchema {
  service: "set_autoplay";
  service_data: setAutoplayServiceData;
}

export interface getTrackServiceData {
  config_entry_id: string;
  command: "music/tracks/get";
  data: {
    item_id: string;
    provider_instance_id_or_domain: string;
  };
}

export interface getTrackServiceSchema extends baseMassQueueServiceWithResponseSchema {
  service: "send_command";
  service_data: getTrackServiceData;
}

export interface getTrackServiceResponse {
  response: { result: MediaItem };
}
