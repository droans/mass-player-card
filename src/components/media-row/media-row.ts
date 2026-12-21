import { consume } from "@lit/context";
import {
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
  type CSSResultGroup,
} from "lit";
import { customElement, property, query, state } from "lit/decorators.js";

import { QueueItemSelectedService, QueueService } from "../../const/actions";
import { DefaultImageSizeNumeric, VibrationPattern } from "../../const/common";
import {
  activeEntityConfigContext,
  configContext,
  controllerContext,
  EntityConfig,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
} from "../../const/context";
import { Thumbnail } from "../../const/enums";
import { QueueItem, UIServicesHass } from "../../const/types";

import styles from "./media-row-styles";

import { Config, HiddenElementsConfig } from "../../config/config";
import { Icons } from "../../const/icons";
import { MassCardController } from "../../controller/controller";
import {
  getImageURLWithFallbacks,
  handleImageFallback,
  ImageURLWithFallbacks,
} from "../../utils/thumbnails";
import { jsonMatch, queueItemhasUpdated } from "../../utils/utility";

@customElement("mpc-queue-media-row")
export class MediaRow extends LitElement {
  @property({ attribute: "active-item", type: Boolean }) activeItem = false;

  @state() public images?: ImageURLWithFallbacks;
  @state() private actionButtonsExpanded = false;
  @state() private reconnected = false;

  @query("#action-buttons-div") actionsButtonDiv?: HTMLElement;
  @query("#action-buttons-headline") actionsButtonHeadline?: HTMLElement;

  @consume({ context: IconsContext }) public Icons!: Icons;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  private hide!: HiddenElementsConfig;
  @consume({ context: configContext, subscribe: true })
  protected cardConfig!: Config;
  @consume({ context: controllerContext, subscribe: true })
  protected controller?: MassCardController;

  public moveQueueItemDownService!: QueueService;
  public moveQueueItemNextService!: QueueService;
  public moveQueueItemUpService!: QueueService;
  public removeService!: QueueService;
  public selectedService!: QueueItemSelectedService;
  public showAlbumCovers = true;

  private _mediaItem!: QueueItem;
  private _entityConfig!: EntityConfig;
  private actionButtonsDisplayed = false;
  private actionButtonsFirstDisplayed = false;
  private _hassUIServices?: UIServicesHass;
  private _hasRequestedAllImages = false;

  @consume({ context: hassUIServicesContext, subscribe: false })
  private set hassUIServices(hass: UIServicesHass | undefined) {
    if (!hass) {
      return;
    }
    this._hassUIServices = hass;
    if (!this.images) {
      this.getTrackImage();
    }
  }
  private get hassUIServices() {
    return this._hassUIServices;
  }

  @consume({ context: activeEntityConfigContext, subscribe: true })
  public set entityConfig(config: EntityConfig | undefined) {
    if (jsonMatch(this._entityConfig, config) || !config) {
      return;
    }
    this._entityConfig = config;
    if (!this.images) {
      this.getTrackImage();
    }
  }
  public get entityConfig() {
    return this._entityConfig;
  }

  @property({ attribute: false })
  public set mediaItem(mediaItem: QueueItem | undefined) {
    if (!mediaItem) {
      return;
    }
    const currentQueueItemId = this.mediaItem?.queue_item_id;
    const newQueueItemId = mediaItem.queue_item_id;
    this._mediaItem = mediaItem;
    if (!this.images || currentQueueItemId != newQueueItemId) {
      this._hasRequestedAllImages = false;
      this.getTrackImage();
    }
  }
  public get mediaItem() {
    return this._mediaItem;
  }

  protected getTrackImage() {
    if (!this.mediaItem || (this.images && this._hasRequestedAllImages)) {
      return;
    }
    const track = this.mediaItem;
    const accessToken = this.controller?.ActivePlayer?.accessToken;
    const entityInfo = this.controller?.ActivePlayer?.entityInfo;
    const entryId = entityInfo?.status
      ? entityInfo.entries.mass_queue
      : undefined;
    const imgs = getImageURLWithFallbacks({
      hass: this.hassUIServices,
      mediaUri: track.media_content_id,
      mediaImage: track.media_image,
      configEntryId: entryId,
      token: accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.MEDIA_ROW,
    });
    this.images = imgs;
    if (this.hassUIServices && entryId && accessToken) {
      this._hasRequestedAllImages = true;
    }
  }

  private actionButtonsHidden() {
    return (
      !this.mediaItem?.show_action_buttons ||
      this.hide.queue.action_buttons ||
      (this.hide.queue.move_down_button &&
        this.hide.queue.move_next_button &&
        this.hide.queue.move_up_button &&
        this.hide.queue.remove_button)
    );
  }

  /* eslint-disable @typescript-eslint/no-unnecessary-condition */
  private callMoveItemUpService = (event_: Event) => {
    if (!this.mediaItem) {
      return;
    }
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Queue.ACTION_MOVE_UP);
    }
    event_.stopPropagation();
    this.moveQueueItemUpService(this.mediaItem.queue_item_id);
    this.changeActionButtonVisibility(false);
  };
  private callMoveItemDownService = (event_: Event) => {
    if (!this.mediaItem) {
      return;
    }
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Queue.ACTION_MOVE_DOWN);
    }
    event_.stopPropagation();
    this.moveQueueItemDownService(this.mediaItem.queue_item_id);
    this.changeActionButtonVisibility(false);
  };
  private callMoveItemNextService = (event_: Event) => {
    if (!this.mediaItem) {
      return;
    }
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Queue.ACTION_MOVE_NEXT);
    }
    event_.stopPropagation();
    this.moveQueueItemNextService(this.mediaItem.queue_item_id);
    this.changeActionButtonVisibility(false);
  };
  private callRemoveItemService = (event_: Event) => {
    if (!this.mediaItem) {
      return;
    }
    event_.stopPropagation();
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Queue.ACTION_REMOVE);
    }
    this.removeService(this.mediaItem.queue_item_id);
    this.changeActionButtonVisibility(false);
  };
  private callOnQueueItemSelectedService = (event_: PointerEvent) => {
    if (event_.button != 0) {
      return;
    }
    if (!this.mediaItem) {
      return;
    }
    this.selectedService(this.mediaItem.queue_item_id);
    this.changeActionButtonVisibility(false);
  };
  /* eslint-enable @typescript-eslint/no-unnecessary-condition */
  private changeActionButtonVisibility(visibility: boolean): void {
    const addClass = visibility ? `open` : `closed`;
    const removeClass = visibility ? `closed` : `open`;
    this.actionsButtonDiv?.classList.remove(removeClass);
    this.actionsButtonDiv?.classList.add(addClass);
    this.actionsButtonHeadline?.classList.remove(removeClass);
    this.actionsButtonHeadline?.classList.add(addClass);
    this.actionButtonsExpanded = visibility;
    this.actionButtonsDisplayed = true;
  }
  private onChevronSelected = () => {
    this.changeActionButtonVisibility(!this.actionButtonsExpanded);
    this.actionButtonsDisplayed = true;
    if (!this.actionsButtonDiv) {
      this.actionButtonsFirstDisplayed = true;
    }
  };

  protected shouldUpdate(_changedProperties: PropertyValues<this>): boolean {
    if (_changedProperties.has("mediaItem")) {
      const oldItem = _changedProperties.get("mediaItem") as QueueItem;
      return (
        _changedProperties.size > 1 ||
        queueItemhasUpdated(oldItem, this.mediaItem)
      );
    }
    return _changedProperties.size > 0;
  }

  private renderThumbnail(): TemplateResult {
    if (!this.mediaItem || !this.images) {
      return html``;
    }
    /* eslint-disable
          @typescript-eslint/no-unnecessary-condition
    */
    const imgs = [
      this.images.imageUrl,
      this.images.fallbackUrl,
      this.images.fallbackThumbnail,
    ];
    const played =
      !this.mediaItem.show_action_buttons && !this.mediaItem?.playing;
    /* eslint-enable
          @typescript-eslint/no-unnecessary-condition
    */
    if (this.showAlbumCovers && !this.hide.queue.album_covers) {
      return html`
        <img
          class="thumbnail ${played ? "disabled" : ""}"
          slot="start"
          src="${this.images.imageUrl}"
          @error=${handleImageFallback(imgs)}
          loading="lazy"
        />
      `;
    }
    return html``;
  }
  private renderTitle(): TemplateResult {
    const played =
      !this.mediaItem?.show_action_buttons && !this.mediaItem?.playing;
    return html`
      <div
        class="title track
        ${played ? "disabled" : ""}"
      >
        ${this.mediaItem?.media_title}
      </div>
    `;
  }
  private renderArtist(): TemplateResult {
    if (this.hide.queue.artist_names) {
      return html``;
    }
    const played =
      !this.mediaItem?.show_action_buttons && !this.mediaItem?.playing;
    return html`
      <div
        class="title artist
        ${played ? "disabled" : ""}"
      >
        ${this.mediaItem?.media_artist}
      </div>
    `;
  }
  private renderChevron(): TemplateResult {
    if (this.actionButtonsHidden() || !this.mediaItem?.show_action_buttons) {
      return html``;
    }
    // same outlined "more" button as album/playlist rows; X while open
    const icon = this.actionButtonsExpanded
      ? this.Icons.CLOSE
      : this.Icons.OVERFLOW;
    return html`
      <div
        class="chevron-div"
        slot="end"
        @click=${(event_: Event) => {
          event_.stopImmediatePropagation();
        }}
      >
        <mpc-button
          .onPressService=${this.onChevronSelected}
          role="plain"
          size="small"
          elevation="-1"
          outlined
          class="chevron-button"
        >
          <ha-svg-icon class="chevron-icon" .path=${icon}></ha-svg-icon>
        </mpc-button>
      </div>
    `;
  }
  private renderActionButtons(): TemplateResult {
    if (
      this.actionButtonsHidden() ||
      (!this.actionButtonsDisplayed && !this.actionButtonsExpanded)
    ) {
      return html``;
    }
    return html`
      <div
        id="action-buttons-div"
        class="closed"
        @click=${(event_: Event) => {
          event_.stopPropagation();
        }}
      >
        <ha-list-item-base class="action-buttons-row" id="action-buttons-row">
          <div slot="headline" id="action-buttons-headline" class="closed">
            ${this.renderMoveNextButton()} ${this.renderMoveUpButton()}
            ${this.renderMoveDownButton()} ${this.renderRemoveButton()}
          </div>
        </ha-list-item-base>
      </div>
    `;
  }
  private renderMoveNextButton(): TemplateResult {
    if (
      this.hide.queue.move_next_button ||
      !this.mediaItem?.show_move_up_next
    ) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.callMoveItemNextService}
        role="tonal"
        size="small"
        elevation="1"
        class="action-button"
      >
        <ha-svg-icon
          slot="start"
          .path=${this.Icons.ARROW_PLAY_NEXT}
          class="svg-action-button"
        ></ha-svg-icon>
        Next
      </mpc-button>
    `;
  }
  private renderMoveUpButton(): TemplateResult {
    if (this.hide.queue.move_up_button || !this.mediaItem?.show_move_up_next) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.callMoveItemUpService}
        role="tonal"
        size="small"
        elevation="1"
        class="action-button"
      >
        <ha-svg-icon
          slot="start"
          .path=${this.Icons.ARROW_UP}
          class="svg-action-button"
        ></ha-svg-icon>
        Up
      </mpc-button>
    `;
  }
  private renderMoveDownButton(): TemplateResult {
    if (this.hide.queue.move_down_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.callMoveItemDownService}
        role="tonal"
        size="small"
        elevation="1"
        class="action-button"
      >
        <ha-svg-icon
          slot="start"
          .path=${this.Icons.ARROW_DOWN}
          class="svg-action-button"
        ></ha-svg-icon>
        Down
      </mpc-button>
    `;
  }
  private renderRemoveButton(): TemplateResult {
    if (this.hide.queue.remove_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.callRemoveItemService}
        role="tonal"
        size="small"
        elevation="1"
        class="action-button"
      >
        <ha-svg-icon
          slot="start"
          .path=${this.Icons.CLOSE}
          class="svg-action-button"
        ></ha-svg-icon>
        Remove
      </mpc-button>
    `;
  }

  render(): TemplateResult {
    const playing = this.mediaItem?.playing ? `active` : ``;
    const hideCovers = this.showAlbumCovers ? `` : `hide-covers`;
    return html`
      <ha-list-item-button
        class="button ${playing} ${hideCovers}"
        @click=${this.callOnQueueItemSelectedService}
        type="button"
      >
        ${this.renderThumbnail()}
        <span slot="headline" id="headline">
          ${this.renderTitle()} ${this.renderArtist()}
        </span>
        ${this.renderChevron()}
      </ha-list-item-button>
      ${this.renderActionButtons()}
    `;
  }
  static get styles(): CSSResultGroup {
    return styles;
  }

  protected updated(): void {
    if (this.reconnected && this.activeItem) {
      setTimeout(() => {
        this.scrollIntoView({ block: "start", behavior: "auto" });
      }, 25);
      this.reconnected = false;
    }
    if (this.actionButtonsDisplayed && this.actionButtonsFirstDisplayed) {
      this.actionButtonsFirstDisplayed = false;
      setTimeout(() => {
        this.changeActionButtonVisibility(true);
      }, 50);
    }
  }
  disconnectedCallback(): void {
    if (this.activeItem) {
      this.reconnected = false;
    }
  }

  connectedCallback(): void {
    if (this.activeItem) {
      this.reconnected = true;
    }
    super.connectedCallback();
  }
}
