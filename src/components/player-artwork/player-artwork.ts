import "@droans/webawesome/dist/components/carousel-item/carousel-item.js";
import type WaCarouselItem from "@droans/webawesome/dist/components/carousel-item/carousel-item.js";
import "@droans/webawesome/dist/components/carousel/carousel.js";
import type WaCarousel from "@droans/webawesome/dist/components/carousel/carousel.js";
import { consume } from "@lit/context";
import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, query, queryAll, state } from "lit/decorators.js";
import { Config } from "../../config/config";
import { DefaultImageSizeNumeric, VibrationPattern } from "../../const/common";
import {
  activeMediaPlayerContext,
  configContext,
  controllerContext,
  hassUIServicesContext,
  IconsContext,
  queueContext,
} from "../../const/context";
import { Thumbnail } from "../../const/enums";
import { Icons } from "../../const/icons";
import {
  ExtendedHassEntity,
  QueueItems,
  UIServicesHass,
} from "../../const/types";
import { MassCardController } from "../../controller/controller";
import {
  getImageURLWithFallbacks,
  handleImageFallback,
} from "../../utils/thumbnails";
import { delay, jsonMatch, playerHasUpdated } from "../../utils/utility";
import styles from "./player-artwork-styles";

@customElement("mpc-player-artwork")
export class MassPlayerArtwork extends LitElement {
  @state() private _activePlayer!: ExtendedHassEntity;
  @state() public _queue: QueueItems | null = null;

  @query("#carousel") private carouselElement?: WaCarousel;
  @query("#carousel-inactive") private inactiveCarouselElement?: WaCarousel;
  @query("#active-slide") private activeSlide?: WaCarouselItem;
  @queryAll("wa-carousel-item") private carouselItems?: WaCarouselItem[];

  @consume({ context: controllerContext, subscribe: true })
  private controller!: MassCardController;
  @consume({ context: IconsContext, subscribe: true })
  private Icons!: Icons;
  @consume({ context: configContext, subscribe: true })
  private config!: Config;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hass!: UIServicesHass;

  private _observer?: MutationObserver;
  private _interval!: number | undefined;
  private _intervalSet = false;
  private _intervalMs = 250;
  private _slidesInserted = false;
  private _pushingArtwork = false;
  private _touchActive = false;

  @consume({ context: activeMediaPlayerContext, subscribe: true })
  public set activePlayer(player: ExtendedHassEntity) {
    if (!playerHasUpdated(this._activePlayer, player)) {
      return;
    }
    this._activePlayer = player;
  }
  public get activePlayer() {
    return this._activePlayer;
  }

  @consume({ context: queueContext, subscribe: true })
  public set queue(queue: QueueItems | null) {
    if (queue) {
      queue = this._filterQueue(queue);
    }
    if (jsonMatch(this._queue, queue)) {
      return;
    }
    this._queue = queue;
    void this.pushQueueArtwork(queue);
  }
  public get queue() {
    return this._queue;
  }

  private getActiveIndex() {
    return (
      this.queue?.findIndex((item) => {
        return item.playing;
      }) ?? 0
    );
  }

  private _filterQueue(queue: QueueItems) {
    if (queue.length <= 10) {
      return queue;
    }
    const playIdx = queue.findIndex((item) => {
      return item.playing;
    });
    if (!(playIdx == 0) && !playIdx) {
      return queue.slice(0, 10);
    }
    const startIdx = Math.max(0, playIdx - 5);
    const endIdx = Math.min(queue.length, playIdx + 6);
    return queue.slice(startIdx, endIdx);
  }

  private _observerCB = () => {
    if (this._touchActive) {
      return;
    }
    const idx = this.getActiveIndex();
    this.delayedGoToSlide(idx);
  };

  private onSwipe = (idx: number) => {
    if (!this.queue?.length || idx == -1) {
      return;
    }
    const currentIdx = this.getActiveIndex();
    if (currentIdx != -1) {
      this.queue[currentIdx].playing = false;
    }
    this.queue[idx].playing = true;
    const item = this.queue[idx];
    const mediaContentId = item.media_content_id;
    if (mediaContentId == this.activePlayer.attributes.media_content_id) {
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Player.ACTION_SWIPE);
    }
    if (!this.controller.Queue) {
      return;
    }
    void this.controller.Queue.playQueueItem(item.queue_item_id);
  };

  private onPointerDown = () => {
    this._touchActive = true;
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("touchend", this.onPointerUp, { passive: true });
  };
  private onPointerUp = () => {
    setTimeout(() => {
      this._touchActive = false;
    }, 150);
    window.removeEventListener("pointerup", this.onPointerUp);
    void this._pointerUpCheckSwipe();
  };

  private _pointerUpCheckSwipe = async () => {
    if (!this.queue) {
      return;
    }
    await delay(100);
    if (!this.carouselItems) {
      return;
    }
    const slides = [...this.carouselItems];
    const activeSlide = slides.findIndex((item) => {
      return item.classList.contains("--in-view");
    });
    const previousSlide = this.queue.findIndex((item) => {
      return item.playing;
    });
    if (
      (!activeSlide && activeSlide != 0) ||
      (!previousSlide && previousSlide != 0)
    ) {
      return;
    }
    if (activeSlide != previousSlide) {
      this.onSwipe(activeSlide);
    }
  };

  private _intervalGoToSlide = () => {
    this.delayedGoToSlide(this.getActiveIndex());
  };
  private delayedGoToSlide(idx: number) {
    if (!this.carouselItems) {
      return;
    }
    const dataID = this.carouselItems[idx]?.dataset?.queueitem;
    if (!dataID) {
      return;
    }
    if (this._touchActive) {
      return;
    }
    const intersectingSlide = this.getIntersectingSlide();
    if (!intersectingSlide || !this.carouselElement) {
      return;
    }
    const intersectingDataId = intersectingSlide.dataset.queueitem;
    if (dataID == intersectingDataId) {
      return;
    }
    this.carouselElement.goToSlide(idx, "instant");
  }

  private getIntersectingSlide() {
    if (!this.carouselItems?.length) {
      return;
    }
    const firstSlide = this.carouselItems[0];
    const scrollContainer = firstSlide.assignedSlot?.parentElement;
    if (!scrollContainer) {
      return;
    }
    const scrollLeft = scrollContainer.scrollLeft;
    const scrollWidth = scrollContainer.offsetWidth;
    const scrollRight = scrollLeft + scrollWidth;
    const result = [...this.carouselItems].filter((item) => {
      const mid = item.offsetLeft + item.offsetWidth / 2;
      return mid >= scrollLeft && mid <= scrollRight;
    });
    if (result.length > 0) {
      return result[0];
    }
    return firstSlide;
  }

  protected async pushQueueArtwork(queue: QueueItems | null) {
    if (this._pushingArtwork) {
      return;
    }
    this._pushingArtwork = true;
    await delay(300);
    this._pushQueueArtwork(queue);
    this._pushingArtwork = false;
    const activeIdx = this.getActiveIndex();
    this.delayedGoToSlide(activeIdx);
  }
  protected _pushQueueArtwork(queue: QueueItems | null) {
    const activeIdx = this.getActiveIndex();
    if (!queue || (!activeIdx && activeIdx != 0) || !this.activeSlide) {
      return;
    }
    this.createAndDestroyCarouselItemsAsNeeded();
    queue.forEach((item, idx) => {
      const url = item.media_image;
      if (item.playing) {
        const attributes = this.activePlayer.attributes;
        const entityImage = attributes.entity_picture ?? url;
        const entityImageLocal = attributes.entity_picture_local ?? entityImage;
        const fallbacks: string[] = [];
        if (entityImage) {
          fallbacks.push(entityImage);
        }
        fallbacks.push(url);
        this.updateCarouselImg(
          idx,
          item.media_content_id,
          item.media_image,
          item.queue_item_id,
          fallbacks,
          true,
          entityImageLocal,
        );
      } else {
        this.updateCarouselImg(
          idx,
          item.media_content_id,
          item.media_image,
          item.queue_item_id,
        );
      }
    });
  }
  protected updateCarouselImg(
    index: number,
    mediaContentId: string,
    mediaImage: string,
    queueItemId: string,
    fallbacks: string[] = [],
    playing = false,
    imageUrl?: string,
  ) {
    const element = this.carouselElement?.querySelectorAll("img")[index];
    if (!element) {
      return;
    }
    const accessToken = this.controller.ActivePlayer?.accessToken;
    const entityInfo = this.controller.ActivePlayer?.entityInfo;
    const entryId = entityInfo?.status
      ? entityInfo.entries.mass_queue
      : undefined;
    const imgs = getImageURLWithFallbacks({
      hass: this.hass,
      mediaUri: mediaContentId,
      mediaImage,
      configEntryId: entryId,
      token: accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.ARTWORK,
    });
    if (imageUrl) {
      element.src = imageUrl;
    } else {
      const urlImg =
        imgs.imageUrl.length > 0 ? imgs.imageUrl : (imgs.fallbackUrl ?? ``);
      const imgOrFallback = urlImg.length > 0 ? urlImg : imgs.fallbackThumbnail;
      element.src = imgOrFallback;
    }
    const fallbackImages: (string | undefined | null)[] = [
      imgs.imageUrl,
      imgs.fallbackUrl,
      ...fallbacks,
      imgs.fallbackThumbnail,
    ];
    // eslint-disable-next-line unicorn/prefer-add-event-listener
    element.onerror = handleImageFallback(fallbackImages);
    element.parentElement?.setAttribute("data-queueitem", queueItemId);
    if (playing) {
      // the colour scheme is built from this image, so it must load even while the
      // player tab is hidden (a lazy image there never loads and the scheme never applies)
      element.loading = "eager";
      element.setAttribute("id", "img-playing");
      element.parentElement?.setAttribute("id", "active-slide");
    } else if (element.id) {
      element.id = "";
      element.removeAttribute("id");
      element.parentElement?.removeAttribute("id");
    }
  }

  private createAndDestroyCarouselItemsAsNeeded() {
    const slides = this.carouselItems;
    if (!slides || !this.queue) {
      return;
    }
    const artworkIdx = [...slides].findIndex((item) => {
      return item.id == "active-slide";
    });
    const slidesLength = slides.length;
    const actSlidesBefore = artworkIdx;
    const actSlidesAfter = slidesLength - artworkIdx - 1;

    const queueIdx = this.queue.findIndex((item) => {
      return item.playing;
    });
    const queueLength = this.queue.length;
    const requestSlidesBefore = queueIdx;
    const requestSlidesAfter = queueLength - queueIdx - 1;

    if (
      actSlidesBefore == requestSlidesBefore &&
      actSlidesAfter == requestSlidesAfter
    ) {
      return;
    }

    if (actSlidesBefore < requestSlidesBefore) {
      const insertBeforeCt = requestSlidesBefore - actSlidesBefore;
      this.insertSlides(insertBeforeCt, "start");
    } else if (actSlidesBefore > requestSlidesBefore) {
      const removeBeforeCt = actSlidesBefore - requestSlidesBefore;
      this.removeSlides(removeBeforeCt, "start");
    }

    if (actSlidesAfter < requestSlidesAfter) {
      const insertAfterCt = requestSlidesAfter - actSlidesAfter;
      this.insertSlides(insertAfterCt, "end");
    } else if (actSlidesAfter > requestSlidesAfter) {
      const removeAfterct = actSlidesAfter - requestSlidesAfter;
      this.removeSlides(removeAfterct, "end");
    }
  }

  private removeSlidesForInactiveCarousel() {
    if (!this.inactiveCarouselElement || !this.carouselItems) {
      return;
    }
    const elements = [...this.carouselItems];
    elements.forEach((item) => {
      const firstChild = item.firstElementChild;
      if (firstChild) {
        const tag = firstChild.tagName;
        if (tag.toLowerCase() != `ha-svg-icon`) {
          item.remove();
        }
      }
    });
  }

  private removeSlides(ct: number, direction: "start" | "end") {
    if (!this.carouselItems) {
      return;
    }
    const elements = [...this.carouselItems];
    const remove =
      direction == "start"
        ? elements.slice(0, ct)
        : elements.slice(elements.length - ct);
    remove.forEach((item) => {
      item.remove();
    });
  }

  private insertSlides(ct: number, direction: "start" | "end") {
    if (!this.carouselItems || !this.carouselElement) {
      return;
    }
    const rng = [...Array(ct).keys()];

    const insertBefore = this.carouselItems[0];
    rng.forEach(() => {
      const element = document.createElement("wa-carousel-item");
      const div = document.createElement("div");
      div.className = "slot";
      div.style = "overflow: hidden;";
      const img = document.createElement("img");
      img.loading = "lazy";
      div.append(img);
      element.append(div);
      if (direction == "start") {
        (this.carouselElement as WaCarousel).insertBefore(
          element,
          insertBefore,
        );
      } else {
        (this.carouselElement as WaCarousel).append(element);
      }
    });
  }

  protected renderEmptyQueue(): TemplateResult {
    return html`
      <wa-carousel-item>
        <ha-svg-icon
          .path=${this.Icons.ASLEEP}
          id="asleep"
        >
      </wa-carousel-item>
    `;
  }
  protected renderActiveItem(): TemplateResult {
    if (!this.queue?.length) {
      return this.renderEmptyQueue();
    }
    const activeItem = this.queue.find((item) => {
      return item.playing;
    });
    if (!activeItem) {
      return this.renderEmptyQueue();
    }
    const attributes = this.activePlayer.attributes;
    const entityPictureLocalUrl = attributes.entity_picture_local;
    const entityPictureUrl = attributes.entity_picture;
    const activePicture = activeItem.media_image;
    const fallbackImages = [
      entityPictureLocalUrl,
      entityPictureUrl,
      activePicture,
    ];
    const usedUrl = entityPictureLocalUrl ?? entityPictureUrl ?? activePicture;
    return html`
      <wa-carousel-item
        id="active-slide"
        data-queueitem="${activeItem.queue_item_id}"
      >
        <div class="slot">
          <img
            class="artwork"
            id="img-playing"
            src="${usedUrl}"
            loading="eager"
            @error=${handleImageFallback(fallbackImages)}
          />
        </div>
      </wa-carousel-item>
    `;
  }

  protected render(): TemplateResult {
    const size = this.config.panel ? ` panel` : ``;
    const hasActiveItem = this.queue?.some((item) => {
      return item.playing;
    });
    const inactiveQueueSuffix =
      this.queue?.length === 0 || !hasActiveItem ? `-inactive` : ``;
    return html`
      <wa-carousel
        id="carousel${inactiveQueueSuffix}"
        class="${size}"
        mouse-dragging
        @pointerdown=${this.onPointerDown}
      >
        ${this.renderActiveItem()}
      </wa-carousel>
    `;
  }
  protected updated(): void {
    if (this.activeSlide && this.queue && !this._slidesInserted) {
      this._slidesInserted = true;
      void this.pushQueueArtwork(this.queue);
    }
    if (!this._observer && this.carouselItems?.length && this.carouselElement) {
      this._observer = new MutationObserver(this._observerCB);
      this._observer.observe(this.carouselElement, {
        subtree: true,
        childList: true,
        attributes: true,
      });
    }
    if (
      !this._intervalSet &&
      this.carouselItems?.length &&
      this.carouselElement
    ) {
      this._intervalSet = true;
      this._interval = window.setInterval(() => {
        this._intervalGoToSlide();
      }, this._intervalMs);
    }
    if (this.inactiveCarouselElement && this.carouselItems) {
      this.removeSlidesForInactiveCarousel();
    }
    // The carousel only gets its "#carousel" id once something is playing.
    // If the card first rendered while idle, firstUpdated() found nothing,
    // so register it now: this starts the artwork colour scheme.
    const active = this.controller.ActivePlayer;
    if (
      this.carouselElement &&
      active &&
      active.carouselElement !== this.carouselElement
    ) {
      active.carouselElement = this.carouselElement;
    }
  }
  protected firstUpdated(): void {
    if (this.controller.ActivePlayer) {
      this.controller.ActivePlayer.carouselElement = this.carouselElement;
    }
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("touchend", this.onPointerUp);
    this._observer?.disconnect();

    if (this._interval) {
      try {
        clearInterval(this._interval);
      } finally {
        this._interval = undefined;
        this._intervalSet = false;
      }
    }
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
}
