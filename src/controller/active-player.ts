import WaCarousel from "@droans/webawesome/dist/components/carousel/carousel.js";
import { DynamicScheme } from "@ktibow/material-color-utilities-nightly";
import { ContextProvider } from "@lit/context";
import {
  getGroupVolumeServiceResponse,
  getGroupVolumeServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_group_volume";
import {
  getTrackLyricsServiceResponse,
  getTrackLyricsServiceSchema,
} from "mass-queue-types/packages/mass_queue/actions/get_track_lyrics";
import { setGroupVolumeServiceSchema } from "mass-queue-types/packages/mass_queue/actions/set_group_volume";
import { PlayerFeature } from "mass-queue-types/packages/mass_queue/types/enums";
import { Album } from "mass-queue-types/packages/mass_queue/types/media-items";
import {
  getAccessTokenServiceSchema,
  getAccessTokenWSResponseSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_access_token";
import {
  getInfoWSResponseSchema,
  getInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_info";
import {
  getQueueInfoSuccessWSServiceResponseSchema,
  getQueueInfoWSServiceResponseSchema,
  getQueueInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_queue_info";
import { MediaItem } from "mass-queue-types/packages/music_assistant/types";
import BrowserActions from "../actions/browser-actions";
import { Config, EntityConfig } from "../config/config";
import {
  activeEntityConfigContext,
  activeEntityInfoContext,
  activeMediaPlayerContext,
  activePlayerDataContext,
  activePlayerFeaturesContext,
  activePlayerNameContext,
  activeQueueInfoContext,
  albumsCollectionContext,
  artistsCollectionContext,
  canGroupWithContext,
  groupedPlayersContext,
  groupVolumeContext,
  trackLyricsContext,
  useVibrantContext,
  volumeMediaPlayerContext,
} from "../const/context";
import { RepeatMode, Thumbnail } from "../const/enums";
import {
  EntityName,
  ExtendedHass,
  ExtendedHassEntity,
  getQueueResponse,
  MassGetQueueServiceDataSchema,
  MassGetQueueServiceResponseSchema,
  mediaCardAlbumData,
  mediaCardArtistData,
  mediaCardTracksData,
  PlayerData,
} from "../const/types";
import { computeEntityName } from "../utils/entity-name";
import {
  applyExpressiveScheme,
  generateDefaultExpressiveSchemeColor,
  generateExpressiveSchemeFromColor,
  getOrGenerateExpressiveScheme,
} from "../utils/expressive";
import { getThumbnail } from "../utils/thumbnails";
import { generateProxiedImageURLForMedia } from "../utils/url";
import {
  getMediaURIComponents,
  isActive,
  jsonMatch,
  playerHasUpdated,
  playerIsAvailable,
} from "../utils/utility";
import { MassCardConfigController } from "./config";

export interface TickSubscriberParameters {
  playing: boolean;
  progress: number;
  duration: number;
}
export type TickSubscriber = (options: TickSubscriberParameters) => void;

export class ActivePlayerController {
  private _activeEntityConfig: ContextProvider<
    typeof activeEntityConfigContext
  >;
  private _activeMediaPlayer: ContextProvider<typeof activeMediaPlayerContext>;
  private _activePlayerName: ContextProvider<typeof activePlayerNameContext>;
  private _volumeMediaPlayer: ContextProvider<typeof volumeMediaPlayerContext>;
  private _expressiveScheme?: DynamicScheme;
  private _useVibrant!: ContextProvider<typeof useVibrantContext>;
  private _groupMembers!: ContextProvider<typeof groupedPlayersContext>;
  private _groupVolume!: ContextProvider<typeof groupVolumeContext>;
  private _activePlayerData!: ContextProvider<typeof activePlayerDataContext>;
  private _queueInfo: ContextProvider<typeof activeQueueInfoContext>;
  private _entityInfo: ContextProvider<typeof activeEntityInfoContext>;
  private _accessToken?: string;
  private _playerData?: getQueueResponse;
  private _maxPlayerDataUpdateTimestampDelta = 5000;
  private _playerDataUpdateInterval?: number;
  private _browserActions!: BrowserActions;
  private _collectionMediaItem?: MediaItem;
  public _albumsCollectionData: ContextProvider<typeof albumsCollectionContext>;
  public _artistsCollectionData: ContextProvider<
    typeof artistsCollectionContext
  >;
  public tracksCollectionData?: mediaCardTracksData;
  public _supportedFeatures: ContextProvider<
    typeof activePlayerFeaturesContext
  >;
  private _trackLyrics: ContextProvider<typeof trackLyricsContext>;

  private _hass!: ExtendedHass;
  private _config!: Config;
  private configController!: MassCardConfigController;
  private _host: HTMLElement;
  private _updatingScheme = false;
  private _carouselElement?: WaCarousel;
  private _observer?: MutationObserver;
  private _activeSchemeColor!: number;
  private _timeout?: number;
  private _observerDelay = 300;
  private _canGroupWith: ContextProvider<typeof canGroupWithContext>;
  private volumeEntityId!: string;
  private _settingActiveAlbum = false;
  private _settingActiveArtist = false;

  private _requestProgress = false;
  public mediaDuration = 1;
  public mediaPosition = 0;
  private _currentSetPosition = 0;
  private _newSetPosition = 0;
  public progressLastUpdated = 0;
  private _refreshMilliseconds = 5000;
  private _progressTickMilliseconds = 250;
  private _tickListener?: number;
  private tickSubscribers: TickSubscriber[] = [];

  constructor(
    hass: ExtendedHass,
    configController: MassCardConfigController,
    host: HTMLElement,
  ) {
    this._useVibrant = new ContextProvider(host, {
      context: useVibrantContext,
    });
    this._groupMembers = new ContextProvider(host, {
      context: groupedPlayersContext,
    });
    this._groupVolume = new ContextProvider(host, {
      context: groupVolumeContext,
    });
    this._activeEntityConfig = new ContextProvider(host, {
      context: activeEntityConfigContext,
    });
    this._activeMediaPlayer = new ContextProvider(host, {
      context: activeMediaPlayerContext,
    });
    this._activePlayerName = new ContextProvider(host, {
      context: activePlayerNameContext,
    });
    this._volumeMediaPlayer = new ContextProvider(host, {
      context: volumeMediaPlayerContext,
    });
    this._activePlayerData = new ContextProvider(host, {
      context: activePlayerDataContext,
    });
    this._canGroupWith = new ContextProvider(host, {
      context: canGroupWithContext,
      initialValue: [],
    });
    this._queueInfo = new ContextProvider(host, {
      context: activeQueueInfoContext,
    });
    this._supportedFeatures = new ContextProvider(host, {
      context: activePlayerFeaturesContext,
      initialValue: [],
    });
    this._entityInfo = new ContextProvider(host, {
      context: activeEntityInfoContext,
    });
    this._albumsCollectionData = new ContextProvider(host, {
      context: albumsCollectionContext,
      initialValue: [],
    });
    this._artistsCollectionData = new ContextProvider(host, {
      context: artistsCollectionContext,
      initialValue: [],
    });
    this._trackLyrics = new ContextProvider(host, {
      context: trackLyricsContext,
    });
    this._hass = hass;
    this._browserActions = new BrowserActions(hass);
    this.config = configController.config;
    this.configController = configController;
    this._host = host;
    this.setDefaultActivePlayer();
    this._playerDataUpdateInterval = setInterval(() => {
      void this.actionGetCurrentQueue();
    }, this._maxPlayerDataUpdateTimestampDelta);
  }

  /*
    Setters/Getters: Generic
  */
  public set hass(hass: ExtendedHass) {
    this._hass = hass;
    const currentEntity = this.activeMediaPlayer;
    const newEntity = hass.states[this.activeEntityConfig.entity_id];
    const currentVolEntity = this.volumeMediaPlayer;
    const newVolEntity = hass.states[this.volumeEntityId];
    const playerUpdated = playerHasUpdated(currentEntity, newEntity, true);
    const volumePlayerUpdated = playerHasUpdated(
      currentVolEntity,
      newVolEntity,
      true,
    );
    if (volumePlayerUpdated) {
      this.volumeMediaPlayer = newVolEntity;
    }
    if (playerUpdated) {
      const mediaChanged =
        newEntity?.attributes.media_title !=
          this.activePlayerData?.track_title ||
        newEntity?.attributes.media_artist !=
          this.activePlayerData?.track_artist;
      this.activeMediaPlayer = newEntity;
      this.setActivePlayer(this.activeEntityConfig.entity_id);
      void this.updateActivePlayerData(mediaChanged);
    }
    const volumeChanged =
      currentVolEntity?.attributes.volume_level !=
      newVolEntity?.attributes.volume_level;
    const mutedChanged =
      currentVolEntity?.attributes.is_volume_muted !=
      newVolEntity?.attributes.is_volume_muted;
    if (volumeChanged || mutedChanged) {
      this.selectivelyUpdateActivePlayerData();
    }
  }
  public get hass() {
    return this._hass;
  }

  public set config(config: Config) {
    this._config = config;
    this.useVibrant = config.expressive_scheme == "vibrant";
  }
  public get config() {
    return this._config;
  }

  public set useVibrant(vibrant: boolean) {
    this._useVibrant.setValue(vibrant);
  }
  public get useVibrant() {
    return this._useVibrant.value;
  }
  private set expressiveScheme(scheme: DynamicScheme | undefined) {
    if (scheme) {
      this._expressiveScheme = scheme;
    }
  }
  public get expressiveScheme() {
    return this._expressiveScheme;
  }
  private set accessToken(token: string | undefined) {
    if (token != this._accessToken) {
      this._accessToken = token;
      this.setActiveArtistAndAlbum();
    }
  }
  public get accessToken() {
    return this._accessToken;
  }

  /*
    Setters/Getters: Active player
  */
  public set supportedFeatures(features: PlayerFeature[]) {
    this._supportedFeatures.value = features;
  }
  public get supportedFeatures() {
    return this._supportedFeatures.value;
  }
  private set activeEntityConfig(config: EntityConfig) {
    if (config === this._activeEntityConfig.value) {
      return;
    }
    const updatedEntityId = config.entity_id;
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    const currentEntityId = this.activeEntityConfig?.entity_id;
    this._activeEntityConfig.setValue(config);
    this.configController.activeEntityConfig = config;
    if (updatedEntityId != currentEntityId) {
      void this.setupPlayer(config);
    }
  }
  public get activeEntityConfig() {
    return this._activeEntityConfig.value;
  }

  private set activeMediaPlayer(player: ExtendedHassEntity | undefined) {
    if (!player) {
      return;
    }
    const currentMediaUri = this.activeMediaPlayer?.attributes.media_content_id;
    const updatedMediaUri = player.attributes.media_content_id;
    if (playerHasUpdated(this.activeMediaPlayer, player, true)) {
      const updateGroupAttributes =
        this.activeMediaPlayer?.entity_id != player.entity_id ||
        this.activeMediaPlayer.attributes.group_members !=
          player.attributes.group_members;
      this._activeMediaPlayer.setValue(player);
      this.dispatchUpdatedActivePlayer();
      this.selectivelyUpdateActivePlayerData();
      void this.setQueueInfo();
      if (updateGroupAttributes) {
        this.setGroupAttributes();
      }
      if (currentMediaUri != updatedMediaUri) {
        this.setActiveArtistAndAlbum();
        if (updatedMediaUri) {
          void this.getTrackLyrics();
        }
      }
      void this.requestProgress();
      if (player.state == "playing") {
        this._requestProgress = true;
        this.startProgressTick();
      }
    }
  }
  public get activeMediaPlayer() {
    return this._activeMediaPlayer.value;
  }

  private set activePlayerName(name: EntityName) {
    if (typeof name === "string" && name.length > 0) {
      this._activePlayerName.setValue(name);
      return;
    }
    const ent = this.hass.states[this.activeEntityConfig.entity_id];
    if (ent) {
      this._activePlayerName.setValue(computeEntityName(this.hass, ent, name));
    }
  }
  public get activePlayerName(): string {
    return this._activePlayerName.value;
  }

  private set trackLyrics(lyrics: Record<number, string> | null | undefined) {
    this._trackLyrics.setValue(lyrics);
  }
  public get trackLyrics() {
    return this._trackLyrics.value;
  }

  private set groupMembers(members: string[] | undefined) {
    if (jsonMatch(this._groupMembers.value, members) || !members) {
      return;
    }
    if (
      members.length == 1 &&
      members[0] == this.activeEntityConfig.entity_id
    ) {
      this._groupMembers.setValue([]);
      return;
    }
    this._groupMembers.setValue(members);
  }
  public get groupMembers() {
    return this._groupMembers.value;
  }
  private set groupVolume(volume: number) {
    if (this._groupVolume.value == volume) {
      return;
    }
    this._groupVolume.setValue(volume);
  }
  public get groupVolume() {
    return this._groupVolume.value;
  }

  private set volumeMediaPlayer(player: ExtendedHassEntity | undefined) {
    if (!player) {
      return;
    }
    const oldAttributes = this.volumeMediaPlayer?.attributes;
    const newAttributes = player.attributes;
    if (
      oldAttributes?.volume_level != newAttributes.volume_level ||
      oldAttributes?.is_volume_muted != newAttributes.is_volume_muted ||
      !oldAttributes
    ) {
      this._volumeMediaPlayer.setValue(player);
      this.selectivelyUpdateActivePlayerData();
    }
  }
  public get volumeMediaPlayer() {
    return this._volumeMediaPlayer.value;
  }
  private set activePlayerData(data: PlayerData | undefined) {
    if (!data) {
      return;
    }
    const artistChanged =
      this.activePlayerData?.track_artist != data.track_artist;
    const albumChanged = this.activePlayerData?.track_album != data.track_album;
    this._activePlayerData.setValue(data);
    if (artistChanged || albumChanged) {
      this.setActiveArtistAndAlbum();
    }
  }
  public get activePlayerData() {
    return this._activePlayerData.value;
  }
  private set canGroupWith(entityIds: string[]) {
    this._canGroupWith.setValue(entityIds);
  }
  public get canGroupWith() {
    return this._canGroupWith.value;
  }
  private set entityInfo(info: getInfoWSResponseSchema | undefined) {
    if (!info?.status) {
      return;
    }
    this._entityInfo.setValue(info);
    this.setActiveArtistAndAlbum();
    void this.getTrackLyrics();
  }
  public get entityInfo() {
    return this._entityInfo.value;
  }
  private set playerData(playerData: getQueueResponse | undefined) {
    if (jsonMatch(playerData, this._playerData)) {
      return;
    }
    this._playerData = playerData;
    this.setActiveArtistAndAlbum();
  }
  public get playerData() {
    return this._playerData;
  }

  /*
    Setters/Getters: Active Item
  */
  private set albumsCollectionData(albums: mediaCardAlbumData[]) {
    this._albumsCollectionData.setValue(albums);
  }
  public get albumsCollectionData() {
    return this._albumsCollectionData.value;
  }
  private set artistsCollectionData(artists: mediaCardArtistData[]) {
    this._artistsCollectionData.setValue(artists);
  }
  public get artistsCollectionData() {
    return this._artistsCollectionData.value;
  }

  /*
    Setters/Getters: Active Queue
  */
  public set queueInfo(queueInfo: getQueueInfoSuccessWSServiceResponseSchema) {
    this._queueInfo.setValue(queueInfo);
  }
  public get queueInfo() {
    return this._queueInfo.value;
  }

  /*
    Setters/Getters: Others
  */
  public set carouselElement(element: WaCarousel | undefined) {
    if (element) {
      this._carouselElement = element;
      this.createObserver();
    }
  }
  public get carouselElement() {
    return this._carouselElement;
  }

  /*
    Methods: Generic
  */
  private createObserver() {
    if (this._observer) {
      try {
        this._observer.disconnect();
      } catch {
        // pass
      }
    }
    if (this.carouselElement) {
      const config = {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["src", "data-playing"],
      };
      const observer = new MutationObserver(this.observerCallback);
      observer.observe(this.carouselElement, config);
      this._observer = observer;
    }
    if (!this.expressiveScheme) {
      this.createAndApplyExpressiveScheme();
    }
  }
  private observerCallback = () => {
    if (this._timeout) {
      try {
        clearTimeout(this._timeout);
      } catch {
        // assume already canceled
      }
    }
    this._timeout = window.setTimeout(() => {
      this._timeout = undefined;
      this.createAndApplyExpressiveScheme();
    }, this._observerDelay);
  };

  /*
    Methods: Active player
  */
  private async setupPlayer(entityConfig: EntityConfig) {
    const currentEntityId = this.activeMediaPlayer?.entity_id;

    // Set player if it has changed
    const state = this.hass.states[entityConfig.entity_id];
    if (state != this.activeMediaPlayer) {
      this.activeMediaPlayer = state;
    }

    // Set volume player if it has changed
    const currentVolumeEntityId = this.volumeMediaPlayer?.entity_id;
    const volumeState = this.hass.states[entityConfig.volume_entity_id];
    if (volumeState != this.volumeMediaPlayer) {
      this.volumeMediaPlayer = volumeState;
    }

    // Set entity info
    this.entityInfo = await this.getEntityInfo();
    if (this.entityInfo.status) {
      this.supportedFeatures = this.entityInfo.features;
    }
    if (currentVolumeEntityId != entityConfig.volume_entity_id) {
      this.volumeEntityId = entityConfig.volume_entity_id;
    }

    // Set player data
    if (currentEntityId == entityConfig.entity_id) {
      this.selectivelyUpdateActivePlayerData();
    } else {
      this.activePlayerName = entityConfig.name;
      await this.setAccessToken();
      await this.updateActivePlayerData();
    }
    this.setActiveArtistAndAlbum();
  }
  public selectivelyUpdateActivePlayerData() {
    const updatedPlayer = this.activeMediaPlayer;
    const updatedVolumePlayer = this.volumeMediaPlayer;
    let anyChanges = false;
    if (!this.activePlayerData) {
      void this.updateActivePlayerData(true);
      return;
    }
    const data = { ...this.activePlayerData };

    if (updatedVolumePlayer) {
      const updatedVolume = Math.floor(
        (updatedVolumePlayer.attributes.volume_level ?? 0) * 100,
      );
      const updatedMute = updatedVolumePlayer.attributes.is_volume_muted;
      if (data.volume != updatedVolume) {
        anyChanges = true;
        data.volume = updatedVolume;
      }
      if (data.muted != updatedMute) {
        anyChanges = true;
        data.muted = updatedMute ?? false;
      }
    }

    if (updatedPlayer) {
      const newAttributes = updatedPlayer.attributes;

      const playing = updatedPlayer.state == "playing";
      if (data.playing != playing) {
        anyChanges = true;
        data.playing = playing;
      }
      if (data.repeat != newAttributes.repeat) {
        anyChanges = true;
        data.repeat = newAttributes.repeat ?? RepeatMode.OFF;
      }
      if (data.shuffle != newAttributes.shuffle) {
        anyChanges = true;
        data.shuffle = newAttributes.shuffle ?? false;
      }

      const updatedAlbum = newAttributes.media_album_name ?? ``;
      const updatedArtist = newAttributes.media_artist ?? ``;
      const updatedTitle = newAttributes.media_title ?? ``;
      const updatedArtwork =
        newAttributes.entity_picture_local ?? newAttributes.entity_picture;

      if (data.track_album != updatedAlbum) {
        anyChanges = true;
        data.track_album = updatedAlbum;
      }
      if (data.track_artist != updatedArtist) {
        anyChanges = true;
        data.track_artist = updatedArtist;
      }

      if (updatedArtwork && updatedArtwork != data.track_artwork) {
        anyChanges = true;
        data.track_artwork = updatedArtwork;
      }

      if (data.track_title != updatedTitle) {
        anyChanges = true;
        data.track_title = updatedTitle;
      }

      if (data.player_name != this.activePlayerName) {
        anyChanges = true;
        data.player_name = this.activePlayerName;
      }
    }
    if (anyChanges) {
      this.activePlayerData = data;
    }
  }

  public async updateActivePlayerData(forceUpdate = false) {
    const badStates = ["unavailable", "unknown"];
    if (
      !this.activeMediaPlayer ||
      badStates.includes(this.activeMediaPlayer.state) ||
      !this.volumeMediaPlayer ||
      badStates.includes(this.volumeMediaPlayer.state) ||
      !this.activeEntityConfig.entity_id
    ) {
      return;
    }
    if (!playerIsAvailable(this.hass, this.activeEntityConfig.entity_id)) {
      return;
    }
    const data = await this.getactivePlayerData(forceUpdate);
    const newData = JSON.stringify(data);
    const currentData = JSON.stringify(this.activePlayerData);
    if (newData != currentData) {
      this.activePlayerData = data;
    }
  }

  private dispatchUpdatedActivePlayer() {
    const event_ = new CustomEvent("active-player-updated", {
      detail: this.activeMediaPlayer,
    });
    this._host.dispatchEvent(event_);
  }
  public setGroupAttributes() {
    this.groupMembers = this.getGroupedPlayers().map((item) => {
      return item.entity_id;
    });
    void this._getAndSetGroupedVolume();
  }
  public getGroupedPlayers() {
    if (!this.activeMediaPlayer) {
      return [];
    }
    const activeQueue = this.activeMediaPlayer.attributes.active_queue;
    const ents = this.config.entities;
    return ents.filter((item) => {
      const ent = this.hass.states[item.entity_id];
      if (ent) {
        const attributes = ent.attributes;
        return (
          attributes.active_queue == activeQueue &&
          attributes.mass_player_type != "group"
        );
      }
      return false;
    });
  }
  private setDefaultActivePlayer() {
    const states = this.hass.states;
    const players = this._config.entities;
    const firstActivePlayer = players.find((entity) => {
      const ent = states[entity.entity_id];
      return isActive(this.hass, ent, entity);
    });
    const firstAvailablePlayer = players.find((entity) => {
      return playerIsAvailable(this.hass, entity.entity_id);
    });
    if (firstActivePlayer) {
      this.activeEntityConfig = firstActivePlayer;
      return;
    }
    if (firstAvailablePlayer) {
      this.activeEntityConfig = firstAvailablePlayer;
      return;
    }
    this.activeEntityConfig = players[0];
  }
  public setActivePlayer(entityId: string) {
    const entitiesConfig = this.config.entities;
    const playerConfig = entitiesConfig.find((item) => {
      return item.entity_id == entityId;
    });
    if (playerConfig && this.activeEntityConfig != playerConfig) {
      this.activeEntityConfig = playerConfig;
    }
  }

  public playerSupportsFeature(feat: PlayerFeature) {
    return this.supportedFeatures.includes(feat);
  }
  public async getSupportedFeatures(
    entityId = this.activeEntityConfig.entity_id,
  ): Promise<PlayerFeature[]> {
    if (!entityId) {
      return [];
    }
    const entityInfo = await this.getEntityInfo();
    if (!entityInfo.status) {
      return [];
    }
    return entityInfo.features;
  }

  public async getactivePlayerData(forceUpdate = false): Promise<PlayerData> {
    const player = this.activeMediaPlayer;
    const volumePlayer = this.volumeMediaPlayer;
    const updateQueue = forceUpdate || !this.playerData;
    const currentQueue = updateQueue
      ? await this.actionGetCurrentQueue()
      : this.playerData;
    const currentItem = currentQueue?.current_item;
    const favorite =
      currentItem?.media_item?.favorite ??
      this.activePlayerData?.favorite ??
      false;

    return {
      playing: player?.state == "playing",
      repeat: player?.attributes.repeat ?? RepeatMode.OFF,
      shuffle: player?.attributes.shuffle ?? false,
      track_album: player?.attributes.media_album_name ?? "",
      track_artist: player?.attributes.media_artist ?? "",
      track_artwork:
        player?.attributes.entity_picture_local ??
        player?.attributes.entity_picture ??
        "",
      track_title: player?.attributes.media_title ?? "",
      muted: volumePlayer?.attributes.is_volume_muted ?? true,
      volume: Math.floor((volumePlayer?.attributes.volume_level ?? 0) * 100),
      player_name: this.activePlayerName,
      favorite,
    };
  }
  public async getPlayerProgress(): Promise<number> {
    if (!isActive(this.hass, this.activeMediaPlayer, this.activeEntityConfig)) {
      return 0;
    }
    if (!this.playerData) {
      await this.actionGetCurrentQueue();
    }
    return this.playerData?.elapsed_time ?? 0;
  }
  public async getPlayerActiveItemDuration(): Promise<number> {
    if (!isActive(this.hass, this.activeMediaPlayer, this.activeEntityConfig)) {
      return 1;
    }
    if (!this.playerData) {
      await this.actionGetCurrentQueue();
      this.setActiveArtistAndAlbum();
    }
    return this.playerData?.current_item?.duration ?? 1;
  }
  async actionGetCurrentQueue(): Promise<getQueueResponse> {
    const entityId = this.activeEntityConfig.entity_id;
    const player = this.activeMediaPlayer;
    const defaultResponse = {
      queue_id: "",
      active: false,
      name: this.activePlayerName,
      items: 0,
      shuffle_enabled: false,
      repeat_mode: false,
      current_index: 0,
      elapsed_time: 0,
      current_item: null,
      next_item: null,
    };
    if (
      !playerIsAvailable(this.hass, entityId) ||
      !player?.state ||
      ["unknown", "unavailable"].includes(player.state)
    ) {
      return defaultResponse;
    }
    const data: MassGetQueueServiceDataSchema = {
      type: "call_service",
      domain: "music_assistant",
      service: "get_queue",
      service_data: {
        entity_id: entityId,
      },
      return_response: true,
    };
    try {
      const returnValue =
        await this.hass.callWS<MassGetQueueServiceResponseSchema>(data);
      const result = returnValue.response[entityId];
      this.playerData = result;
      return result;
    } catch {
      return defaultResponse;
    }
  }
  public async setActiveGroupVolume(volumeLevel: number): Promise<void> {
    if (!this.activeMediaPlayer) {
      return;
    }
    await this.setGroupedVolume(this.activeMediaPlayer.entity_id, volumeLevel);
    this.groupVolume = volumeLevel;
  }
  public async getActiveGroupVolume(): Promise<number> {
    if (!this.activeMediaPlayer) {
      return 0;
    }
    return await this.getGroupedVolume(this.activeMediaPlayer.entity_id);
  }
  public async getGroupedVolume(entityId: string): Promise<number> {
    const data: getGroupVolumeServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_group_volume",
      service_data: {
        entity: entityId,
      },
      return_response: true,
    };
    const returnValue =
      await this.hass.callWS<getGroupVolumeServiceResponse>(data);
    const vol = returnValue.response.volume_level;
    return vol;
  }
  public async toggleAutoplay() {
    if (!this.entityInfo?.status) {
      throw new Error(`Cannot toggle autoplay - missing player info!`);
    }
    const autoplayEntity = this.entityInfo.control_entities.autoplay;
    if (!autoplayEntity) {
      throw new Error(`Cannot toggle autoplay - autoplay entity missing!`);
    }
    await this.hass.callService(
      "switch",
      "toggle",
      {},
      {
        entity_id: autoplayEntity,
      },
    );
    await this.setQueueInfo();
  }
  public async toggleCrossfade() {
    if (!this.entityInfo?.status) {
      throw new Error(`Cannot toggle crossfade - missing player info!`);
    }
    const crossfadeEntity = this.entityInfo.control_entities.crossfade;
    if (!crossfadeEntity) {
      throw new Error(`Cannot toggle crossfade - crossfade entity missing!`);
    }
    await this.hass.callService(
      "switch",
      "toggle",
      {},
      {
        entity_id: crossfadeEntity,
      },
    );
    await this.setQueueInfo();
  }
  private async _getAndSetGroupedVolume() {
    if (!this.activeMediaPlayer) {
      return;
    }
    const entity = this.activeMediaPlayer.entity_id;
    const vol = await this.getGroupedVolume(entity);
    this.groupVolume = vol;
  }
  public async setGroupedVolume(
    entityId: string,
    volumeLevel: number,
  ): Promise<void> {
    const data: setGroupVolumeServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "set_group_volume",
      service_data: {
        entity: entityId,
        volume_level: volumeLevel,
      },
    };
    await this.hass.callWS(data);
  }

  public async getEntityInfo(
    entityId = this.activeEntityConfig.entity_id,
  ): Promise<getInfoWSResponseSchema> {
    const data: getInfoWSServiceSchema = {
      type: "mass_queue/get_info",
      entity_id: entityId,
    };
    const resp = await this.hass.callWS<getInfoWSResponseSchema>(data);
    return resp;
  }
  public async playerCanGroupWith(
    entityId = this.activeEntityConfig.entity_id,
  ): Promise<string[]> {
    if (!playerIsAvailable(this.hass, entityId)) {
      return [];
    }
    const info = await this.getEntityInfo(entityId);
    if (!info.status) {
      return [];
    }
    const groupableIds = info.can_group_with;
    const result: string[] = [];
    for (const entity of this.config.entities) {
      const entId = entity.entity_id;
      if (playerIsAvailable(this.hass, entId)) {
        const entInfo = await this.getEntityInfo(entity.entity_id);
        if (entInfo.status && groupableIds.includes(entInfo.player_id)) {
          result.push(entity.entity_id);
        }
      }
    }
    this.groupMembers?.forEach((member) => {
      if (
        !result.includes(member) &&
        member != this.activeEntityConfig.entity_id
      ) {
        result.push(member);
      }
    });
    return result;
  }
  public async setEntityInfo() {
    this.entityInfo = await this.getEntityInfo();
  }
  private async setAccessToken() {
    this.accessToken = await this.getAccessToken();
  }
  public async getAccessToken(
    entityId = this.activeEntityConfig.entity_id,
  ): Promise<string | undefined> {
    const data: getAccessTokenServiceSchema = {
      type: "mass_queue/get_access_token",
      entity_id: entityId,
    };
    const resp = await this.hass.callWS<getAccessTokenWSResponseSchema>(data);
    if (!resp.status) {
      return;
    }
    return resp.token;
  }
  /*
    Methods: Active Item
  */
  private async setActiveArtists(artists: MediaItem[]) {
    if (this._settingActiveArtist) {
      return;
    }

    this._settingActiveArtist = true;
    this.artistsCollectionData = [];

    const entityId = this.activeEntityConfig.entity_id;
    const artistsPromises = artists.map(async (artist) => {
      const resp = await this._browserActions.actionGetArtistData(
        artist.uri,
        entityId,
      );

      const artistData = resp.response;
      const images = artistData.metadata.images;

      const img = images?.length
        ? images[0].path
        : getThumbnail(this.hass, Thumbnail.CLEFT);

      const result: mediaCardArtistData = {
        type: `artist`,
        media_content_id: artistData.uri ?? ``,
        media_image: img,
        media_title: artistData.name,
      };
      return result;
    });

    const artistsResults = await Promise.all(artistsPromises);
    const filteredArtists = artistsResults.filter((artist) => {
      return artist.media_content_id;
    });

    this.artistsCollectionData = filteredArtists;
    this._settingActiveArtist = false;
  }
  private async setActiveAlbums(
    mediaUri: string,
    configEntryId: string,
    accessToken: string,
  ) {
    if (this._settingActiveAlbum) {
      return;
    }
    this._settingActiveAlbum = true;
    this.albumsCollectionData = [];
    const uri = getMediaURIComponents(mediaUri);
    const data = {
      type: "call_service",
      domain: "mass_queue",
      service: "send_command",
      service_data: {
        command: "music/tracks/track_albums",
        config_entry_id: configEntryId,
        data: {
          item_id: uri.itemId,
          provider_instance_id_or_domain: uri.provider,
        },
      },
      return_response: true,
    };
    const resp = await this.hass.callWS<{ response: { result: Album[] } }>(
      data,
    );
    const albums = resp.response.result;
    const filteredAlbums = albums.filter((album) => {
      return album.uri;
    });
    const result: mediaCardAlbumData[] = filteredAlbums.map((album) => {
      const artists = album.artists
        .map((artist) => {
          return artist.name;
        })
        .join(", ");
      const images = album.metadata.images;
      const proxyPath = generateProxiedImageURLForMedia({
        configEntryId,
        mediaUri: album.uri as string,
        token: accessToken,
      });
      const img = images?.length ? images[0].path : proxyPath;
      return {
        type: `album`,
        media_artist: artists,
        media_content_id: album.uri ?? ``,
        media_image: img,
        media_title: album.name,
      };
    });
    this.albumsCollectionData = result;
  }
  private async getTrackLyrics() {
    if (
      !this.entityInfo?.status ||
      !isActive(this.hass, this.activeMediaPlayer, this.activeEntityConfig) ||
      !this.activeMediaPlayer?.attributes.media_content_id
    ) {
      return;
    }
    try {
      const configEntryId = this.entityInfo.entries.mass_queue;
      const mediaUri = this.activeMediaPlayer.attributes.media_content_id;
      const data: getTrackLyricsServiceSchema = {
        type: `call_service`,
        domain: `mass_queue`,
        service: `get_track_lyrics`,
        return_response: true,
        service_data: {
          config_entry_id: configEntryId,
          uri: mediaUri,
          lyrics_type: `lrc_lyrics`,
        },
      };
      const resp = await this.hass.callWS<getTrackLyricsServiceResponse>(data);
      this.trackLyrics = resp.response.parsed_lrc_lyrics;
    } catch {
      this.trackLyrics = undefined;
    }
  }
  private setActiveArtistAndAlbum() {
    const mediaItem = this.playerData?.current_item?.media_item;
    if (!mediaItem) {
      return;
    }
    if (jsonMatch(mediaItem, this._collectionMediaItem)) {
      return;
    }
    this._collectionMediaItem = mediaItem;

    if (this.entityInfo?.status && this.accessToken) {
      void this.setActiveAlbums(
        mediaItem.uri,
        this.entityInfo.entries.mass_queue,
        this.accessToken,
      );
    } else {
      this._collectionMediaItem = undefined;
    }

    const artists = mediaItem.artists;
    if (artists) {
      void this.setActiveArtists(artists);
    } else {
      this._collectionMediaItem = undefined;
    }
    this.setSimilarTracks();
  }
  private setSimilarTracks() {
    const attributes = this.activeMediaPlayer?.attributes;
    const contentId = attributes?.media_content_id;
    const mediaImage =
      attributes?.entity_picture_local ?? attributes?.entity_picture;
    const mediaTitle = attributes?.media_title;
    if (!contentId || !mediaTitle) {
      return;
    }
    this.tracksCollectionData = {
      type: "tracks",
      media_content_id: contentId,
      media_image: mediaImage ?? ``,
      media_title: mediaTitle,
    };
  }

  /*
    Methods: Active Queue
  */
  public async setQueueInfo() {
    const info = await this.getQueueInfo();
    if (!info.status) {
      return;
    }
    this.queueInfo = info;
  }
  public async getQueueInfo(
    entityId = this.activeEntityConfig.entity_id,
  ): Promise<getQueueInfoWSServiceResponseSchema> {
    const data: getQueueInfoWSServiceSchema = {
      type: "mass_queue/get_queue_info",
      entity_id: entityId,
    };
    try {
      const resp =
        await this.hass.callWS<getQueueInfoWSServiceResponseSchema>(data);
      return resp;
    } catch {
      return {
        autoplay_enabled: false,
        crossfade_enabled: false,
        display_name: "N/A",
        ended: false,
        flow_mode: false,
        playback_speed: 1,
        smart_fades_active: false,
        smart_shuffle_active: false,
        status: false,
      };
    }
  }

  /*
    Methods: Others
  */
  public getActiveArtwork(): HTMLElement | undefined {
    if (!this.carouselElement) {
      return;
    }
    return this.carouselElement.querySelector("#img-playing") as HTMLElement;
  }
  public createAndApplyExpressiveScheme() {
    void this.createExpressiveSchemeFromArtwork().then((result) => {
      if (!result) {
        return;
      }
      this.applyExpressiveScheme();
    });
  }
  public applyExpressiveScheme() {
    const scheme = this.expressiveScheme;
    if (!scheme) {
      return;
    }
    applyExpressiveScheme(scheme, this._host);
  }

  public async createExpressiveSchemeFromArtwork(): Promise<
    DynamicScheme | undefined
  > {
    if (this._updatingScheme) {
      return;
    }
    this._updatingScheme = true;
    const activeArtwork = this.getActiveArtwork();
    const schemeName = this.config.expressive_scheme;
    const darkMode = this.hass.themes.darkMode;
    if (
      !this.activeMediaPlayer?.attributes.media_content_id ||
      !activeArtwork
    ) {
      const color = generateDefaultExpressiveSchemeColor();
      const scheme = generateExpressiveSchemeFromColor(
        color,
        schemeName,
        darkMode,
      );
      this._activeSchemeColor = color;
      this.expressiveScheme = scheme;
      this._updatingScheme = false;
      return this.expressiveScheme;
    }
    const scheme = await getOrGenerateExpressiveScheme(
      activeArtwork,
      schemeName,
      darkMode,
    );
    this.expressiveScheme = scheme.scheme;
    this._activeSchemeColor = scheme.color;
    this._updatingScheme = false;
    return this.expressiveScheme;
  }

  private tickProgress = async () => {
    const playing = this.activePlayerData?.playing;
    if (!playing) {
      return;
    }
    const t = Date.now();
    if (
      this._requestProgress &&
      (!this.mediaDuration ||
        t - this.progressLastUpdated >= this._refreshMilliseconds)
    ) {
      this.progressLastUpdated = t;
      await this.requestProgress();
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    let pos = (this.mediaPosition ?? 0) + this._progressTickMilliseconds / 1000;
    if (this._currentSetPosition != this._newSetPosition) {
      this._currentSetPosition = this._newSetPosition;
      pos = this._currentSetPosition;
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    this.mediaPosition = Math.min(pos, this.mediaDuration ?? 1);
    this.updateTickSubscribers();
  };
  private async requestProgress() {
    const progress = await this.getPlayerProgress();
    this.mediaPosition = progress;
    this._newSetPosition = progress;
    this.mediaDuration = await this.getPlayerActiveItemDuration();
    this.updateTickSubscribers();
  }
  public subscribeToProgress(callback: TickSubscriber) {
    this.tickSubscribers.push(callback);
    this.updateTickSubscriber(callback);
  }
  public unsubscribeToProgess(callback: TickSubscriber) {
    this.tickSubscribers = this.tickSubscribers.filter((callback_) => {
      return callback_ != callback;
    });
  }
  private updateTickSubscriber(subscriber: TickSubscriber) {
    const data = {
      progress: this.mediaPosition,
      duration: this.mediaDuration,
      playing: this.activePlayerData?.playing ?? false,
    };
    subscriber(data);
  }
  private updateTickSubscribers() {
    const data = {
      progress: this.mediaPosition,
      duration: this.mediaDuration,
      playing: this.activePlayerData?.playing ?? false,
    };
    this.tickSubscribers.forEach((subscriber) => {
      subscriber(data);
    });
  }
  private startProgressTick() {
    this.stopProgressTick();
    this._tickListener = window.setInterval(
      this.tickProgress,
      this._progressTickMilliseconds,
    );
  }
  private stopProgressTick() {
    if (this._tickListener) {
      try {
        clearInterval(this._tickListener);
      } catch {
        // Assume interval cleared.
      }
    }
    this._tickListener = undefined;
  }
  public disconnected() {
    this._observer?.disconnect();
    this._observer = undefined;
    this.stopProgressTick();
    if (this._playerDataUpdateInterval) {
      clearInterval(this._playerDataUpdateInterval);
    }
  }
  public reconnected(hass: ExtendedHass) {
    this.hass = hass;
    this.setActivePlayer(this.activeEntityConfig.entity_id);
    if (this.activeMediaPlayer?.state == "playing") {
      this._requestProgress = true;
      void this.requestProgress();
      this.startProgressTick();
    }
    this.createObserver();
    this._playerDataUpdateInterval = setInterval(() => {
      void this.actionGetCurrentQueue();
    }, this._maxPlayerDataUpdateTimestampDelta);
  }
}
