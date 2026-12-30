import "@droans/webawesome/dist/components/card/card.js";
import { consume } from "@lit/context";
import {
  CSSResultGroup,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import { html } from "lit/static-html.js";

import "../menu-button/menu-button";

import {
  CardEnqueueService,
  CardSelectedService,
  GoToAlbumService,
  GoToArtistService,
  GoToDynamicPlaylistService,
} from "../../const/actions";
import {
  activeEntityConfigContext,
  configContext,
  controllerContext,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
} from "../../const/context";
import {
  getEnqueueButtons,
  SHOW_ARTIST_SUBTITLE_SECTIONS,
} from "../../const/media-browser";
import {
  ListItemData,
  ListItems,
  mediaCardCollectionData,
  MediaCardItem,
  mediaCardServiceData,
  UIServicesHass,
} from "../../const/types";

import styles from "./media-card-styles";

import {
  Config,
  EntityConfig,
  HiddenElementsConfig,
} from "../../config/config";
import { HIDDEN_BUTTON_VALUE } from "../../config/media-browser";
import { DefaultImageSizeNumeric } from "../../const/common";
import { HaDropdownMenuElement } from "../../const/elements";
import { EnqueueOptions, Thumbnail } from "../../const/enums";
import { HaDropdownEventData } from "../../const/events";
import { Icons } from "../../const/icons";
import { MassCardController } from "../../controller/controller";
import {
  getImageURLWithFallbacks,
  getThumbnail,
  handleImageFallback,
  ImageURLWithFallbacks,
} from "../../utils/thumbnails";
import { getTranslation } from "../../utils/translations";

const MAX_POINTER_CLICK_HOLD_MOVEMENT_PX = 30;

@customElement("mpc-browser-media-card")
export class MediaCard extends LitElement {
  @property({ attribute: "direction", type: String })
  direction: "horizontal" | "vertical" = "horizontal";
  @property({ type: Boolean }) queueable = false;
  @property({ type: Boolean, attribute: "skeleton" }) skeleton = false;
  @property({ type: String, attribute: "size" }) size!: "medium" | "large";
  @property({ attribute: false }) onEnqueueAction!: CardEnqueueService;
  public onGoToArtistAction?: GoToArtistService;
  @property({ attribute: false })
  public onGoToAlbumAction?: GoToAlbumService;
  @property({ attribute: false })
  public onGoToDynamicPlaylistAction?: GoToDynamicPlaylistService;

  @state() renderDropdown = false;
  @state() private _icons!: Icons;
  @state() private _config!: MediaCardItem;
  @state() private images?: ImageURLWithFallbacks;

  public _hassUI?: UIServicesHass;

  private pointerDownX = 0;
  private pointerDownY = 0;

  @consume({ context: controllerContext, subscribe: true })
  private controller?: MassCardController;
  @consume({
    context: hiddenElementsConfigContext,
    subscribe: true,
  })
  private hide!: HiddenElementsConfig;
  @consume({
    context: activeEntityConfigContext,
    subscribe: true,
  })
  private activeEntityConfig?: EntityConfig;
  @consume({ context: configContext, subscribe: true })
  private cardConfig?: Config;

  @query("#enqueue-dropdown")
  dropdownElement?: HaDropdownMenuElement;

  public onSelectAction!: CardSelectedService;
  private timeout?: number;
  private holdDelayMs = 500;
  private _enqueueButtons?: ListItems;
  private _hasRequestedAllImages = false;
  private _pointerMoveEvent?: PointerEvent;

  @consume({ context: hassUIServicesContext, subscribe: true })
  public set hassUI(hass: UIServicesHass | undefined) {
    if (!hass) {
      return;
    }
    this._hassUI = hass;
    this.getThumbnail();
    this.updateHiddenElements();
  }
  public get hassUI() {
    return this._hassUI;
  }
  public set config(config: MediaCardItem | undefined) {
    if (!config || this._config == config) {
      return;
    }
    this._config = config;
    this.getThumbnail();
  }
  public get config() {
    return this._config;
  }

  private getThumbnail() {
    if (!this.config) {
      return;
    }
    if (this.images && this._hasRequestedAllImages) {
      return;
    }

    const accessToken = this.controller?.ActivePlayer?.accessToken;
    const entityInfo = this.controller?.ActivePlayer?.entityInfo;
    const entryId = entityInfo?.status
      ? entityInfo.entries.mass_queue
      : undefined;
    const data = this.config.data;
    if (data.type == "item" || data.type == "section" || !this.cardConfig) {
      this.images = {
        imageUrl: this.config.thumbnail,
        fallbackUrl: this.config.fallback,
        fallbackThumbnail: getThumbnail(this.hassUI, Thumbnail.CLEFT),
      };
      return;
    }
    const mediaImage = "media_image" in data ? data.media_image : ``;
    const imgs = getImageURLWithFallbacks({
      hass: this.hassUI,
      mediaUri: data.media_content_id,
      mediaImage,
      configEntryId: entryId,
      token: accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.MEDIA_CARD,
    });
    this.images = imgs;
    if (this.hassUI && entryId && accessToken) {
      this._hasRequestedAllImages = true;
    }
  }

  @consume({ context: IconsContext, subscribe: true })
  public set Icons(icons: Icons | undefined) {
    if (!icons) {
      return;
    }
    this._icons = icons;
    this.updateHiddenElements();
  }
  public get Icons() {
    return this._icons;
  }

  private canGoToArtist(): boolean {
    if (!this.config || !this.onGoToArtistAction) {
      return false;
    }
    const isAlbum = this.config.data.type == "album";
    const isTrack =
      this.config.data.type == "service" &&
      this.config.data.media_content_type == "track";
    return isAlbum || isTrack;
  }

  private canGoToAlbum(): boolean {
    if (!this.config || !this.onGoToAlbumAction) {
      return false;
    }
    const isTrack =
      this.config.data.type == "service" &&
      this.config.data.media_content_type == "track";
    return isTrack;
  }
  private canGoToDynamicPlaylist(): boolean {
    if (!this.config || !this.onGoToDynamicPlaylistAction) {
      return false;
    }
    const itemType = this.config.data.type;
    return (
      itemType == "album" ||
      itemType == "artist" ||
      itemType == "playlist" ||
      itemType == "tracks"
    );
  }

  private subtitlesEnabled(): boolean {
    const sectionAllowsSubtitles = SHOW_ARTIST_SUBTITLE_SECTIONS.includes(
      this.config?.data.type ?? ``,
    );
    const subtitlesEnabled =
      this.cardConfig?.media_browser.show_artist_subtitles;
    if (sectionAllowsSubtitles && subtitlesEnabled) {
      const _data = this.config?.data as mediaCardCollectionData | undefined;
      return (_data?.media_artist ?? "").length > 0;
    }
    return false;
  }

  private updateHiddenElements() {
    this.updateEnqueueButtons();
  }
  private updateEnqueueButtons() {
    if (!this.hassUI || !this.Icons) {
      return;
    }
    const defaultButtons = getEnqueueButtons(this.Icons, this.hassUI);
    const buttonMapping = HIDDEN_BUTTON_VALUE;
    const options = defaultButtons.filter((item) => {
      //eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const hideValue = buttonMapping[item.option];
      //eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      return !this.hide[hideValue];
    });
    this._enqueueButtons = options;
  }
  private goToArtist() {
    if (!this.onGoToArtistAction) {
      return;
    }
    if (
      this.config?.data.type == "album" ||
      this.config?.data.type == "service"
    ) {
      void this.onGoToArtistAction(this.config.data);
    }
  }
  private goToAlbum() {
    if (!this.onGoToAlbumAction || !this.config) {
      return;
    }
    if (this.canGoToAlbum()) {
      void this.onGoToAlbumAction(this.config.data as mediaCardServiceData);
    }
  }
  private goToDynamicPlaylist() {
    if (!this.onGoToDynamicPlaylistAction) {
      return;
    }
    const data = this.config?.data;
    if (
      data?.type == "album" ||
      data?.type == "artist" ||
      data?.type == "playlist" ||
      data?.type == "tracks"
    ) {
      this.onGoToDynamicPlaylistAction(data);
    }
  }
  private onEnqueueSelect = (event_: HaDropdownEventData) => {
    event_.stopPropagation();
    if (this.skeleton) {
      return;
    }
    const target = event_.detail;
    const value = target.item.value;
    if (value == "go_to_album") {
      this.goToAlbum();
    } else if (value == "go_to_dynamic_playlist") {
      this.goToDynamicPlaylist();
    } else if (value == "go_to_artist") {
      this.goToArtist();
    } else {
      const shouldShuffle = value.endsWith(`-shuffle`);
      const option = value.split("-", 1)[0] as EnqueueOptions;
      this.onEnqueueAction(this._config.data, option, shouldShuffle);
    }
  };
  private wasPointerMoved(endX: number, endY: number): boolean {
    const movementX = Math.abs(endX - this.pointerDownX);
    const movementY = Math.abs(endY - this.pointerDownY);
    const totalMovement = Math.hypot(movementX, movementY);
    return totalMovement > MAX_POINTER_CLICK_HOLD_MOVEMENT_PX;
  }
  private onHold = () => {
    if (this.dropdownElement) {
      this.dropdownElement.open = true;
      return;
    }
    this.removePointerEvents();
    if (
      !this._pointerMoveEvent ||
      this.wasPointerMoved(
        this._pointerMoveEvent.clientX,
        this._pointerMoveEvent.clientY,
      )
    ) {
      return;
    }
    this._pointerMoveEvent = undefined;
    this.pointerDownX = 0;
    this.pointerDownY = 0;
    this.renderDropdown = true;
    this.updateEnqueueButtons();
  };
  private onPointerMove = (event_: PointerEvent) => {
    this._pointerMoveEvent = event_;
  };
  private onPointerDown = (event_: PointerEvent) => {
    event_.stopImmediatePropagation();
    if (event_.button != 0) {
      return;
    }
    this.addPointerEvents();
    this.pointerDownX = event_.clientX;
    this.pointerDownY = event_.clientY;
    this.timeout = window.setTimeout(() => {
      if (!this.timeout) {
        return;
      }
      this.timeout = undefined;
      this.onHold();
    }, this.holdDelayMs);
  };
  private onPointerUp = (event_: PointerEvent) => {
    event_.stopImmediatePropagation();
    this.removePointerEvents();
    if (event_.button != 0) {
      return;
    }
    if (!this.timeout) {
      return;
    }
    clearTimeout(this.timeout);
    this.timeout = undefined;
    if (
      !this._pointerMoveEvent ||
      !this.wasPointerMoved(event_.clientX, event_.clientY)
    ) {
      this.onSelect(event_);
    }
  };
  private onSelect = (event_: PointerEvent) => {
    if (event_.button != 0) {
      return;
    }
    if (this.skeleton) {
      return;
    }
    this.onSelectAction(this._config.data, this);
  };
  private removePointerEvents() {
    document.body.removeEventListener("pointerup", this.onPointerUp);
    document.body.removeEventListener("pointermove", this.onPointerMove);
  }
  private addPointerEvents() {
    document.body.addEventListener("pointerup", this.onPointerUp);
    document.body.addEventListener("pointermove", this.onPointerMove);
  }
  protected renderEnqueueButton(button: ListItemData): TemplateResult {
    return html`
      <div class="dropdown-multi">
        <ha-dropdown-item class="enqueue option" value=${button.option}>
          <ha-svg-icon
            class="icon"
            slot="icon"
            .path=${button.icon}
          ></ha-svg-icon>
          <div class="label">${button.title}</div>
        </ha-dropdown-item>
        <ha-dropdown-item
          class="enqueue shuffle"
          value="${button.option}-shuffle"
        >
          <ha-svg-icon class="icon" .path=${this.Icons?.SHUFFLE}></ha-svg-icon>
        </ha-dropdown-item>
      </div>
    `;
  }
  protected renderGoToDynamicPlaylistMenuItem(): TemplateResult {
    if (!this.Icons || !this.canGoToDynamicPlaylist()) {
      return html``;
    }
    const translation = getTranslation(
      `player.label.go_to_dynamic_playlist`,
      this.hassUI,
    );
    return html`
      <ha-dropdown-item class="enqueue" value="go_to_dynamic_playlist">
        <ha-svg-icon
          class="icon"
          slot="icon"
          .path=${this.Icons.PLAYLIST}
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderGoToAlbumMenuItem(): TemplateResult {
    if (!this.Icons || !this.canGoToAlbum()) {
      return html``;
    }
    const translation = getTranslation(`player.label.go_to_album`, this.hassUI);
    return html`
      <ha-dropdown-item class="enqueue" value="go_to_album">
        <ha-svg-icon
          class="icon"
          slot="icon"
          .path=${this.Icons.ALBUM}
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderGoToArtistMenuItem(): TemplateResult {
    if (!this.Icons || !this.canGoToArtist()) {
      return html``;
    }
    const translation = getTranslation(
      `player.label.go_to_artist`,
      this.hassUI,
    );
    return html`
      <ha-dropdown-item class="enqueue" value="go_to_artist">
        <ha-svg-icon
          class="icon"
          slot="icon"
          .path=${this.Icons.ARTIST}
        ></ha-svg-icon>
        ${translation}
      </ha-dropdown-item>
    `;
  }
  protected renderCardMenu(): TemplateResult {
    if (!this._enqueueButtons?.length || !this.renderDropdown) {
      return html``;
    }
    const enqueueHtml = this._enqueueButtons.map((button) => {
      return this.renderEnqueueButton(button);
    });
    return html`
      <ha-dropdown
        id="enqueue-dropdown"
        @wa-select=${this.onEnqueueSelect}
        placement="bottom"
        open
      >
        <button class="hidden" slot="trigger"></button>
        ${enqueueHtml} ${this.renderGoToAlbumMenuItem()}
        ${this.renderGoToArtistMenuItem()}
        ${this.renderGoToDynamicPlaylistMenuItem()}
      </ha-dropdown>
    `;
  }
  protected renderThumbnail() {
    const thumb = getThumbnail(this.hassUI, Thumbnail.DISC);
    const fallbackImages = [
      this.images?.imageUrl,
      this.images?.fallbackUrl,
      this.images?.fallbackThumbnail,
      thumb,
    ];
    return html`
      <img
        id="thumbnail-img"
        slot="media"
        class="wa-grid ${this.size}"
        src="${this.images?.imageUrl}"
        @error=${handleImageFallback(fallbackImages)}
        loading="lazy"
      />
    `;
  }
  protected renderTitle() {
    if (this.hide.media_browser.titles) {
      return html``;
    }
    return html`
      <div id="title-div">${this.config?.title} ${this.generateSubtitle()}</div>
    `;
  }
  private generateSubtitle(): TemplateResult {
    if (!this.subtitlesEnabled()) {
      return html``;
    }
    const _config = this.config?.data as mediaCardCollectionData;
    return html` <div id="subtitle-div">${_config.media_artist}</div> `;
  }
  private generateSkeleton(): TemplateResult {
    return html`
      <wa-skeleton
        id="skeleton"
        effect="sheen"
        class="media-card"
      ></wa-skeleton>
    `;
  }
  private generateCard(): TemplateResult {
    return html`
      <wa-card
        class="media-card"
        @pointerdown=${this.onPointerDown}
        slot="trigger"
      >
        <div slot="media" id="media">${this.renderThumbnail()}</div>
        ${this.renderTitle()}
      </wa-card>
      ${this.renderCardMenu()}
    `;
  }
  protected render() {
    return html`
      <div id="container-outer">
        <div id="container">
          ${this.skeleton ? this.generateSkeleton() : this.generateCard()}
        </div>
      </div>
    `;
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
}
