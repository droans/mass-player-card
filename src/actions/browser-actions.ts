import {
  getAlbumServiceResponse,
  getAlbumServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_album";
import {
  getAlbumTracksServiceResponse,
  getAlbumTracksServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_album_tracks";
import {
  getArtistServiceResponse,
  getArtistServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_artist";
import {
  getArtistAlbumsServiceResponse,
  getArtistAlbumsServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_artist_albums";
import { getArtistTopTracksServiceSchema } from "mass-queue-types/packages/mass_queue/actions/get_artist_top_tracks";
import {
  getArtistTracksServiceResponse,
  getArtistTracksServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_artist_tracks";
import { getDynamicPlaylistServiceSchema } from "mass-queue-types/packages/mass_queue/actions/get_dynamic_playlist";
import { getDynamicPlaylistTracksServiceSchema } from "mass-queue-types/packages/mass_queue/actions/get_dynamic_playlist_tracks";
import {
  getPlaylistServiceResponse,
  getPlaylistServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_playlist";
import {
  getPlaylistTracksServiceResponse,
  getPlaylistTracksServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_playlist_tracks";
import {
  getPodcastServiceResponse,
  getPodcastServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_podcast";
import {
  getPodcastEpisodeServiceSchema,
  getPodcastEpisodesServiceRespnse,
} from "mass-queue-types/packages/mass_queue/actions/get_podcast_episodes";
import { getRecommendationsServiceSchema } from "mass-queue-types/packages/mass_queue/actions/get_recommendations";
import {
  getSimilarArtistsServiceResponse,
  getSimilarArtistsServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_similar_artists";
import { getSimilarTracksServiceSchema } from "mass-queue-types/packages/mass_queue/actions/get_similar_tracks";
import { removePlaylistTracksServiceSchema } from "mass-queue-types/packages/mass_queue/actions/remove_playlist_tracks";
import { ImageSize } from "mass-queue-types/packages/mass_queue/types/enums";
import { getTracksServiceResponse } from "mass-queue-types/packages/mass_queue/utils";
import {
  getInfoWSResponseSchema,
  getInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_info";
import {
  getLibraryServiceResponse,
  getLibraryServiceSchema,
} from "mass-queue-types/packages/music_assistant/actions/get_library";
import {
  searchPartialServiceResponse,
  searchServiceData,
  searchServiceResponse,
  searchServiceSchema,
} from "mass-queue-types/packages/music_assistant/actions/search";
import { GetLibrarySortOrders } from "../config/media-browser";
import {
  getTrackServiceResponse,
  getTrackServiceSchema,
} from "../const/actions";
import { EnqueueOptions, MediaTypes } from "../const/enums";
import { DEFAULT_SEARCH_LIMIT } from "../const/media-browser";
import {
  ExtendedHass,
  MediaLibraryItem,
  RecommendationResponse,
} from "../const/types";
export default class BrowserActions {
  private _hass!: ExtendedHass;

  constructor(hass: ExtendedHass) {
    this.hass = hass;
  }
  public set hass(hass: ExtendedHass) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (hass) {
      this._hass = hass;
    }
  }
  public get hass() {
    return this._hass;
  }

  async actionPlayMedia(
    entityId: string,
    contentId: string,
    contentType: string,
    userId: string | null = null,
  ) {
    const userParameter = userId ? { username: userId } : {};
    await this.hass.callService("music_assistant", "play_media", {
      entity_id: entityId,
      content_id: contentId,
      content_type: contentType,
      ...userParameter,
    });
  }
  async actionPlayMediaFromService(service: string, playerEntityId: string) {
    const action = service.split(".");
    await this.hass.callService(action[0], action[1], {
      entity_id: playerEntityId,
    });
  }
  async actionEnqueueMedia(options: {
    entityId: string;
    contentId: string | string[];
    contentType: string;
    enqueue: EnqueueOptions;
    shuffle?: boolean;
    userId?: string | null;
  }) {
    const userParameter = options.userId ? { username: options.userId } : {};
    const baseArguments_ = {
      entity_id: options.entityId,
      media_id: options.contentId,
      media_type: options.contentType,
      shuffle: options.shuffle,
      ...userParameter,
    };
    const arguments_ =
      options.enqueue == EnqueueOptions.RADIO
        ? { ...baseArguments_, radio_mode: true }
        : { ...baseArguments_, enqueue: options.enqueue };
    await this.hass.callService("music_assistant", "play_media", arguments_);
  }
  async actionGetLibraryRecents(
    playerEntityId: string,
    mediaType: MediaTypes,
    limit = 25,
    sortOrder: GetLibrarySortOrders | null = "last_played_desc",
    userId: string | null = null,
  ): Promise<MediaLibraryItem[]> {
    const configId = await this.getPlayerConfigEntry(playerEntityId);
    const sort: GetLibrarySortOrders = sortOrder ?? "last_played_desc";
    const userParameter = userId ? { username: userId } : {};
    const data: getLibraryServiceSchema = {
      type: "call_service",
      domain: "music_assistant",
      service: "get_library",
      service_data: {
        limit,
        config_entry_id: configId,
        media_type: mediaType,
        order_by: sort,
        ...userParameter,
      },
      return_response: true,
    };
    const response = await this.hass.callWS<getLibraryServiceResponse>(data);
    return response.response.items;
  }
  async actionGetLibrary(
    playerEntityId: string,
    mediaType: MediaTypes,
    limit = 25,
    favorite: boolean | null = true,
    sortOrder: GetLibrarySortOrders | null = null,
    userId: string | null = null,
  ): Promise<MediaLibraryItem[]> {
    const configId = await this.getPlayerConfigEntry(playerEntityId);
    const favoriteData = typeof favorite == "boolean" ? { favorite } : {};
    const sort = sortOrder ? { order_by: sortOrder } : {};
    const userParameter = userId ? { username: userId } : {};
    const data: getLibraryServiceSchema = {
      type: "call_service",
      domain: "music_assistant",
      service: "get_library",
      service_data: {
        ...favoriteData,
        limit,
        config_entry_id: configId,
        media_type: mediaType,
        ...sort,
        ...userParameter,
      },
      return_response: true,
    };
    const response = await this.hass.callWS<getLibraryServiceResponse>(data);
    return response.response.items;
  }
  async actionSearchMedia(
    playerEntityId: string,
    searchTerm: string,
    libraryOnly = false,
    limit: number = DEFAULT_SEARCH_LIMIT,
    userId: string | null = null,
    mediaType?: MediaTypes,
  ): Promise<searchPartialServiceResponse> {
    const configId = await this.getPlayerConfigEntry(playerEntityId);
    const userParameter = userId ? { username: userId } : {};
    const arguments_: searchServiceData = {
      limit,
      library_only: libraryOnly,
      config_entry_id: configId,
      name: searchTerm,
      ...userParameter,
    };
    if (mediaType) {
      arguments_.media_type = [mediaType];
    }
    const data: searchServiceSchema = {
      type: "call_service",
      domain: "music_assistant",
      service: "search",
      service_data: arguments_,
      return_response: true,
    };
    const response = await this.hass.callWS<searchServiceResponse>(data);
    return response.response;
  }
  async actionGetRecommendations(
    playerEntityId: string,
    providers: string[] | null,
    imageSize?: ImageSize,
    username?: string,
  ): Promise<RecommendationResponse> {
    const _providers = providers ? { providers } : {};
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getRecommendationsServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_recommendations",
      service_data: {
        entity: playerEntityId,
        ..._providers,
        ..._imageSize,
      },
      return_response: true,
    };
    if (username) {
      data.service_data.username = username;
    }
    return await this.hass.callWS<RecommendationResponse>(data);
  }
  async actionGetArtistAlbums(
    entityIdOrConfigEntryId: string,
    uri: string,
  ): Promise<getArtistAlbumsServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getArtistAlbumsServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_artist_albums",
      service_data: {
        config_entry_id: configEntry,
        uri,
      },
      return_response: true,
    };
    return await this.hass.callWS<getArtistAlbumsServiceResponse>(data);
  }
  async actionGetSimilarArtists(
    entityIdOrConfigEntryId: string,
    uri: string,
  ): Promise<getSimilarArtistsServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getSimilarArtistsServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_similar_artists",
      service_data: {
        config_entry_id: configEntry,
        uri,
      },
      return_response: true,
    };
    return await this.hass.callWS<getSimilarArtistsServiceResponse>(data);
  }
  async actionGetSimilarTracks(
    entityIdOrConfigEntryId: string,
    uri: string,
    imageSize?: ImageSize,
  ): Promise<getTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getSimilarTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_similar_tracks",
      service_data: {
        config_entry_id: configEntry,
        uri,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS<getTracksServiceResponse>(data);
  }
  async actionPlayRadio(
    entityId: string,
    contentId: string,
    contentType: string,
    userId: string | null = null,
  ) {
    const userParameter = userId ? { username: userId } : {};
    await this.hass.callService("music_assistant", "play_media", {
      entity_id: entityId,
      media_id: contentId,
      media_type: contentType,
      radio_mode: true,
      ...userParameter,
    });
  }
  async actionGetPlaylistTracks(
    playlistUri: string,
    entityIdOrConfigEntryId: string,
    imageSize?: ImageSize,
  ): Promise<getPlaylistTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getPlaylistTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_playlist_tracks",
      service_data: {
        uri: playlistUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetDynamicPlaylistTracks(
    entityIdOrConfigEntryId: string,
    mediaUri: string,
    imageSize?: ImageSize,
  ): Promise<getPlaylistTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getDynamicPlaylistTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_dynamic_playlist_tracks",
      service_data: {
        uri: mediaUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetAlbumTracks(
    playlistUri: string,
    entityIdOrConfigEntryId: string,
    imageSize?: ImageSize,
  ): Promise<getAlbumTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getAlbumTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_album_tracks",
      service_data: {
        uri: playlistUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetArtistTracks(
    artistUri: string,
    entityIdOrConfigEntryId: string,
    imageSize?: ImageSize,
  ): Promise<getArtistTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getArtistTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_artist_tracks",
      service_data: {
        uri: artistUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetArtistTopTracks(
    artistUri: string,
    entityIdOrConfigEntryId: string,
    imageSize?: ImageSize,
  ): Promise<getArtistTracksServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getArtistTopTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_artist_top_tracks",
      service_data: {
        uri: artistUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetPodcastEpisodes(
    podcastUri: string,
    entityIdOrConfigEntryId: string,
    imageSize?: ImageSize,
  ): Promise<getPodcastEpisodesServiceRespnse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const _imageSize = imageSize ? { image_size: imageSize } : {};
    const data: getPodcastEpisodeServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_podcast_episodes",
      service_data: {
        uri: podcastUri,
        config_entry_id: configEntry,
        ..._imageSize,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetPlaylistData(
    playlistUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getPlaylistServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getPlaylistServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_playlist",
      service_data: {
        uri: playlistUri,
        config_entry_id: configEntry,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetDynamicPlaylistData(
    playlistUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getPlaylistServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getDynamicPlaylistServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_dynamic_playlist",
      service_data: {
        uri: playlistUri,
        config_entry_id: configEntry,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetAlbumData(
    albumUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getAlbumServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getAlbumServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_album",
      service_data: {
        uri: albumUri,
        config_entry_id: configEntry,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetArtistData(
    albumUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getArtistServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getArtistServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_artist",
      service_data: {
        uri: albumUri,
        config_entry_id: configEntry,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionGetPodcastData(
    podcastUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getPodcastServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getPodcastServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_podcast",
      service_data: {
        uri: podcastUri,
        config_entry_id: configEntry,
      },
      return_response: true,
    };
    return await this.hass.callWS(data);
  }
  async actionRemovePlaylistTrack(
    playlistId: string,
    position: number,
    entityIdOrConfigEntryId: string,
  ) {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: removePlaylistTracksServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "remove_playlist_tracks",
      service_data: {
        playlist_id: playlistId,
        positions_to_remove: [position],
        config_entry_id: configEntry,
      },
    };
    await this.hass.callWS(data);
  }
  public async actionGetTrack(
    trackUri: string,
    entityIdOrConfigEntryId: string,
  ): Promise<getTrackServiceResponse> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const provider = trackUri.split("://")[0];
    const splitUri = trackUri.split("/");
    const itemId = splitUri[splitUri.length - 1];
    const data: getTrackServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "send_command",
      service_data: {
        config_entry_id: configEntry,
        command: "music/tracks/get",
        data: {
          item_id: itemId,
          provider_instance_id_or_domain: provider,
        },
      },
      return_response: true,
    };
    return await this._hass.callWS<getTrackServiceResponse>(data);
  }

  private async getPlayerConfigEntry(entityId: string): Promise<string> {
    const entry = await this.hass.callWS<{ config_entry_id: string }>({
      type: "config/entity_registry/get",
      entity_id: entityId,
    });
    const result = entry.config_entry_id;
    return result;
  }
  public async getPlayerMassQueueConfigEntry(
    entityId: string,
  ): Promise<string> {
    const info = await this.actionGetPlayerInfo(entityId);
    if (!info?.status) {
      throw new Error(
        `Unable to find Music Assistant Queue Actions integration for ${entityId}!`,
      );
    }
    return info.entries.mass_queue;
  }
  public async actionGetPlayerInfo(
    entityId: string,
  ): Promise<getInfoWSResponseSchema | null> {
    const data: getInfoWSServiceSchema = {
      type: "mass_queue/get_info",
      entity_id: entityId,
    };
    return await this.hass.callWS(data);
  }
}
