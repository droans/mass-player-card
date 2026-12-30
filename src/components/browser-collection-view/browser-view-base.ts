import { consume } from "@lit/context";
import { html, LitElement, PropertyValues, TemplateResult } from "lit";
import { property, query, state } from "lit/decorators.js";
import { cache } from "lit/directives/cache.js";
import {
  Playlist,
  PodcastEpisode,
} from "mass-queue-types/packages/mass_queue/types/media-items";
import { Track, Tracks } from "mass-queue-types/packages/mass_queue/utils";
import { Config, HiddenElementsConfig } from "../../config/config";
import { HIDDEN_BUTTON_VALUE } from "../../config/media-browser";
import {
  CardEnqueueService,
  GoToAlbumService,
  GoToArtistService,
  GoToDynamicPlaylistService,
  SimilarTracksEnqueueService,
} from "../../const/actions";
import { DefaultImageSizeNumeric } from "../../const/common";
import {
  activeMediaPlayerContext,
  configContext,
  controllerContext,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
  useVibrantContext,
} from "../../const/context";
import { EnqueueOptions, Thumbnail } from "../../const/enums";
import { HaDropdownEventData } from "../../const/events";
import { Icons } from "../../const/icons";
import { getEnqueueButtons } from "../../const/media-browser";
import {
  ExtendedHassEntity,
  ListItemData,
  ListItems,
  mediaCardCollectionType,
  ShowToastParameters,
  UIServicesHass,
} from "../../const/types";
import { MassCardController } from "../../controller/controller";
import {
  getImageURLWithFallbacks,
  getThumbnail,
  handleImageFallback,
  ImageURLWithFallbacks,
} from "../../utils/thumbnails";
import { getTranslation } from "../../utils/translations";
import { fireToast, jsonMatch } from "../../utils/utility";
import "../lit-virtualizer/lit-virtualizer";
import "../marquee-text/marquee-text";
import "./browser-collection-track-row";

export class BrowserViewBase extends LitElement {
  @state() protected loading = false;

  @query("#title") protected titleElement?: HTMLElement;
  @query("#enqueue-button") protected enqueueElement?: HTMLElement;
  @query("#collection-image") protected imageDivElement?: HTMLElement;
  @query("lit-virtualizer") protected virtElement?: HTMLElement;
  @query("#virtualizer") protected virtDiv?: HTMLElement;
  @query("#tracks") protected tracksElement?: HTMLElement;
  @query("#tracks-padding") protected padElement?: HTMLElement;
  @query("#header") protected headerElement?: HTMLElement;

  @property({ attribute: false }) protected onGoToAlbumAction:
    GoToAlbumService | undefined;
  @property({ attribute: false }) protected onGoToArtistAction:
    GoToArtistService | undefined;
  @property({ attribute: false }) protected onGoToDynamicPlaylistAction:
    GoToDynamicPlaylistService | undefined;

  // Set which enqueue elements are hidden
  @consume({
    context: hiddenElementsConfigContext,
    subscribe: true,
  })
  protected hide!: HiddenElementsConfig;
  @consume({ context: configContext, subscribe: true })
  protected cardConfig!: Config;
  private _hassUIServices?: UIServicesHass | undefined;

  public onEnqueueAction!: CardEnqueueService;
  public onTracksEnqueueAction?: SimilarTracksEnqueueService;

  protected _collectionData?: mediaCardCollectionType | undefined;
  protected _activePlayer?: ExtendedHassEntity;
  protected _Icons?: Icons;
  protected enqueueControlElement!: HTMLElement;
  protected enqueueIconElement!: HTMLElement;
  protected animationsAdded = false;
  protected collectionImages?: ImageURLWithFallbacks;
  protected _enqueue_buttons!: ListItems;

  private _hasRequestedAllImages = false;

  // Make sure we're using the right icons
  @consume({ context: IconsContext, subscribe: true })
  protected set Icons(icons: Icons | undefined) {
    this._Icons = icons;
  }
  protected get Icons() {
    return this._Icons;
  }

  @consume({ context: hassUIServicesContext, subscribe: false })
  protected set hassUIServices(value: UIServicesHass | undefined) {
    this._hassUIServices = value;
    if (!this.collectionImages) {
      this.getCollectionImage();
    }
  }
  protected get hassUIServices(): UIServicesHass | undefined {
    return this._hassUIServices;
  }

  @state() public tracks?: Tracks | PodcastEpisode[];
  protected dynamicPlaylistMetadata?: Playlist;

  @consume({ context: useVibrantContext })
  protected useVibrant!: boolean;

  private _controller?: MassCardController | undefined;

  @consume({ context: controllerContext, subscribe: true })
  public set controller(value: MassCardController | undefined) {
    this._controller = value;
    if (!this.tracks?.length) {
      void this.getTracks();
    }
  }

  public get controller(): MassCardController | undefined {
    return this._controller;
  }

  @consume({ context: activeMediaPlayerContext, subscribe: true })
  public set activePlayer(player: ExtendedHassEntity | undefined) {
    if (player != this.activePlayer) {
      this._activePlayer = player;
    }
    if (!this.tracks?.length) {
      void this.getTracks();
    }
    if (!this.collectionImages) {
      this.getCollectionImage();
    }
  }
  public get activePlayer() {
    return this._activePlayer;
  }

  @property({ attribute: false })
  public set collectionData(data: mediaCardCollectionType | undefined) {
    if (jsonMatch(this.collectionData, data)) {
      return;
    }
    this._collectionData = data;
    this.tracks = undefined;
    this.collectionImages = undefined;
    this._hasRequestedAllImages = false;
    void this.getTracks();
    this.getCollectionImage();
  }
  public get collectionData() {
    return this._collectionData;
  }

  protected raiseToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  protected setHiddenElements() {
    this.updateEnqueueButtons();
  }
  protected async getTracks() {
    // Implemented by components
  }
  protected getCollectionImage() {
    if (
      !this.collectionData ||
      (this.collectionImages && this._hasRequestedAllImages)
    ) {
      return;
    }
    const accessToken = this.controller?.ActivePlayer?.accessToken;
    const entityInfo = this.controller?.ActivePlayer?.entityInfo;
    const entryId = entityInfo?.status
      ? entityInfo.entries.mass_queue
      : undefined;
    this.collectionImages = getImageURLWithFallbacks({
      hass: this.hassUIServices,
      mediaUri: this.collectionData.media_content_id,
      mediaImage: this.collectionData.media_image,
      configEntryId: entryId,
      token: accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.COLLECTION_IMAGE,
    });
    if (this.hassUIServices && entryId && accessToken) {
      this._hasRequestedAllImages = true;
    }
  }

  public get browserActions() {
    return this.controller?.Actions?.browserActions;
  }

  protected addScrollAnimation(transforms: Keyframe, element: HTMLElement) {
    const shrunkHdrHeight = (this.headerElement?.offsetHeight ?? 0) * (1 / 3);
    const scrollHeight = this.virtElement?.scrollHeight ?? 1;
    const duration = shrunkHdrHeight / scrollHeight;
    const keyframes = [
      {
        ...transforms,
        offset: duration,
      },
      {
        ...transforms,
        offset: 1,
      },
    ];
    /* eslint-disable
      @typescript-eslint/no-explicit-any,
      @typescript-eslint/no-unsafe-assignment,
      @typescript-eslint/no-unsafe-call,
      @typescript-eslint/no-unsafe-member-access,
    */
    const timeline = new (window as any).ScrollTimeline({
      source: this.virtDiv,
    });
    const animation = element.animate(keyframes, {
      timeline,
      direction: "normal",
      iterations: 1,
    });
    /* eslint-enable
      @typescript-eslint/no-explicit-any,
      @typescript-eslint/no-unsafe-assignment,
      @typescript-eslint/no-unsafe-call,
      @typescript-eslint/no-unsafe-member-access,
    */
    animation.play();
    return animation;
  }
  protected animateHeaderElement() {
    const kf = {
      height: "var(--view-header-min-height)",
    };
    this.addScrollAnimation(kf, this.headerElement as HTMLElement);
  }
  protected animateTracksElement() {
    const tracksKf = {
      top: "8em",
    };
    const paddingKf = {
      height: "4em",
    };
    this.addScrollAnimation(tracksKf, this.virtDiv as HTMLElement);
    this.addScrollAnimation(tracksKf, this.tracksElement as HTMLElement);
    this.addScrollAnimation(paddingKf, this.padElement as HTMLElement);
  }
  protected animateHeaderTitle() {
    const kf = {
      fontSize: "2em",
      fontWeight: "500",
      top: "0em",
    };
    this.addScrollAnimation(kf, this.titleElement as HTMLElement);
  }
  protected animateHeaderEnqueue() {
    const iconElement =
      this.enqueueElement?.shadowRoot?.querySelector(".svg-menu");
    const selectElement = this.enqueueElement?.shadowRoot
      ?.querySelector("#menu-select-menu")
      ?.shadowRoot?.querySelector(".select-anchor");
    if (iconElement) {
      this.enqueueIconElement = iconElement as HTMLElement;
      const iconKeyFrames = {
        height: "var(--header-collapsed-menu-icon-size)",
        width: "var(--header-collapsed-menu-icon-size)",
      };
      this.addScrollAnimation(iconKeyFrames, this.enqueueIconElement);
    }
    if (selectElement) {
      this.enqueueControlElement = selectElement as HTMLElement;

      const selectKeyFrames = {
        height: "var(--header-collapsed-menu-control-size)",
      };
      this.addScrollAnimation(selectKeyFrames, this.enqueueControlElement);
    }
  }
  protected animateHeaderImage() {
    const imgDivKf = {
      height: "var(--collection-image-div-collapsed-height)",
    };
    this.addScrollAnimation(imgDivKf, this.imageDivElement as HTMLElement);
  }

  protected enqueueTracks(enqueue: EnqueueOptions, shuffle: boolean) {
    if (
      !this.tracks ||
      !this.onTracksEnqueueAction ||
      this.collectionData?.type != "tracks"
    ) {
      return;
    }
    const contentIds = (this.tracks as Tracks).map((track) => {
      return track.media_content_id;
    });
    if (this.collectionData.dynamic) {
      if (!this.dynamicPlaylistMetadata?.uri) {
        throw new Error(`No dynamic playlist data found!`);
      }
      this.onTracksEnqueueAction(
        this.dynamicPlaylistMetadata.uri,
        enqueue,
        shuffle,
      );
      return;
    }
    this.onTracksEnqueueAction(contentIds, enqueue, shuffle);
  }

  protected onEnqueue = (event_: HaDropdownEventData) => {
    if (!this.collectionData) {
      return;
    }
    event_.stopPropagation();
    const target = event_.detail;
    const value = target.item.value;
    const option = value.split("-", 1)[0] as EnqueueOptions;
    const shuffle = value.endsWith("-shuffle");
    if (
      this.collectionData.type == "tracks" &&
      option != EnqueueOptions.RADIO
    ) {
      this.enqueueTracks(option, shuffle);
      return;
    }
    this.onEnqueueAction(this.collectionData, option, shuffle);
  };

  protected getGoToButtons(): ListItemData[] {
    if (!this.Icons) {
      return [];
    }
    const result: ListItemData[] = [];
    if (this.onGoToAlbumAction) {
      result.push({
        option: "go_to_album",
        icon: this.Icons.ALBUM,
        title: getTranslation(
          "player.label.go_to_album",
          this.hassUIServices,
        ) as string,
      });
    }
    if (this.onGoToArtistAction) {
      result.push({
        option: "go_to_artist",
        icon: this.Icons.ALBUM,
        title: getTranslation(
          "player.label.go_to_artist",
          this.hassUIServices,
        ) as string,
      });
    }
    if (this.onGoToDynamicPlaylistAction) {
      result.push({
        option: "go_to_dynamic_playlist",
        icon: this.Icons.ALBUM,
        title: getTranslation(
          "player.label.go_to_dynamic_playlist",
          this.hassUIServices,
        ) as string,
      });
    }
    return result;
  }
  protected updateEnqueueButtons() {
    if (!this.Icons) {
      return;
    }
    const defaultButtons = getEnqueueButtons(this.Icons, this.hassUIServices);
    const buttonMapping = HIDDEN_BUTTON_VALUE;
    const options = defaultButtons.filter((item) => {
      //eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const hideValue = buttonMapping[item.option];
      //eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      return !this.hide.media_browser[hideValue];
    });
    this._enqueue_buttons = options;
  }

  protected renderImage(): TemplateResult {
    const thumb = getThumbnail(this.hassUIServices, Thumbnail.PLAYLIST);
    const fallbackImages = [
      this.collectionImages?.imageUrl,
      this.collectionImages?.fallbackUrl,
      this.collectionImages?.fallbackThumbnail,
    ];
    const validImages = fallbackImages.filter(Boolean);
    const usedImage = validImages.length > 0 ? validImages[0] : thumb;
    return html`
      <img
        src="${usedImage}"
        id="img-header"
        class="thumbnail"
        @error=${handleImageFallback(fallbackImages)}
        loading="lazy"
      />
    `;
  }
  protected renderTitle(): TemplateResult {
    const unknownLabel = getTranslation(
      "browser.collections.label.unknown",
      this.hassUIServices,
    ) as string;
    const label = this.collectionData?.media_title ?? unknownLabel;
    return html`
      <mpc-marquee-text id="title">
        <div id="title-text">${label}</div>
      </mpc-marquee-text>
    `;
  }

  protected renderHeader(): TemplateResult {
    // Implemented by components
    return html``;
  }

  protected renderGoToAlbum(): TemplateResult {
    if (!this.Icons || !this.onGoToAlbumAction) {
      return html``;
    }
    return html``;
  }

  protected renderEnqueueButton(
    button: ListItemData,
    shuffle: boolean,
  ): TemplateResult {
    const dropdownHtml = html` <ha-dropdown-item
      class="enqueue option"
      value=${button.option}
    >
      <ha-svg-icon class="icon" slot="icon" .path=${button.icon}></ha-svg-icon>
      <div class="label">${button.title}</div>
    </ha-dropdown-item>`;
    if (!shuffle) {
      return dropdownHtml;
    }
    return html`
      <div class="dropdown-multi">
        ${dropdownHtml}
        <ha-dropdown-item
          class="enqueue shuffle"
          value="${button.option}-shuffle"
        >
          <ha-svg-icon class="icon" .path=${this.Icons?.SHUFFLE}></ha-svg-icon>
        </ha-dropdown-item>
      </div>
    `;
  }

  protected renderEnqueue(): TemplateResult {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!this?._enqueue_buttons?.length || !this.onEnqueueAction) {
      return html``;
    }
    const enqueueHtml = this._enqueue_buttons.map((button) => {
      return this.renderEnqueueButton(button, true);
    });
    const goToHtml = this.getGoToButtons().map((button) => {
      return this.renderEnqueueButton(button, false);
    });
    return html`
      <ha-dropdown
        id="enqueue-buttons"
        @wa-select=${this.onEnqueue}
        placement="bottom"
      >
        <mpc-button
          slot="trigger"
          class="enqueue-trigger"
          role="filled"
          elevation="1"
        >
          <ha-svg-icon
            class="svg-menu"
            .path=${this.Icons?.PLAY_CIRCLE}
          ></ha-svg-icon>
        </mpc-button>
        ${enqueueHtml} ${goToHtml}
      </ha-dropdown>
    `;
  }
  protected renderTrack(track: Track, divider: boolean) {
    return cache(html`
      <mpc-collection-track-row
        .track=${track}
        ?divider=${divider}
        .collectionURI=${this.collectionData?.media_content_id}
        .enqueueButtons=${this._enqueue_buttons}
        .onGoToArtistAction=${this.onGoToArtistAction}
        .onGoToAlbumAction=${this.onGoToAlbumAction}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylistAction}
      ></mpc-collection-track-row>
    `);
  }

  protected renderNoTracks(): TemplateResult {
    const translation = getTranslation(
      "browser.collections.label.no_tracks",
      this.hassUIServices,
    );
    return html`
      <div id="browser-view" style="height: 100%;">
        <div class="no-tracks div">
          <div class="no-tracks icon">
            <ha-svg-icon
              class="no-tracks svg"
              .path=${this.Icons?.SEARCH}
            ></ha-svg-icon>
          </div>
          <div class="no-tracks text">${translation}</div>
        </div>
      </div>
    `;
  }

  protected renderTracks(): TemplateResult {
    if (!this.tracks?.length && this.loading) {
      return html`
        <link
          href="https://cdn.jsdelivr.net/npm/beercss@4.0.20/dist/cdn/beer.min.css"
          rel="stylesheet"
        />
        <div id="browser-view" style="height: 100%;">
          <div class="shape loading-indicator extra"></div>
        </div>
      `;
    }
    if (!this.tracks?.length) {
      return this.renderNoTracks();
    }
    return html`
      <div id="virtualizer">
        <div id="tracks-padding"></div>
        <lit-virtualizer
          id="browser-view"
          .items=${this.tracks}
          .renderItem=${(item: Track) => {
            return this.renderTrack(item, true);
          }}
        ></lit-virtualizer>
      </div>
    `;
  }
  protected render(): TemplateResult {
    const vibrantClass = this.useVibrant ? `vibrant` : ``;
    const scrollClass = this.tracks?.length ? `` : `no-scroll`;
    return html`
      <div id="container" class="${vibrantClass}">
        <div id="header">
          ${this.renderHeader()}
        </div>
          <div id="tracks-container">
            <div id="tracks" class="${scrollClass}">
              ${this.renderTracks()}
            </div>
          </div>
        </div>
      </div>
    `;
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }

  protected updated(): void {
    if (!this.animationsAdded) {
      void this.testAnimation();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected async testAnimation(_delayMs = 50) {
    // Implemented by components
  }
}
