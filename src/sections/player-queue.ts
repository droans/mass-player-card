import { consume } from "@lit/context";
import { LovelaceCard } from "custom-card-helpers";
import {
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
  type CSSResultGroup,
} from "lit";
import { customElement, query, state } from "lit/decorators.js";
import "../components/lit-virtualizer/lit-virtualizer";
import "../components/media-row/media-row";
import "../components/section-header/section-header";

import { QueueConfig, QueueConfigErrors } from "../config/player-queue";

import {
  activeEntityConfigContext,
  configContext,
  controllerContext,
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
  queueContext,
} from "../const/context";
import { QueueItem, QueueItems, UIServicesHass } from "../const/types";

import { PlayerRow } from "../components/player-row/player-row";
import { Config, EntityConfig, HiddenElementsConfig } from "../config/config";
import { Sections } from "../const/enums";
import { Icons } from "../const/icons";
import { MassCardController } from "../controller/controller";
import styles from "../styles/player-queue";
import { getTranslation } from "../utils/translations";

@customElement("mpc-queue-card")
export class QueueCard extends LitElement {
  @state() private _queue: QueueItems = [];
  @state() public _tabSwitchFirstUpdate = false;

  @consume({ context: IconsContext, subscribe: true })
  private Icons!: Icons;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  private hiddenElements!: HiddenElementsConfig;

  public _config?: Config;

  @query(".queue.current") private currentItemElement?: PlayerRow;

  private _controller?: MassCardController;
  private _activeEntityConfig?: EntityConfig;

  @consume({ context: controllerContext, subscribe: true })
  public set controller(controller: MassCardController | undefined) {
    this._controller = controller;
  }
  public get controller() {
    return this._controller;
  }

  @consume({ context: queueContext, subscribe: true })
  public set queue(queue: QueueItems | null) {
    if (queue) {
      this._queue = this.processQueue(queue);
    }
  }
  public get queue() {
    return this._queue;
  }

  @consume({ context: activeEntityConfigContext, subscribe: true })
  private set activeEntityConfig(config: EntityConfig | undefined) {
    if (this._activeEntityConfig == config) {
      return;
    }
    this._activeEntityConfig = config;
  }
  private get activeEntityConfig() {
    return this._activeEntityConfig;
  }

  private processQueue(queue: QueueItems) {
    const activeIdx = queue.findIndex((i) => i.playing);

    return queue.map((item, idx) => {
      {
        const r: QueueItem = {
          ...item,
          show_action_buttons: idx > activeIdx,
          show_move_up_next: idx > activeIdx + 1,
        };
        return r;
      }
    });
  }

  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUI?: UIServicesHass;
  private error?: TemplateResult;

  @consume({ context: configContext, subscribe: true })
  public set config(config: Config | undefined) {
    if (!config) {
      return;
    }
    const status = this.testConfig(config.queue, false);
    if (status !== QueueConfigErrors.OK) {
      throw this.createError(status);
    }
    this._config = config;
  }
  public get config() {
    return this._config;
  }

  private testConfig(config: QueueConfig | undefined, testActive = true) {
    if (!config) {
      return QueueConfigErrors.CONFIG_MISSING;
    }
    if (testActive) {
      if (!this.activeEntityConfig) {
        return QueueConfigErrors.NO_ENTITY;
      }
      if (typeof this.activeEntityConfig.entity_id !== "string") {
        return QueueConfigErrors.ENTITY_TYPE;
      }
    }
    return QueueConfigErrors.OK;
  }
  private getActiveIndex(): number {
    if (!this.queue?.length) {
      return 0;
    }
    const activeIdx = this.queue.findIndex((item) => {
      return item.playing;
    });
    return activeIdx == -1 ? 0 : activeIdx;
  }
  public scrollToActive() {
    this.currentItemElement?.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
  }
  private onQueueItemSelected = async (queueItemId: string) => {
    if (!this.controller?.Queue) {
      return;
    }
    await this.controller.Queue.playQueueItem(queueItemId);
    void this.controller.Queue.getQueue();
    this.scrollToActive();
  };
  private onQueueItemRemoved = async (queueItemId: string) => {
    if (!this.controller?.Queue) {
      return;
    }
    await this.controller.Queue.removeQueueItem(queueItemId);
  };
  private onQueueItemMoveNext = async (queueItemId: string) => {
    if (!this.controller?.Queue) {
      return;
    }
    await this.controller.Queue.moveQueueItemNext(queueItemId);
  };
  private onQueueItemMoveUp = async (queueItemId: string) => {
    if (!this.controller?.Queue) {
      return;
    }
    await this.controller.Queue.moveQueueItemUp(queueItemId);
  };
  private onQueueItemMoveDown = async (queueItemId: string) => {
    if (!this.controller?.Queue) {
      return;
    }
    await this.controller.Queue.moveQueueItemDown(queueItemId);
  };
  private onClearQueue = async () => {
    if (!this.controller?.Queue || !this.activeEntityConfig) {
      return;
    }
    await this.controller.Queue.clearQueue(this.activeEntityConfig.entity_id);
  };
  private onTabSwitch = (event_: Event) => {
    if ((event_ as CustomEvent).detail == Sections.QUEUE) {
      this._tabSwitchFirstUpdate = true;
    }
  };
  private hideSectionHeader(): boolean {
    return this.hiddenElements.queue.header;
  }
  private renderQueueItem(
    queueItem: QueueItem,
    itemStatusClass: "upcoming" | "played" | "active",
    itemIndex: number,
    itemCount: number,
  ): TemplateResult {
    const showAlbumCovers = this.config?.queue.show_album_covers;
    /*
      If itemIndex == 0 and itemCount == 1, there is only one item so it is marked as `only`.
      Otherwise, if itemIndex == 0, it is the first item and is marked as `first`.
      And if itemIndex == itemCount - 1, it is the last item and is marked as `last`.
    */
    const itemLocationClass =
      itemIndex == 0 && itemCount == 1
        ? `only`
        : itemIndex == 0
          ? `first`
          : itemIndex == itemCount - 1
            ? `last`
            : ``;
    return html`
      <mpc-queue-media-row
        class="${itemStatusClass} ${itemLocationClass}"
        .mediaItem=${queueItem}
        .showAlbumCovers=${showAlbumCovers}
        .selectedService=${this.onQueueItemSelected}
        .removeService=${this.onQueueItemRemoved}
        .moveQueueItemNextService=${this.onQueueItemMoveNext}
        .moveQueueItemUpService=${this.onQueueItemMoveUp}
        .moveQueueItemDownService=${this.onQueueItemMoveDown}
        ?active-item=${itemStatusClass == "active"}
      ></mpc-queue-media-row>
    `;
  }
  private renderQueueItems(queueItems: QueueItems): TemplateResult {
    const queueItemCount = queueItems.length;
    return html`
      <lit-virtualizer
        .items=${queueItems}
        .renderItem=${(item: QueueItem, index: number) => {
          return this.renderQueueItem(item, "played", index, queueItemCount);
        }}
        .keyFunction=${(item: QueueItem) => {
          return item.queue_item_id;
        }}
      ></lit-virtualizer>
    `;
  }
  protected renderEmptyQueue(): TemplateResult {
    const title = getTranslation("queue.empty.title", this.hassUI) as string;
    const body = getTranslation("queue.empty.body", this.hassUI) as string;
    const active = this.controller?.ActivePlayer;
    // first non-empty name: card config, then the entity's own name
    const player =
      [
        typeof this.activeEntityConfig?.name == "string"
          ? this.activeEntityConfig.name
          : undefined,
        active?.activeMediaPlayer?.attributes.friendly_name,
      ].find(Boolean) ??
      (getTranslation("queue.empty.player", this.hassUI) as string);
    return html`
      <div id="queue-empty" class="queue-empty">
        <ha-svg-icon
          class="queue-empty-icon"
          .path=${this.Icons.PLAYLIST}
        ></ha-svg-icon>
        <div class="queue-empty-title">${title}</div>
        <div class="queue-empty-body">${body.replace("{player}", player)}</div>
      </div>
    `;
  }
  protected renderQueue(): TemplateResult {
    if (!this.queue) {
      // not loaded yet
      return html``;
    }
    if (this.queue.length === 0) {
      return this.renderEmptyQueue();
    }
    const currentIndex = this.getActiveIndex();
    const currentItem = this.queue[currentIndex];
    const priorQueue = this.queue.slice(0, currentIndex);
    const upcomingQueue = this.queue.slice(currentIndex + 1);
    const translatedUpNext = getTranslation(
      "queue.up_next",
      this.hassUI,
    ) as string;
    const remainingItems = this.queue.length - (currentIndex + 1);
    return html`
      <div class="queue prior">${this.renderQueueItems(priorQueue)}</div>
      <div id="current-queue-item" class="queue current">
        ${this.renderQueueItem(currentItem, "active", 0, 1)}
      </div>
      <div class="media-row up-next">
        <div class="up-next-title">${translatedUpNext} • ${remainingItems}</div>
        <div class="divider"></div>
      </div>
      <div class="queue upcoming">${this.renderQueueItems(upcomingQueue)}</div>
    `;
  }
  protected renderClearQueueButton(): TemplateResult {
    const hide = this.hiddenElements.queue.clear_queue_button;
    if (hide) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onClearQueue}
        role="tonal"
        size="small"
        elevation="1"
        id="button-back"
        class="button min"
      >
        <ha-svg-icon
          .path=${this.Icons.CLEAR}
          class="header-icon"
        ></ha-svg-icon>
      </mpc-button>
    `;
  }
  protected renderHeader(): TemplateResult {
    const label = getTranslation("queue.header", this.hassUI) as string;
    const usedLabel = this.hiddenElements.queue.header_title ? `` : label;
    if (this.hideSectionHeader()) {
      return html``;
    }
    return html`
      <mpc-section-header>
        <span slot="label" id="title"> ${usedLabel} </span>
        <span slot="end" id="clear-queue">
          ${this.renderClearQueueButton()}
        </span>
      </mpc-section-header>
    `;
  }
  protected render() {
    const paddedCls = this.hideSectionHeader() ? `padded` : ``;
    return (
      this.error ??
      html`
        <div id="container">
          ${this.renderHeader()}
          <div class="list ${paddedCls}">${this.renderQueue()}</div>
        </div>
      `
    );
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    if (_changedProperties.size === 0) {
      return false;
    }
    if (_changedProperties.has("_config") || _changedProperties.has("queue")) {
      return true;
    }
    return super.shouldUpdate(_changedProperties);
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    if (!this.controller?.Queue) {
      return;
    }
    if (this.controller.Queue.isSubscribed)
      this.controller.Queue.unsubscribeUpdates();
    this.controller.Queue._host.removeEventListener(
      "section-changed",
      this.onTabSwitch,
    );
  }
  protected updated(): void {
    this._tabSwitchFirstUpdate = false;
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
  private createError(errorString: string): Error {
    const error = new Error(errorString);
    const errorCard = document.createElement("hui-error-card") as LovelaceCard;
    errorCard.setConfig({
      type: "error",
      error,
      origConfig: this.config,
    });
    this.error = html`${errorCard}`;
    return error;
  }
}
