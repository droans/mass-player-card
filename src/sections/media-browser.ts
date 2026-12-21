import { consume } from "@lit/context";
import "@shoelace-style/shoelace/dist/components/input/input.js";
import { html, LitElement, PropertyValues, TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
  ConfigMediaTypes,
  DEFAULT_CHIP_SORT,
  DEFAULT_FAVORITE_ITEM_CONFIG,
  DEFAULT_MEDIA_BROWSER_CONFIG,
  FavoriteItemConfig,
} from "../config/media-browser";
import {
  DEFAULT_ACTIVE_SECTION,
  DEFAULT_ACTIVE_SUBSECTION,
  DEFAULT_SEARCH_LIMIT,
  EnqueueConfigMap,
  MediaBrowserSection,
  MediaBrowserSubsection,
  SEARCH_SECTIONS,
  SEARCH_TERM_MIN_LENGTH,
  SEARCH_UPDATE_DELAY,
} from "../const/media-browser";

import "../components/browser-collection-view/browser-album-view";
import "../components/browser-collection-view/browser-artist-view";
import "../components/browser-collection-view/browser-playlist-view";
import "../components/browser-collection-view/browser-podcast-view";
import "../components/browser-collection-view/browser-tracks-view";
import "../components/section-header/section-header";

import { DirectiveResult } from "lit/directive.js";
import { cache } from "lit/directives/cache.js";
import { Artist } from "mass-queue-types/packages/mass_queue/types/media-items";
import {
  activeAlbumCollectionContext,
  activeArtistCollectionContext,
  activeEntityConfigContext,
  configContext,
  controllerContext,
  EntityConfig,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
  mediaBrowserCardsContext,
  tracksCollectionContext,
} from "../const/context";
import { EnqueueOptions, MediaTypes } from "../const/enums";
import { TargetValueEventData } from "../const/events";
import { Icons } from "../const/icons";
import {
  customSectionConfig,
  mediaCardAlbumData,
  mediaCardArtistData,
  mediaCardCollectionType,
  mediaCardData,
  MediaCardItem,
  mediaCardItemData,
  mediaCardPlaylistData,
  mediaCardServiceData,
  mediaCardTracksData,
  MediaItemMetadata,
  MediaRecommendationSection,
  newMediaBrowserItemsConfig,
  ShowToastParameters,
  UIServicesHass,
} from "../const/types";
import styles from "../styles/media-browser";
import {
  BrowserChip,
  BrowserChips,
  getBrowserChips,
} from "../utils/media-browser";
import { getTranslation } from "../utils/translations";
import { fireToast, jsonMatch } from "../utils/utility";
// eslint-disable-next-line import/no-duplicates
import { SectionType } from "../components/media-browser-cards/media-browser-cards";
// eslint-disable-next-line import/no-duplicates
import "../components/media-browser-cards/media-browser-cards";
import { Config, HiddenElementsConfig } from "../config/config";
import { MassCardController } from "../controller/controller";

const MEDIA_TYPE_TRANSLATION_KEYS: Record<ConfigMediaTypes, string> = {
  album: "browser.sections.album",
  artist: "browser.sections.artist",
  audiobook: "browser.sections.audiobook",
  playlist: "browser.sections.playlist",
  podcast: "browser.sections.podcast",
  radio: "browser.sections.radio",
  track: "browser.sections.track",
};

@customElement(`mpc-media-browser`)
export class MediaBrowser extends LitElement {
  @property({ attribute: false }) private _config?: Config;
  @property({ attribute: false }) public onMediaSelectedAction!: () => void;
  @property() private activeCollectionData?: mediaCardCollectionType;
  @property() private previousCollections: mediaCardCollectionType[] = [];
  @property()
  private mediaType: ConfigMediaTypes | "" = "";

  @state()
  private _activeEntityConfig!: EntityConfig;
  @state() public _cards?: newMediaBrowserItemsConfig;
  @state()
  public activeSection: MediaBrowserSection = DEFAULT_ACTIVE_SECTION;
  @state()
  public activeSubSection: MediaBrowserSubsection = DEFAULT_ACTIVE_SUBSECTION;
  @state()
  private _chips!: BrowserChips;
  @state()
  private recentsCards: MediaCardItem[] = [];
  @state()
  private favoriteCards: MediaCardItem[] = [];
  @state() private searchActivated = false;
  @state() private searchLoading = false;
  @state() private searchLibrary = false;
  @state() private recommendations: MediaRecommendationSection[] = [];
  @state() private customSections: customSectionConfig[] = [];
  @state() private drillCards: MediaCardItem[] = [];
  @state() private drillTitle = "";
  @state() private drillIcon?: string;
  // which home section the "see all" list came from, so the type chips
  // can switch it (favorites/recents) or be hidden (recommendations)
  private drillSectionType?: SectionType;

  @consume({
    context: hiddenElementsConfigContext,
    subscribe: true,
  })
  private hiddenElements!: HiddenElementsConfig;
  @consume({ context: IconsContext }) private Icons!: Icons;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUI?: UIServicesHass;

  private _controller?: MassCardController;
  private searchTerm = "";
  private _searchTimeout!: number;
  private previousSections: MediaBrowserSection[] = [];
  private previousSubSections: MediaBrowserSubsection[] = [];

  private _fireToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  @consume({ context: mediaBrowserCardsContext, subscribe: true })
  public set cards(cards: newMediaBrowserItemsConfig | undefined) {
    if (cards === this._cards) {
      return;
    }
    this._cards = cards;
    this.createChips();
    this.setActiveCards();
  }
  public get cards() {
    return this._cards;
  }
  @consume({ context: configContext, subscribe: true })
  public set config(config: Config | undefined) {
    if (jsonMatch(config, this._config) || !config) {
      return;
    }
    this._config = config;
    if (!this.mediaType) {
      this.mediaType = config.media_browser.initial_media_selection;
    }
    this.createChips();
  }
  public get config() {
    return this._config;
  }

  @consume({ context: controllerContext, subscribe: true })
  public set controller(controller: MassCardController | undefined) {
    if (!controller) {
      return;
    }
    this._controller = controller;
    this.setActiveCards();
  }
  public get controller() {
    return this._controller;
  }

  public set chips(chips: BrowserChips) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!chips) {
      return;
    }
    this._chips = chips;
    this.requestUpdate("chips", "updated");
  }
  public get chips() {
    return this._chips;
  }

  @consume({ context: activeEntityConfigContext, subscribe: true })
  private set activeEntityConfig(config: EntityConfig) {
    this._activeEntityConfig = config;
  }
  private get activeEntityConfig() {
    return this._activeEntityConfig;
  }

  @consume({ context: tracksCollectionContext, subscribe: true })
  private set activeSimilarTracksCollection(
    collectionData: mediaCardTracksData | undefined,
  ) {
    if (!collectionData) {
      return;
    }
    this.loadCollection(collectionData);
  }
  @consume({ context: activeAlbumCollectionContext, subscribe: true })
  private set activeAlbumCollection(
    collectionData: mediaCardAlbumData | undefined,
  ) {
    if (!collectionData) {
      return;
    }
    this.loadCollection(collectionData);
  }
  @consume({ context: activeArtistCollectionContext, subscribe: true })
  private set activeArtistCollection(
    collectionData: mediaCardArtistData | undefined,
  ) {
    if (!collectionData) {
      return;
    }
    this.loadCollection(collectionData);
  }

  private setActiveCards() {
    if (!this.mediaType || !this.cards || !this.controller?.Browser) {
      return;
    }
    const mediaType = this.mediaType;
    this.refreshDrill();
    this.recentsCards = this.cards.recents[mediaType];
    this.recommendations = this.controller.Browser.getRecommendationsForMedia(
      mediaType as MediaTypes,
    );
    this.customSections = this.controller.Browser.getCustomSectionForMedia(
      mediaType as MediaTypes,
    );
    this.favoriteCards = this.cards.favorites[mediaType];
  }

  private get drillFollowsChips(): boolean {
    return (
      this.activeSubSection == "drill" &&
      (this.drillSectionType == "favorite" || this.drillSectionType == "recent")
    );
  }
  private refreshDrill() {
    if (!this.drillFollowsChips || !this.cards || !this.mediaType) {
      return;
    }
    if (this.drillSectionType == "favorite") {
      this.drillCards = this.cards.favorites[this.mediaType] ?? [];
      this.drillTitle = this.favoritesTitle();
      this.drillIcon = this.Icons.HEART;
      return;
    }
    this.drillCards = this.cards.recents[this.mediaType] ?? [];
    this.drillTitle = this.recentsTitle();
    this.drillIcon = this.Icons.RECENTS;
  }
  private favoritesTitle(): string {
    const translationKey = this.getMediaTypeFavoriteConfig().favorites_only
      ? "browser.label.favorites"
      : "browser.label.library";
    return getTranslation(translationKey, this.hassUI) as string;
  }
  private recentsTitle(): string {
    return getTranslation("browser.label.recents", this.hassUI) as string;
  }

  private getMediaTypeFavoriteConfig(): FavoriteItemConfig {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const favoritesConfig = this.config!.media_browser.favorites;
    const configs: Record<ConfigMediaTypes, FavoriteItemConfig> = {
      album: favoritesConfig.albums,
      artist: favoritesConfig.artists,
      audiobook: favoritesConfig.audiobooks,
      playlist: favoritesConfig.playlists,
      podcast: favoritesConfig.podcasts,
      radio: favoritesConfig.radios,
      track: favoritesConfig.tracks,
    };
    if (this.mediaType == "") {
      return DEFAULT_FAVORITE_ITEM_CONFIG;
    }
    return configs[this.mediaType];
  }
  private getMediaTypeRecentsConfig(): FavoriteItemConfig {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const recentsConfig = this.config!.media_browser.recents;
    const configs: Record<ConfigMediaTypes, FavoriteItemConfig> = {
      album: recentsConfig.albums,
      artist: recentsConfig.artists,
      audiobook: recentsConfig.audiobooks,
      playlist: recentsConfig.playlists,
      podcast: recentsConfig.podcasts,
      radio: recentsConfig.radios,
      track: recentsConfig.tracks,
    };
    if (this.mediaType == "") {
      return DEFAULT_FAVORITE_ITEM_CONFIG;
    }
    return configs[this.mediaType];
  }

  private createChips() {
    if (!this.hassUI || !this.cards || !this.config) {
      return;
    }
    this.chips = getBrowserChips(
      this.Icons,
      this.hassUI,
      this.config.media_browser,
      this.cards,
    );
    this.setActiveCards();
  }
  private setPreviousSection() {
    this.previousSections.push(this.activeSection);
    this.previousSubSections.push(this.activeSubSection);
    if (this.activeCollectionData) {
      this.previousCollections.push(this.activeCollectionData);
    }
  }

  private async searchMedia() {
    const searchTerm = this.searchTerm;
    if (!this.controller?.Browser || !this.cards) {
      return;
    }
    if (searchTerm.length < SEARCH_TERM_MIN_LENGTH) {
      return;
    }
    this.searchLoading = true;
    try {
      const cards = await this.controller.Browser.search(
        this.activeEntityConfig.entity_id,
        searchTerm,
        this.searchLibrary,
        DEFAULT_SEARCH_LIMIT,
      );
      this.cards.search = cards;
      this.searchLoading = false;
    } finally {
      this.searchLoading = false;
    }
  }

  public loadCollection(collectionData: mediaCardCollectionType | undefined) {
    if (!collectionData) {
      return;
    }
    this.setPreviousSection();
    this.activeCollectionData = collectionData;
    this.activeSubSection = "collection";
  }

  public resetActiveSections() {
    this.activeSection = DEFAULT_ACTIVE_SECTION;
    this.activeSubSection = DEFAULT_ACTIVE_SUBSECTION;
  }

  protected onCardsUpdated = () => {
    this.createChips();
  };
  private onBack = () => {
    const update =
      this.activeSubSection == "collection" && this.activeSection != "search";
    const currentSection = this.activeSection;
    this.activeSection = this.previousSections.pop() ?? DEFAULT_ACTIVE_SECTION;
    this.activeSubSection =
      this.previousSubSections.pop() ?? DEFAULT_ACTIVE_SUBSECTION;
    this.activeCollectionData = undefined;
    if (this.previousCollections.length > 0) {
      this.activeCollectionData = this.previousCollections.pop();
    }
    if (
      SEARCH_SECTIONS.includes(currentSection) &&
      !SEARCH_SECTIONS.includes(this.activeSection)
    ) {
      this.searchActivated = false;
    }
    if (update) {
      this.requestUpdate("collections", "back");
    }
  };
  private onDrillDown = (
    sectionType: SectionType,
    sectionId: string,
    sectionTitle: string,
  ) => {
    if (sectionType == "recommendation") {
      const recommendation = this.recommendations.find((rec) => {
        return rec.title == sectionId;
      });
      if (!recommendation) {
        return;
      }
      this.drillCards = recommendation.items;
      this.drillTitle = sectionTitle;
      this.drillIcon = this.Icons.SUGGESTIONS;
      this.drillSectionType = sectionType;
      this.setPreviousSection();
      this.activeSubSection = "drill";
      return;
    }
    const sectionCardMap: Partial<
      Record<SectionType, MediaCardItem[] | undefined>
    > = {
      favorite: this.cards?.favorites[this.mediaType],
      recent: this.cards?.recents[this.mediaType],
      search: this.cards?.search[sectionId],
    };
    const sectionCards = sectionCardMap[sectionType];
    if (!sectionCards) {
      return;
    }
    this.drillCards = sectionCards;
    this.drillTitle = sectionTitle;
    this.drillIcon =
      sectionType == "favorite"
        ? this.Icons.HEART
        : sectionType == "recent"
          ? this.Icons.RECENTS
          : undefined;
    this.drillSectionType = sectionType;
    this.setPreviousSection();
    this.activeSubSection = SEARCH_SECTIONS.includes(this.activeSection)
      ? `drill-search`
      : "drill";
  };
  private onSearchButtonPress = () => {
    this.setPreviousSection();
    if (!this.cards) {
      return;
    }
    this.searchTerm = "";
    this.activeSection = "search";
    this.cards.search = { main: [] };
    this.searchActivated = true;
  };
  protected onMediaTypeSelection = (selection: string) => {
    this.mediaType = selection as ConfigMediaTypes;
    this.setActiveCards();
  };
  private findImageFromMetadata(
    metadata: MediaItemMetadata | null,
  ): string | undefined {
    if (!metadata) {
      return;
    }
    const images = metadata.images;
    if (!images?.length) {
      return;
    }
    const accessibleImages = images.filter((img) => {
      return img.path && img.remotely_accessible;
    });
    if (accessibleImages.length > 0) {
      return accessibleImages[0].path;
    }
    return images[0].path;
  }
  private onGoToAlbum = async (data: mediaCardServiceData) => {
    if (!this.controller?.Browser) {
      return;
    }
    const trackUri = data.media_content_id;
    const trackData = await this.controller.Browser.actions.actionGetTrack(
      trackUri,
      this.activeEntityConfig.entity_id,
    );
    const albumData = trackData.response.result.album;
    if (!albumData) {
      const toastData: ShowToastParameters = {
        message: `No album found for track!`,
      };
      fireToast(this, toastData);
      return;
    }
    const albumUri = albumData.uri;
    const collectionData: mediaCardAlbumData = {
      type: "album",
      media_artist: data.media_artist ?? ``,
      media_content_id: albumUri,
      media_image: albumData.image ?? ``,
      media_title: albumData.name,
    };
    this.controller.Browser.activeAlbumCollectionData = collectionData;
  };
  private async _getArtistDataForTrack(
    data: mediaCardServiceData,
  ): Promise<mediaCardArtistData | undefined> {
    if (!this.controller?.Browser) {
      return;
    }
    const trackData = await this.controller.Browser.actions.actionGetTrack(
      data.media_content_id,
      this.activeEntityConfig.entity_id,
    );
    const artists = trackData.response.result.artists;
    if (!artists?.length) {
      const toastData: ShowToastParameters = {
        message: `Can't go to artist- No artist found for ${data.type}.`,
      };
      fireToast(this, toastData);
      return;
    }
    const artist = artists[0] as Artist;
    const uri = artist.uri;
    const img = this.findImageFromMetadata(artist.metadata);
    if (!uri || !img) {
      const toastData: ShowToastParameters = {
        message: `Can't go to artist- No artist found for ${data.type}.`,
      };
      fireToast(this, toastData);
      return;
    }
    return {
      type: "artist",
      media_content_id: uri,
      media_image: img,
      media_title: artist.name,
    };
  }
  private async _getArtistDataForAlbum(
    data: mediaCardAlbumData,
  ): Promise<mediaCardArtistData | undefined> {
    if (!this.controller?.Browser) {
      return;
    }
    const albumData = await this.controller.Browser.actions.actionGetAlbumData(
      data.media_content_id,
      this.activeEntityConfig.entity_id,
    );
    const artists = albumData.response.artists;
    if (artists.length === 0) {
      const toastData: ShowToastParameters = {
        message: `Can't go to artist- Artist not found for ${data.type}.`,
      };
      fireToast(this, toastData);
      return;
    }
    const artist = artists[0];
    const uri = artist.uri;
    const img = this.findImageFromMetadata(artist.metadata);
    if (!uri || !img) {
      const toastData: ShowToastParameters = {
        message: `Can't go to artist- No artist found for ${data.type}.`,
      };
      fireToast(this, toastData);
      return;
    }
    return {
      type: "artist",
      media_content_id: uri,
      media_image: img,
      media_title: artist.name,
    };
  }

  private onGoToArtist = async (
    data: mediaCardAlbumData | mediaCardServiceData,
  ) => {
    if (!this.controller?.Browser) {
      return;
    }
    const artistData =
      data.type == "album"
        ? await this._getArtistDataForAlbum(data)
        : await this._getArtistDataForTrack(data);
    this.controller.Browser.activeArtistCollectionData = artistData;
  };
  private onGoToDynamicPlaylist = (data: mediaCardTracksData) => {
    if (!this.controller?.Browser) {
      return;
    }
    const playlistData: mediaCardTracksData = {
      type: "tracks",
      media_content_id: data.media_content_id,
      media_image: data.media_image,
      media_title: data.media_title,
      dynamic: true,
    };
    this.controller.Browser.activeTracksCollectionData = playlistData;
  };
  private onEnqueue = (
    data: mediaCardPlaylistData,
    enqueue: EnqueueOptions,
  ) => {
    if (!this.controller?.Browser?.actions) {
      return;
    }
    const contentId: string = data.media_content_id;
    const contentType = data.type;
    const user = this.controller.massUser;
    void this.controller.Browser.actions.actionEnqueueMedia(
      this.activeEntityConfig.entity_id,
      contentId,
      contentType,
      enqueue,
      user,
    );
  };
  private onSimilarTracksEnqueue = (
    contentIds: string[],
    enqueue: EnqueueOptions,
  ) => {
    if (!this.controller?.Browser?.actions) {
      return;
    }
    const user = this.controller.massUser;
    void this.controller.Browser.actions.actionEnqueueMedia(
      this.activeEntityConfig.entity_id,
      contentIds,
      "track",
      enqueue,
      user,
    );
  };

  // Wait for MA to accept the play request, then confirm (or report) it,
  // so a tap is never left without feedback
  private async withPlayFeedback(
    request: Promise<void>,
    target?: HTMLElement,
  ): Promise<boolean> {
    const title = (target as { config?: { title?: string } } | undefined)
      ?.config?.title;
    try {
      await request;
      const playing = getTranslation(
        "browser.toast.playing",
        this.hassUI,
      ) as string;
      this._fireToast(title ? `${playing}: ${title}` : playing);
      return true;
    } catch (error_) {
      const failed = getTranslation(
        "browser.toast.play_failed",
        this.hassUI,
      ) as string;
      const reason = (error_ as { message?: string } | undefined)?.message;
      this._fireToast(reason ? `${failed}: ${reason}` : failed);
      return false;
    }
  }
  private onServiceSelect = (
    data: mediaCardServiceData,
    target?: HTMLElement,
  ): Promise<void> | undefined => {
    if (!this.controller?.Browser?.actions) {
      return;
    }
    if (data.service) {
      return this.withPlayFeedback(
        this.controller.Browser.actions.actionPlayMediaFromService(
          data.service,
          this.activeEntityConfig.entity_id,
        ),
        target,
      ).then(() => {
        // resolve to void for CardSelectedService
      });
    }
    const defaultEnqueueOption =
      this.config?.media_browser.default_enqueue_option ??
      DEFAULT_MEDIA_BROWSER_CONFIG.default_enqueue_option;
    const enqueue = EnqueueConfigMap[defaultEnqueueOption];
    const user = this.controller.massUser;
    // Stay here with the card's spinner until MA has accepted the request
    // (several seconds for a group), then show the Player; on failure stay
    // put so the error toast is next to what was tapped.
    return this.withPlayFeedback(
      this.controller.Browser.actions.actionEnqueueMedia(
        this.activeEntityConfig.entity_id,
        data.media_content_id,
        data.media_content_type,
        enqueue,
        user,
      ),
      target,
    ).then((ok) => {
      if (ok) {
        this.onMediaSelectedAction();
      }
    });
  };
  private onItemSelect = (
    data: mediaCardItemData,
    target?: HTMLElement,
  ): Promise<void> | undefined => {
    if (!this.controller?.Browser?.actions) {
      return;
    }
    const user = this.controller.massUser;
    return this.withPlayFeedback(
      this.controller.Browser.actions.actionPlayMedia(
        this.activeEntityConfig.entity_id,
        data.media_content_id,
        data.media_content_type,
        user,
      ),
      target,
    ).then(() => {
      // resolve to void for CardSelectedService
    });
  };
  private onCollectionSelect = (data: mediaCardCollectionType) => {
    this.setPreviousSection();
    this.activeCollectionData = data;
    this.activeSubSection = "collection";
    if (SEARCH_SECTIONS.includes(this.activeSection)) {
      this.activeSection = "search-collection";
    }
    this.searchActivated = false;
    this.requestUpdate("collection", "selected");
  };
  private onSelect = (data: mediaCardData, target?: HTMLElement) => {
    const funcs = {
      item: this.onItemSelect,
      service: this.onServiceSelect,
      playlist: this.onCollectionSelect,
      album: this.onCollectionSelect,
      artist: this.onCollectionSelect,
      podcast: this.onCollectionSelect,
    };
    const function_ = funcs[data.type as string] as (
      data: mediaCardData,
      target?: HTMLElement,
    ) => Promise<void> | undefined;
    if (["playlist", "album", "artist"].includes(data.type)) {
      this.onCollectionSelect(data as mediaCardCollectionType);
      return;
    }
    return function_(data, target);
  };
  private onPlaylistEnqueue = (
    data: mediaCardPlaylistData,
    enqueue: EnqueueOptions,
  ) => {
    if (!this.controller?.Browser?.actions) {
      return;
    }
    const contentId: string = data.media_content_id;
    const contentType = "playlist";
    const user = this.controller.massUser;
    void this.controller.Browser.actions.actionEnqueueMedia(
      this.activeEntityConfig.entity_id,
      contentId,
      contentType,
      enqueue,
      user,
    );
  };
  private onSearchLibrarySelect = async () => {
    this.searchLibrary = !this.searchLibrary;
    await this.searchMedia();
  };
  private onSearchInput = (event_: TargetValueEventData) => {
    const value = event_.target.value.trim();
    if (value.length < SEARCH_TERM_MIN_LENGTH) {
      return;
    }
    this.searchTerm = value;
    if (this._searchTimeout) {
      try {
        clearTimeout(this._searchTimeout);
      } finally {
        this._searchTimeout = 0;
      }
    }
    this._searchTimeout = window.setTimeout(() => {
      this._searchTimeout = 0;
      void this.searchMedia();
    }, SEARCH_UPDATE_DELAY);
  };

  protected renderTitle(): TemplateResult {
    if (this.hiddenElements.media_browser.header_title) {
      return html``;
    }
    return html`<span slot="label" id="title">My Library</span>`;
  }
  protected renderSearchButton(): TemplateResult {
    if (this.hiddenElements.media_browser.search_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onSearchButtonPress}
        role="tonal"
        size="small"
        elevation="1"
        id="button-search"
        class="button min"
        slot="end"
      >
        <ha-svg-icon .path=${this.Icons.SEARCH} class="svg xs"></ha-svg-icon>
      </mpc-button>
    `;
  }
  protected renderSearchLibraryButton(): TemplateResult {
    if (SEARCH_SECTIONS.includes(this.activeSection)) {
      return html`
        <mpc-button
          .onPressService=${this.onSearchLibrarySelect}
          role="plain"
          size="small"
          elevation="-1"
          id="search-favorite-button"
          class="search-library-button button min"
        >
          <ha-svg-icon
            .path=${
              this.searchLibrary
                ? this.Icons.LIBRARY
                : this.Icons.LIBRARY_OUTLINED
            }
            class="svg xs menu"
          ></ha-svg-icon>
        </mpc-button>
      `;
    }
    return html``;
  }
  protected renderSearchBar() {
    if (!this.hassUI) {
      return;
    }
    const stylesBaseUrl =
      "https://cdn.jsdelivr.net/npm/@shoelace-style/shoelace@2.20.1/cdn/themes/";
    const darkMode = this.hassUI.themes.darkMode;
    const stylesUrl = stylesBaseUrl + (darkMode ? "dark.css" : "light.css");
    const placeholder = getTranslation(
      "browser.search.placeholder",
      this.hassUI,
    ) as string;
    return html`
      <span slot="end" id="search-input">
        <link rel="stylesheet" href="${stylesUrl}" />
        <sl-input
          placeholder="${placeholder}"
          type="search"
          class="${darkMode ? `sl-theme-dark` : `sl-theme-light`}"
          inputmode="search"
          size="medium"
          clearable
          pill
          @sl-input=${this.onSearchInput}
        >
          <span slot="suffix">
            <div id="search-options">${this.renderSearchLibraryButton()}</div>
          </span>
        </sl-input>
      </span>
    `;
  }
  protected renderBackButton(): TemplateResult {
    const hide = this.hiddenElements.media_browser.back_button;
    if (hide) {
      return html``;
    }
    return html`
      <span slot="start" id="back-button">
        <mpc-button
          .onPressService=${this.onBack}
          role="filled"
          size="small"
          elevation="1"
          id="button-back"
          class="button min"
        >
          <ha-svg-icon
            .path=${this.Icons.ARROW_LEFT}
            class="header-icon"
          ></ha-svg-icon>
        </mpc-button>
      </span>
    `;
  }
  protected renderCollectionHeader(): TemplateResult {
    return html`
      <mpc-section-header>
        ${this.renderBackButton()} ${this.renderTitle()}
        ${this.renderSearchButton()}
      </mpc-section-header>
    `;
  }
  protected renderSearchHeader(): TemplateResult {
    return html`
      <mpc-section-header id="search">
        ${this.renderBackButton()} ${this.renderSearchBar()}
      </mpc-section-header>
    `;
  }
  protected renderBaseHeader(): TemplateResult {
    return html`
      <mpc-section-header>
        ${this.renderTitle()} ${this.renderSearchButton()}
      </mpc-section-header>
    `;
  }
  protected renderHeader(): TemplateResult {
    if (this.hiddenElements.media_browser.header) {
      return html``;
    }
    if (SEARCH_SECTIONS.includes(this.activeSection)) {
      return this.renderSearchHeader();
    }
    if (["collection", "drill"].includes(this.activeSubSection)) {
      return this.renderCollectionHeader();
    }
    return this.renderBaseHeader();
  }
  protected renderChip(chip: BrowserChip): TemplateResult {
    if (!chip.enabled) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${() => {
          this.onMediaTypeSelection(chip.name);
        }}
        role="${this.mediaType == chip.name ? `filled` : `accent`}"
        size="small"
        elevation="1"
        class="button chip"
      >
        <ha-svg-icon
          class="chip-icon"
          slot="start"
          .path=${chip.icon}
        ></ha-svg-icon>
        <div class="chip-title">${chip.title}</div>
      </mpc-button>
    `;
  }
  protected renderChips(): TemplateResult {
    if (
      !this.cards ||
      SEARCH_SECTIONS.includes(this.activeSection) ||
      this.activeSubSection == "collection" ||
      (this.activeSubSection == "drill" && !this.drillFollowsChips) ||
      this.hiddenElements.media_browser.chips ||
      !this.config
    ) {
      return html``;
    }
    const chips = this.chips;
    const chipsHtml = this.config.media_browser.chip_sort.map((chipName) => {
      const chip = chips[chipName];
      return this.renderChip(chip);
    });
    return html`
      <div id="subsection-buttons">
        <div class="button-group chips">${chipsHtml}</div>
      </div>
    `;
  }
  protected renderTracksView = (): TemplateResult => {
    return html`
      <mpc-collection-tracks-view
        class="collection-view"
        .collectionData=${this.activeCollectionData}
        .onEnqueueAction=${this.onPlaylistEnqueue}
        .onTracksEnqueueAction=${this.onSimilarTracksEnqueue}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
        .onGoToArtistAction=${this.onGoToArtist}
        .onGoToAlbumAction=${this.onGoToAlbum}
      ></mpc-collection-tracks-view>
    `;
  };
  protected renderAlbumView = (): TemplateResult => {
    return html`
      <mpc-collection-album-view
        class="collection-view"
        .collectionData=${this.activeCollectionData}
        .onEnqueueAction=${this.onPlaylistEnqueue}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
        .onGoToArtistAction=${this.onGoToArtist}
      ></mpc-collection-album-view>
    `;
  };
  protected renderArtistView = (): TemplateResult => {
    return html`
      <mpc-collection-artist-view
        class="collection-view"
        .collectionData=${this.activeCollectionData}
        .onEnqueueAction=${this.onPlaylistEnqueue}
        .onCollectionSelectAction=${this.onSelect}
        .onCollectionDrillAction=${this.onDrillDown}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
      ></mpc-collection-artist-view>
    `;
  };
  protected renderPodcastView = (): TemplateResult => {
    return html`
      <mpc-collection-podcast-view
        class="collection-view"
        .collectionData=${this.activeCollectionData}
        .onEnqueueAction=${this.onPlaylistEnqueue}
      ></mpc-collection-podcast-view>
    `;
  };
  protected renderPlaylistView = (): TemplateResult => {
    return html`
      <mpc-collection-playlist-view
        class="collection-view"
        .collectionData=${this.activeCollectionData}
        .onEnqueueAction=${this.onPlaylistEnqueue}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
        .onGoToArtistAction=${this.onGoToArtist}
        .onGoToAlbumAction=${this.onGoToAlbum}
      ></mpc-collection-playlist-view>
    `;
  };
  protected renderCollectionView(): DirectiveResult {
    if (!this.activeCollectionData) {
      return html``;
    }
    const collectionType = this.activeCollectionData.type;
    return cache(
      {
        album: this.renderAlbumView,
        artist: this.renderArtistView,
        playlist: this.renderPlaylistView,
        podcast: this.renderPodcastView,
        tracks: this.renderTracksView,
      }[collectionType](),
    );
  }
  protected renderCustomSections(): DirectiveResult {
    const sections = this.customSections;
    if (sections.length === 0) {
      return html``;
    }
    return sections.map((section) => {
      return html`
        <div class="browser-card-section custom-section">
          <mpc-browser-cards
            title="${section.name}"
            direction="horizontal"
            .onEnqueueAction=${this.onEnqueue}
            .onSelectAction=${this.onSelect}
            .onDrillAction=${this.onDrillDown}
            .cards=${section.cards}
            section-type="recommendation"
            id=${section.name}
          ></mpc-browser-cards>
        </div>
      `;
    });
  }
  protected renderRecommendations(): DirectiveResult {
    if (!this.config?.media_browser.recommendations.enabled) {
      return html``;
    }
    const recs = this.recommendations;
    return recs.map((rec) => {
      return html`
        <div class="browser-card-section recommendations">
          <mpc-browser-cards
            title="${rec.title}"
            .titleIcon=${this.Icons.SUGGESTIONS}
            direction="horizontal"
            .onEnqueueAction=${this.onEnqueue}
            .onSelectAction=${this.onSelect}
            .onDrillAction=${this.onDrillDown}
            .cards=${rec.items}
            .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
            .onGoToArtistAction=${this.onGoToArtist}
            .onGoToAlbumAction=${this.onGoToAlbum}
            section-type="recommendation"
            id=${rec.title}
          ></mpc-browser-cards>
        </div>
      `;
    });
  }
  protected renderDrillDown(): DirectiveResult {
    return html`
      <div class="browser-card-section drill">
        <mpc-browser-cards
          title=${this.drillTitle}
          .titleIcon=${this.drillIcon}
          direction="vertical"
          .onEnqueueAction=${this.onEnqueue}
          .onSelectAction=${this.onSelect}
          .cards=${this.drillCards}
          .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
          .onGoToArtistAction=${this.onGoToArtist}
          .onGoToAlbumAction=${this.onGoToAlbum}
          section-type="drill"
        ></mpc-browser-cards>
      </div>
    `;
  }
  protected renderSearchSection(
    translationKey: string,
    id: string,
    cards: MediaCardItem[] | undefined | null,
  ): TemplateResult {
    if (!cards || cards.length === 0) {
      return html``;
    }
    const translation = getTranslation(translationKey, this.hassUI);
    return html`
      <mpc-browser-cards
        title="${translation}"
        id="${id}"
        section-type="search"
        .cards=${cards}
        direction="horizontal"
        .onEnqueueAction=${this.onEnqueue}
        .onSelectAction=${this.onSelect}
        .onDrillAction=${this.onDrillDown}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
        .onGoToArtistAction=${this.onGoToArtist}
        .onGoToAlbumAction=${this.onGoToAlbum}
      ></mpc-browser-cards>
    `;
  }
  protected renderSearch(): DirectiveResult {
    if (this.searchLoading) {
      return html`
        <div class="browser-card-section search">
          <mpc-browser-cards
            title=""
            id=""
            section-type="search"
            hide-drilldown
            .cards=${[]}
            .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
            .onGoToArtistAction=${this.onGoToArtist}
            .onGoToAlbumAction=${this.onGoToAlbum}
            skeleton
          ></mpc-browser-cards>
        </div>
      `;
    }
    if (!this.cards) {
      return html``;
    }
    const cards = this.cards.search;
    const searchOrder =
      this.config?.media_browser.search_sort ?? DEFAULT_CHIP_SORT;
    const cardsHtml = searchOrder.map((item) => {
      const translationKey = MEDIA_TYPE_TRANSLATION_KEYS[item];
      const mediaCards = cards[item];
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if ((mediaCards?.length ?? 0) > 0) {
        return this.renderSearchSection(translationKey, item, mediaCards);
      }
      return html``;
    });
    return html` <div class="browser-card-section search">${cardsHtml}</div> `;
  }
  protected renderRecentsCards(): DirectiveResult {
    if (!this.config) {
      return html``;
    }
    const recentsMediaTypeConfig = this.getMediaTypeRecentsConfig();
    if (
      !this.config.media_browser.recents.enabled ||
      !recentsMediaTypeConfig.enabled
    ) {
      return html``;
    }
    return html`
      <div class="browser-card-section recents">
        <mpc-browser-cards
          title="${this.recentsTitle()}"
          .titleIcon=${this.Icons.RECENTS}
          id="recents"
          direction="horizontal"
          .onEnqueueAction=${this.onEnqueue}
          .onSelectAction=${this.onSelect}
          .onDrillAction=${this.onDrillDown}
          .cards=${this.recentsCards}
          .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
          .onGoToArtistAction=${this.onGoToArtist}
          .onGoToAlbumAction=${this.onGoToAlbum}
          section-type="recent"
        ></mpc-browser-cards>
      </div>
    `;
  }
  protected renderFavoritesCards(): DirectiveResult {
    if (!this.config) {
      return html``;
    }
    const favoritesMediaTypeConfig = this.getMediaTypeFavoriteConfig();
    if (
      !this.config.media_browser.favorites.enabled ||
      !favoritesMediaTypeConfig.enabled
    ) {
      return html``;
    }
    return html`
      <div class="browser-card-section favorites">
        <mpc-browser-cards
          title="${this.favoritesTitle()}"
          .titleIcon=${this.Icons.HEART}
          id="favorite"
          direction="horizontal"
          .onEnqueueAction=${this.onEnqueue}
          .onSelectAction=${this.onSelect}
          .onDrillAction=${this.onDrillDown}
          .cards=${this.favoriteCards}
          .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylist}
          .onGoToArtistAction=${this.onGoToArtist}
          .onGoToAlbumAction=${this.onGoToAlbum}
          section-type="favorite"
        ></mpc-browser-cards>
      </div>
    `;
  }

  protected renderBrowserCards(): DirectiveResult {
    if (this.searchActivated && this.activeSubSection != "drill-search") {
      return this.renderSearch();
    }
    const isCollectionView =
      this.activeSubSection == "collection" &&
      !SEARCH_SECTIONS.includes(this.activeSection);
    if (isCollectionView) {
      return this.renderCollectionView();
    }
    const isDrillDown = ["drill", "drill-search"].includes(
      this.activeSubSection,
    );
    if (isDrillDown) {
      return this.renderDrillDown();
    }
    return html`
      <div class="browser-cards">
        ${this.renderFavoritesCards()} ${this.renderRecentsCards()}
        ${this.renderCustomSections()} ${this.renderRecommendations()}
      </div>
    `;
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }
  protected render(): TemplateResult {
    return html`
      <div id="container" class="container">
        ${this.renderHeader()}
        <div id="mass-browser" class="mass-browser">
          ${this.renderChips()} ${this.renderBrowserCards()}
        </div>
      </div>
    `;
  }

  connectedCallback(): void {
    // eslint-disable-next-line listeners/no-missing-remove-event-listener
    this.addEventListener("cards-full-updated", this.onCardsUpdated);
    super.connectedCallback();
  }
  disconnectedCallback(): void {
    this.removeEventListener("cards-full-updated", this.onCardsUpdated);
    super.disconnectedCallback();
  }

  static get styles() {
    return styles;
  }
}
