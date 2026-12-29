import "@material/web/progress/linear-progress.js";

import { consume } from "@lit/context";
import {
  CSSResultGroup,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { html } from "lit/static-html.js";

import "../components/grouped-player-menu/grouped-player-menu";
// eslint-disable-next-line import/no-duplicates
import "../components/lyrics/lyrics";
import "../components/marquee-text/marquee-text";
import "../components/media-progress/media-progress";
import "../components/player-artwork/player-artwork";
import "../components/player-controls/player-controls-expressive";
import "../components/player-selector-menu/player-selector-menu";
import "../components/section-header/section-header";
import "../components/volume-row/volume-row";
import {
  activeEntityConfigContext,
  activeMediaPlayerContext,
  activePlayerDataContext,
  activeQueueInfoContext,
  albumsCollectionContext,
  artistsCollectionContext,
  configContext,
  controllerContext,
  EntityConfig,
  groupedPlayersContext,
  hassPlayersContext,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
  trackLyricsContext,
} from "../const/context";
import {
  MediaTypes,
  PlayerEntitySupportedFeatures,
  Sections,
  Thumbnail,
} from "../const/enums";
import { PLAYLIST_DIALOG_MAX_ITEMS } from "../const/music-player";
import {
  ExtendedHassEntity,
  mediaCardAlbumData,
  mediaCardArtistData,
  mediaCardTracksData,
  MediaLibraryItem,
  PlayerData,
  PlayersHass,
  PlaylistDialogItem,
  ShowToastParameters,
  UIServicesHass,
} from "../const/types";

import styles from "../styles/music-player";

import { DirectiveResult } from "lit/directive.js";
import { getQueueInfoSuccessWSServiceResponseSchema } from "mass-queue-types/packages/mass_queue/ws/get_queue_info";
import { Config, HiddenElementsConfig } from "../config/config";
import { PlayerSelectedService } from "../const/actions";
import { DefaultImageSizeNumeric } from "../const/common";
import { DialogElement } from "../const/elements";
import {
  ForceUpdatePlayerDataEvent,
  HaDropdownEventData,
} from "../const/events";
import { Icons } from "../const/icons";
import { MassCardController } from "../controller/controller";
import {
  getImageURLWithFallbacks,
  handleImageFallback,
} from "../utils/thumbnails";
import { getTranslation } from "../utils/translations";
import {
  fireToast,
  isActive,
  jsonMatch,
  playerEntitySupportsFeature,
  playerHasUpdated,
} from "../utils/utility";
// eslint-disable-next-line import/no-duplicates
import { MassPlayerCardLyrics } from "../components/lyrics/lyrics";

@customElement("mpc-music-player-card")
export class MusicPlayerCard extends LitElement {
  @property({ attribute: "artwork-only", type: Boolean }) artworkOnly = false;

  @state() protected _playlists?: PlaylistDialogItem[];
  @state() private _groupedPlayers?: EntityConfig[];
  @state() private displayGoToAlbums = false;
  @state() private displayGoToArtists = false;
  @state() private _showLyrics = false;

  @consume({ context: configContext, subscribe: true })
  private cardConfig?: Config;
  @consume({ context: controllerContext, subscribe: true })
  private controller!: MassCardController;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  private hiddenElements!: HiddenElementsConfig;
  @consume({ context: IconsContext, subscribe: true })
  private Icons!: Icons;
  @consume({ context: hassPlayersContext, subscribe: true })
  private hassPlayers?: PlayersHass;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUI?: UIServicesHass;
  @consume({ context: albumsCollectionContext, subscribe: true })
  @state()
  private goToAlbums?: mediaCardAlbumData[];
  @consume({ context: artistsCollectionContext, subscribe: true })
  @state()
  private goToArtists?: mediaCardArtistData[];

  @consume({ context: activePlayerDataContext, subscribe: true })
  @state()
  public playerData?: PlayerData;
  @consume({ context: activeQueueInfoContext, subscribe: true })
  @state()
  private queueInfo!: getQueueInfoSuccessWSServiceResponseSchema;

  @query("#dialog-favorites") favoritesDialog?: DialogElement;
  @query("#dialog-go-to-albums") albumDialog?: DialogElement;
  @query("#dialog-go-to-artists") artistDialog?: DialogElement;
  @query("mpc-lyrics") lyricsElement?: MassPlayerCardLyrics;

  private _activeEntityConfig!: EntityConfig;
  private _activeEntity!: ExtendedHassEntity;
  @state() private _trackLyrics?: Record<number, string>;

  public selectedPlayerService!: PlayerSelectedService;

  @consume({ context: activeEntityConfigContext, subscribe: true })
  public set activeEntityConfig(entity: EntityConfig) {
    this._activeEntityConfig = entity;
    void this.updatePlaylists();
  }
  public get activeEntityConfig() {
    return this._activeEntityConfig;
  }

  @consume({ context: activeMediaPlayerContext, subscribe: true })
  @state()
  private set activeEntity(entity: ExtendedHassEntity | undefined) {
    if (!entity || !playerHasUpdated(this._activeEntity, entity)) {
      return;
    }
    this._activeEntity = entity;
  }
  public get activeEntity() {
    return this._activeEntity;
  }

  @consume({ context: groupedPlayersContext, subscribe: true })
  private set groupedPlayersList(players: string[] | undefined) {
    const cardPlayers = this.cardConfig?.entities.filter((entity) =>
      players?.includes(entity.entity_id),
    );
    if (jsonMatch(this._groupedPlayers, cardPlayers)) {
      return;
    }
    this._groupedPlayers = cardPlayers;
  }

  private get groupedPlayers() {
    return this._groupedPlayers;
  }

  @consume({ context: trackLyricsContext, subscribe: true })
  private set trackLyrics(lyrics: Record<number, string> | undefined) {
    this._trackLyrics = lyrics;
    if (!lyrics || Object.entries(lyrics).length === 0) {
      this.showLyrics = false;
      this._trackLyrics = undefined;
    }
  }
  private get trackLyrics() {
    return this._trackLyrics;
  }

  public set showLyrics(show: boolean) {
    if (show == this._showLyrics) {
      return;
    }
    this._showLyrics = show;
  }
  public get showLyrics() {
    return this._showLyrics;
  }

  private raiseToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  public forceUpdatePlayerDataValue(key: string, value: string) {
    if (!this.playerData) {
      return;
    }
    const data = this.playerData;
    if (!Object.keys(data).includes(key)) {
      return;
    }
    data[key] = value;
    this.playerData = { ...data };
  }
  private generatePlaylistData(playlist: MediaLibraryItem): PlaylistDialogItem {
    const accessToken = this.controller.ActivePlayer?.accessToken;
    const entityInfo = this.controller.ActivePlayer?.entityInfo;
    const entryId = entityInfo?.status
      ? entityInfo.entries.mass_queue
      : undefined;
    const imgs = getImageURLWithFallbacks({
      hass: this.hassUI,
      mediaUri: playlist.uri,
      mediaImage: playlist.image ?? ``,
      configEntryId: entryId,
      token: accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.MEDIA_ROW,
    });
    return {
      name: playlist.name,
      image: imgs,
      uri: playlist.uri,
    };
  }
  public async updatePlaylists() {
    if (!this.controller.Actions) {
      return;
    }
    const user = this.controller.massUser;
    const playlistData =
      await this.controller.Actions.browserActions.actionGetLibrary(
        this.activeEntityConfig.entity_id,
        MediaTypes.PLAYLIST,
        PLAYLIST_DIALOG_MAX_ITEMS,
        null,
        null,
        user,
      );
    this._playlists = playlistData.map((playlist) => {
      return this.generatePlaylistData(playlist);
    });
  }
  protected openAddToPlaylistDialog() {
    if (!this.favoritesDialog) {
      throw new Error(`Dialog element doesn't exist!`);
    }
    this.favoritesDialog.open = true;
  }
  protected closeAddToPlaylistDialog() {
    if (!this.favoritesDialog) {
      throw new Error(`Dialog element doesn't exist!`);
    }
    this.favoritesDialog.open = false;
  }

  protected onGoToAlbum = (event_: {
    target: { item: mediaCardAlbumData };
  }) => {
    if (this.albumDialog) {
      this.albumDialog.open = false;
    }
    this.openActiveAlbumView(event_.target.item);
  };
  public openActiveAlbumView(albumData: mediaCardAlbumData) {
    if (!this.controller.Browser) {
      return;
    }
    this.controller.Browser.activeAlbumCollectionData = albumData;
    this.controller.activeSection = Sections.MEDIA_BROWSER;
  }
  protected onGoToArtist = (event_: {
    target: { item: mediaCardArtistData };
  }) => {
    if (this.artistDialog) {
      this.artistDialog.open = false;
    }
    this.openActiveArtistView(event_.target.item);
  };
  public openActiveArtistView(artistData: mediaCardArtistData) {
    if (!this.controller.Browser) {
      return;
    }
    this.controller.Browser.activeArtistCollectionData = artistData;
    this.controller.activeSection = Sections.MEDIA_BROWSER;
  }
  public openDynamicTracksView() {
    if (
      !this.controller.ActivePlayer?.tracksCollectionData ||
      !this.controller.Browser
    ) {
      return;
    }
    const collData: mediaCardTracksData = {
      ...this.controller.ActivePlayer.tracksCollectionData,
      dynamic: true,
    };
    this.controller.Browser.activeTracksCollectionData = collData;
    this.controller.activeSection = Sections.MEDIA_BROWSER;
  }
  public openSimilarTracksView() {
    if (
      !this.controller.ActivePlayer?.tracksCollectionData ||
      !this.controller.Browser
    ) {
      return;
    }
    this.controller.Browser.activeTracksCollectionData =
      this.controller.ActivePlayer.tracksCollectionData;
    this.controller.activeSection = Sections.MEDIA_BROWSER;
  }

  private onForceLoadEvent = (event_: Event) => {
    const coaxedEvent = event_ as ForceUpdatePlayerDataEvent;
    const key = coaxedEvent.detail.key;
    /* eslint-disable
      @typescript-eslint/no-unsafe-argument,
      @typescript-eslint/no-unsafe-assignment
    */
    const value = coaxedEvent.detail.value;
    this.forceUpdatePlayerDataValue(key, value);
    /* eslint-enable
      @typescript-eslint/no-unsafe-argument,
      @typescript-eslint/no-unsafe-assignment
    */
  };
  private onPlayerSelect = (event_: HaDropdownEventData) => {
    event_.stopPropagation();
    const target = event_.detail;
    const player = target.item.value;
    if (player.length === 0) {
      return;
    }
    this.selectedPlayerService(player);
  };

  protected onAddToPlaylist = (event_: Event) => {
    if (!this.activeEntity) {
      return;
    }
    const uri = (event_.target as HTMLElement).dataset.uri as string;
    const mediaId = this.activeEntity.attributes.media_content_id;
    if (!mediaId) {
      return;
    }
    try {
      void this.controller.Actions?.PlayerActions.actionAddToPlaylist(
        mediaId,
        uri,
        this.activeEntity,
      );
    } catch (error) {
      this.raiseToast(`Could not add to playlist: ${error as Error}`);
    }
    this.closeAddToPlaylistDialog();
  };

  protected onPlayerMenuItemSelected = (event_: HaDropdownEventData) => {
    const selection = event_.detail.item.value;
    if (selection == "autoplay") {
      this.controller.ActivePlayer?.toggleAutoplay().catch(() => {
        this.raiseToast(`Failed to set crossfade`);
      });
      return;
    }
    if (selection == "crossfade") {
      this.controller.ActivePlayer?.toggleCrossfade().catch(() => {
        this.raiseToast(`Failed to set crossfade`);
      });
      return;
    }
    if (selection == "go_to_artist") {
      if (this.goToArtists?.length == 1) {
        this.openActiveArtistView(this.goToArtists[0]);
        return;
      }
      if (!this.artistDialog) {
        this.displayGoToArtists = true;
        return;
      }
      this.artistDialog.open = false;
      this.artistDialog.open = true;
      return;
    }
    if (selection == "go_to_album") {
      if (this.goToAlbums?.length == 1) {
        this.openActiveAlbumView(this.goToAlbums[0]);
        return;
      }
      if (!this.albumDialog) {
        this.displayGoToAlbums = true;
        return;
      }
      this.albumDialog.open = false;
      this.albumDialog.open = true;
      return;
    }
    if (selection == "go_to_similar_tracks") {
      this.openSimilarTracksView();
      return;
    }
    if (selection == "go_to_dynamic_playlist") {
      this.openDynamicTracksView();
      return;
    }
  };
  protected onSwapArtworkLyricsClick = () => {
    this.showLyrics = !this.showLyrics;
    if (this.showLyrics && this.lyricsElement?.resetPosition) {
      this.lyricsElement.resetPosition = true;
    }
  };

  protected hideSectionHeader(): boolean {
    return this.hiddenElements.player.header;
  }

  protected renderGoToItems(
    mediaItems: mediaCardAlbumData[] | mediaCardArtistData[],
    function_: (event_: { target: { item: never } }) => void,
  ): DirectiveResult {
    const entityInfo = this.controller.ActivePlayer?.entityInfo;
    const accessToken = this.controller.ActivePlayer?.accessToken;
    if (!entityInfo?.status || !accessToken || !this.hassUI) {
      return html``;
    }
    return mediaItems.map((mediaItem) => {
      const _mediaItem = mediaItem as mediaCardAlbumData | mediaCardArtistData;
      const images = getImageURLWithFallbacks({
        hass: this.hassUI,
        mediaUri: _mediaItem.media_content_id,
        mediaImage: _mediaItem.media_image,
        configEntryId: entityInfo.entries.mass_queue,
        token: accessToken,
        fallbackThumbnail: Thumbnail.CLEFT,
        imageSize: DefaultImageSizeNumeric.COLLECTION_IMAGE,
      });
      const fallbacks = [
        images.imageUrl,
        images.fallbackUrl,
        images.fallbackThumbnail,
      ];
      return html`
        <ha-list-item-button
          class="dialog item go-to"
          @click=${function_}
          .item=${mediaItem}
          type="button"
        >
          <img
            class="dialog thumbnail go-to"
            slot="start"
            src="${images.imageUrl}"
            @error=${handleImageFallback(fallbacks)}
          />
          <span slot="headline" class="dialog title go-to" inert
            >${_mediaItem.media_title}</span
          >
        </ha-list-item-button>
      `;
    });
  }
  protected renderGoToArtistsDialog(): TemplateResult {
    if (!this.goToArtists?.length || !this.displayGoToArtists) {
      return html``;
    }
    return html`
      <ha-dialog
        class="dialog go-to artists"
        id="dialog-go-to-artists"
        header-title="${this.controller.translate("player.label.go_to_artist")}"
        open
      >
        <div class="dialog items go-to">
          ${this.renderGoToItems(this.goToArtists, this.onGoToArtist)}
        </div>
      </ha-dialog>
    `;
  }
  protected renderGoToAlbumsDialog(): TemplateResult {
    if (!this.goToAlbums?.length || !this.displayGoToAlbums) {
      return html``;
    }
    return html`
      <ha-dialog
        class="dialog go-to albums"
        id="dialog-go-to-albums"
        header-title="${this.controller.translate("player.label.go_to_album")}"
        open
      >
        <div class="dialog items go-to">
          ${this.renderGoToItems(this.goToAlbums, this.onGoToArtist)}
        </div>
      </ha-dialog>
    `;
  }
  /*
    Render Playlist Dialog
  */
  protected renderPlaylistDialogList(): TemplateResult | TemplateResult[] {
    if (!this._playlists) {
      return html`
        <div class="dialog-playlists-none-loading">Loading Playlists...</div>
      `;
    }
    if (this._playlists.length === 0) {
      return html`
        <div class="dialog-playlists-none-loading">No playlists found!</div>
      `;
    }
    return this._playlists.map((playlist) => {
      const fallbacks = [
        playlist.image.imageUrl,
        playlist.image.fallbackUrl,
        playlist.image.fallbackThumbnail,
      ];
      return html`
        <ha-list-item-button
          class="dialog-playlist-item"
          @click=${this.onAddToPlaylist}
          data-uri="${playlist.uri}"
          type="button"
        >
          <img
            class="dialog-playlist-thumbnail"
            slot="start"
            src="${playlist.image.imageUrl}"
            loading="lazy"
            @error=${handleImageFallback(fallbacks)}
          />
          <span slot="headline" class="dialog-playlist-title" inert>
            ${playlist.name}
          </span>
        </ha-list-item-button>
      `;
    });
  }
  protected renderAddToPlaylistDialog(): TemplateResult {
    if (!this.cardConfig) {
      return html``;
    }
    return html`
      <ha-dialog
        id="dialog-favorites"
        class="dialog-favorites"
        header-title="${this.controller.translate("player.playlist_dialog.header")}"
      >
        <div class="dialog-items">${this.renderPlaylistDialogList()}</div>
      </ha-dialog>
    `;
  }

  /*
    Render Header
  */
  protected renderHeader(): TemplateResult {
    if (!this.cardConfig || this.hiddenElements.player.header) {
      return html``;
    }
    return html`
      <div id="player-card-header">${this.renderSectionHeader()}</div>
    `;
  }
  protected renderSectionHeader(): TemplateResult {
    if (!this.cardConfig) {
      return html``;
    }
    return html`
      <div id="header">
        <div class="buttons-start">
          ${this.renderPlayerMenu()} ${this.renderSwapArtworkLyricsButton()}
        </div>
        ${this.renderPlayerSelector()} ${this.renderGrouped()}
      </div>
    `;
  }
  protected renderPlayerMenuOptions(): TemplateResult[] {
    return [
      this.renderAutoplayMenuItem(),
      this.renderCrossfadeMenuItem(),
      this.renderGoToAlbumMenuItem(),
      this.renderGoToArtistMenuItem(),
      this.renderGoToSimilarTracksMenuItem(),
      this.renderGoToDynamicPlaylistMenuItem(),
    ];
  }
  protected renderPlayerMenu(): TemplateResult {
    if (this.hiddenElements.player.menu) {
      return html``;
    }
    return html`
      <div class="menu-player">
        <ha-dropdown
          class="player-menu-dropdown"
          @wa-select=${this.onPlayerMenuItemSelected}
        >
          <mpc-button
            slot="trigger"
            class="player-menu-trigger"
            .onPressService=${() => {
              return;
            }}
            role="tonal"
            elevation="-1"
          >
            <ha-svg-icon
              class="player-menu-trigger-icon"
              .path=${this.Icons.MENU}
            ></ha-svg-icon>
          </mpc-button>
          ${this.renderPlayerMenuOptions()}
        </ha-dropdown>
      </div>
    `;
  }
  protected renderGoToDynamicPlaylistMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.go_to_dynamic_playlist_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html``;
    }
    const translation = getTranslation(
      `player.label.go_to_dynamic_playlist`,
      this.hassUI,
    );
    return html`
      <ha-dropdown-item class="menu-item" value="go_to_dynamic_playlist">
        <ha-svg-icon
          class="player-menu-icon go_to_similar_tracks"
          .path=${this.Icons.PLAYLIST}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderGoToSimilarTracksMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.go_to_artist_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html``;
    }
    const translation = getTranslation(
      `player.label.go_to_similar_tracks`,
      this.hassUI,
    );
    return html`
      <ha-dropdown-item class="menu-item" value="go_to_similar_tracks">
        <ha-svg-icon
          class="player-menu-icon go_to_similar_tracks"
          .path=${this.Icons.MUSIC}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderGoToArtistMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.go_to_artist_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html``;
    }
    const translation = getTranslation(
      `player.label.go_to_artist`,
      this.hassUI,
    );
    return html`
      <ha-dropdown-item class="menu-item" value="go_to_artist">
        <ha-svg-icon
          class="player-menu-icon go_to_artist"
          .path=${this.Icons.ARTIST}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderGoToAlbumMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.go_to_artist_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig) ||
      !this.controller.ActivePlayer?.albumsCollectionData.length
    ) {
      return html``;
    }
    const translation = getTranslation(`player.label.go_to_album`, this.hassUI);
    return html`
      <ha-dropdown-item class="menu-item" value="go_to_album">
        <ha-svg-icon
          class="player-menu-icon go_to_album"
          .path=${this.Icons.ALBUM}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderAutoplayMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.autoplay_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html``;
    }
    const autoplay = this.queueInfo.autoplay_enabled;
    const translationKey = `player.label.autoplay.${autoplay ? `enabled` : `disabled`}`;
    const translation = getTranslation(translationKey, this.hassUI);
    return html`
      <ha-dropdown-item class="menu-item" value="autoplay">
        <ha-svg-icon
          class="player-menu-icon autoplay"
          .path=${this.Icons.AUTOPLAY}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderCrossfadeMenuItem(): TemplateResult {
    if (
      this.hiddenElements.player.crossfade_button ||
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html``;
    }
    const crossfade = this.queueInfo.crossfade_enabled;
    const translationKey = `player.label.crossfade.${crossfade ? `enabled` : `disabled`}`;
    const translation = getTranslation(translationKey, this.hassUI);
    return html`
      <ha-dropdown-item class="menu-item" value="crossfade">
        <ha-svg-icon
          class="player-menu-icon crossfade"
          .path=${this.Icons.CROSSFADE}
          slot="icon"
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderPlayerSelector(): TemplateResult {
    if (this.hiddenElements.player.player_selector) {
      return html``;
    }
    return html`
      <div class="menu-player-selector">
        <mpc-player-selector @menu-item-selected=${this.onPlayerSelect}>
        </mpc-player-selector>
      </span>
    `;
  }
  protected renderGrouped(): TemplateResult {
    const hide = this.hiddenElements.player.group_selector;
    if (this.groupedPlayers && this.groupedPlayers.length > 1 && !hide) {
      return html`
        <div class="menu-grouped">
          <mpc-grouped-player-menu></mpc-grouped-player-menu>
        </div>
      `;
    }
    return html``;
  }

  /*
    Render Artwork
  */
  protected renderArtwork(): TemplateResult {
    return html`
      <div class="artwork">
        <mpc-player-artwork></mpc-player-artwork>
      </div>
    `;
  }
  protected renderLyrics(): TemplateResult {
    if (this.hiddenElements.player.lyrics) {
      return html``;
    }
    return html`
      <div class="lyrics">
        <mpc-lyrics></mpc-lyrics>
      </div>
    `;
  }
  protected renderSwapArtworkLyricsButton(): TemplateResult {
    if (!this.trackLyrics || this.hiddenElements.player.lyrics) {
      return html``;
    }
    const iconsClass = this.showLyrics ? `show-lyrics` : `hide-lyrics`;
    return html`
      <mpc-button
        class="artwork-button"
        role="tonal"
        elevation="-1"
        .onPressService=${this.onSwapArtworkLyricsClick}
      >
        <div class="icons">
          <div class="icons-scroller ${iconsClass}">
            <ha-svg-icon
              class="icon-artwork-button ${this.showLyrics ? `visible` : `hidden`}"
              .path=${this.Icons.LYRICS_FILLED}
            ></ha-svg-icon>
            <ha-svg-icon
              class="icon-artwork-button ${this.showLyrics ? `hidden` : `visible`}"
              .path=${this.Icons.LYRICS_OUTLINE}
            ></ha-svg-icon>
          </div>
        </div>
      </mpc-button>
    `;
  }
  /*
    Render Active Track section
  */
  protected wrapTitleMarquee(): TemplateResult {
    if (!this.playerData) {
      return html``;
    }
    return html`
      <mpc-marquee-text class="player-track-title marquee">
        <div class="hidden player-track-title">
          ${this.playerData.track_title}${this.hiddenElements.player.track_album ? `` : ` - ${this.playerData.track_album}`}
        </div>
      </mpc-marquee-text>
    `;
  }

  protected renderActiveTrack(): TemplateResult {
    return html`
      <div class="title">${this.renderTitle()}</div>
      <div class="artist">${this.renderArtist()}</div>
      <div class="progress">${this.renderProgress()}</div>
    `;
  }
  protected renderTitle(): TemplateResult {
    if (this.hiddenElements.player.track_title) {
      return html``;
    }
    if (
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      return html`
        <div class="hidden player-track-title">
          ${this.controller.translate("player.title.inactive")}
        </div>
      `;
    }
    return this.wrapTitleMarquee();
  }
  protected renderArtist(): TemplateResult {
    if (
      !this.playerData ||
      !this.cardConfig ||
      this.hiddenElements.player.track_artist
    ) {
      return html``;
    }
    if (
      !isActive(this.hassPlayers, this.activeEntity, this.activeEntityConfig)
    ) {
      const msgs: string[] = this.controller.translate(
        "player.messages.inactive",
      ) as string[];
      const i = Math.floor(Math.random() * msgs.length);
      return html` <div class="player-track-artist">${msgs[i]}</div> `;
    }
    return html`
      <div class="hidden player-track-artist">
        ${this.playerData.track_artist}
      </div>
    `;
  }
  protected renderProgress(): TemplateResult {
    if (
      this.hiddenElements.player.track_progress_bar &&
      this.hiddenElements.player.track_progress_time
    ) {
      return html``;
    }
    const style = isActive(
      this.hassPlayers,
      this.activeEntity,
      this.activeEntityConfig,
    )
      ? ``
      : `opacity: 0;`;
    return html`
      <mpc-progress-bar class="bg-art" style="${style}"></mpc-progress-bar>
    `;
  }

  /*
    Render Controls
  */
  protected renderControls(): TemplateResult {
    if (!this.cardConfig) {
      return html``;
    }
    return html`
      <div class="player-controls">
        <mpc-player-controls-expressive></mpc-player-controls-expressive>
      </div>
      ${this.renderVolumeRow()}
    `;
  }
  protected renderVolumeRow(): TemplateResult {
    if (!this.activeEntity) {
      return html``;
    }
    const feats = this.activeEntity.attributes.supported_features;
    const canSetVolume = playerEntitySupportsFeature(
      feats,
      PlayerEntitySupportedFeatures.VOLUME_SET,
    );
    if (!this.cardConfig || !canSetVolume) {
      return html``;
    }
    const canMute = playerEntitySupportsFeature(
      feats,
      PlayerEntitySupportedFeatures.VOLUME_MUTE,
    );
    return html`
      <div id="volume">
        <mpc-volume-row
          class="volume vol-art"
          ?can-mute=${canMute}
        ></mpc-volume-row>
      </div>
    `;
  }
  protected render(): DirectiveResult {
    if (!this.cardConfig) {
      return html``;
    }
    if (this.artworkOnly) {
      return html` <div id="container">${this.renderArtwork()}</div> `;
    }
    return html`
      <div id="container">
        ${this.renderHeader()}
        <div class="flipper-container">
          <div class="flipper ${this.showLyrics ? `flipped` : ``}">
            <div class="face front" ?inert=${this.showLyrics}>
              ${this.renderArtwork()}
              <div class="active-track">${this.renderActiveTrack()}</div>
            </div>
            <div class="face lyrics" ?inert=${!this.showLyrics}>
              ${this.renderLyrics()}
            </div>
          </div>
        </div>
        <div class="controls">${this.renderControls()}</div>
        ${this.renderGoToAlbumsDialog()} ${this.renderGoToArtistsDialog()}
      </div>
    `;
  }
  private delayedUpdatePlayerData = () => {
    setTimeout(() => {
      if (!this.controller.ActivePlayer) {
        return;
      }
      void this.controller.ActivePlayer.updateActivePlayerData(true);
    }, 2000);
  };
  private openPlaylistDialogOnEvent = () => {
    this.openAddToPlaylistDialog();
  };
  protected firstUpdated(): void {
    this.controller.host.addEventListener(
      "request-player-data-update",
      this.delayedUpdatePlayerData,
    );
    this.controller.host.addEventListener(
      "force-update-player",
      this.onForceLoadEvent,
    );
    this.controller.host.addEventListener(
      "open-add-to-playlist-dialog",
      this.openPlaylistDialogOnEvent,
    );
  }
  protected updated(_changedProperties: PropertyValues): void {
    const favoritesDialog = this.favoritesDialog;
    if (favoritesDialog) {
      const actionsDiv = favoritesDialog.shadowRoot?.querySelector(
        "#actions",
      ) as HTMLElement | undefined;
      if (actionsDiv && actionsDiv.style.display != "none") {
        actionsDiv.style.display = "none";
      }
      const contentDiv = favoritesDialog.shadowRoot?.querySelector(
        "#content",
      ) as HTMLElement | undefined;
      if (contentDiv && contentDiv.style.scrollbarWidth != "none") {
        contentDiv.style.scrollbarWidth = "none";
      }
    }
    if (_changedProperties.has("artworkOnly")) {
      this.showLyrics = false;
    }
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    if (!this.playerData || _changedProperties.size === 0) {
      return false;
    }
    return super.shouldUpdate(_changedProperties);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.controller.host.removeEventListener(
      "request-player-data-update",
      this.delayedUpdatePlayerData,
    );
    this.controller.host.removeEventListener(
      "force-update-player",
      this.onForceLoadEvent,
    );
    this.controller.host.removeEventListener(
      "open-add-to-playlist-dialog",
      this.openPlaylistDialogOnEvent,
    );
  }
  connectedCallback(): void {
    super.connectedCallback();
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (this.controller?.host) {
      this.controller.host.addEventListener(
        "request-player-data-update",
        this.delayedUpdatePlayerData,
      );
      this.controller.host.addEventListener(
        "force-update-player",
        this.onForceLoadEvent,
      );
      this.controller.host.addEventListener(
        "open-add-to-playlist-dialog",
        this.openPlaylistDialogOnEvent,
      );
    }
    if (this.lyricsElement) {
      this.showLyrics = false;
    }
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
}
