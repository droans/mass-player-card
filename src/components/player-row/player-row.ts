import { consume } from "@lit/context";
import { html, LitElement, PropertyValues, type CSSResultGroup } from "lit";
import { customElement, property } from "lit/decorators.js";

import {
  PlayerSelectedService,
  PlayerTransferService,
} from "../../const/actions";
import { VibrationPattern } from "../../const/common";
import {
  activeEntityConfigContext,
  EntityConfig,
  hassPlayersContext,
  hassUIServicesContext,
  IconsContext,
  playersHiddenElementsConfigContext,
} from "../../const/context";

import {
  isActive,
  jsonMatch,
  playerEntityIsAvailable,
} from "../../utils/utility";

import { PlayersHiddenElementsConfig } from "../../config/players";
import { Thumbnail } from "../../const/enums";
import { HTMLImageElementEvent } from "../../const/events";
import { Icons } from "../../const/icons";
import {
  EntityName,
  ExtendedHassEntity,
  PlayersHass,
  UIServicesHass,
} from "../../const/types";
import { computeEntityName } from "../../utils/entity-name";
import { getThumbnail } from "../../utils/thumbnails";
import styles from "./player-row-styles";

@customElement("mpc-player-row")
export class PlayerRow extends LitElement {
  @property({ attribute: "selected", type: Boolean }) selected = false;

  @consume({ context: IconsContext }) private Icons!: Icons;
  @consume({ context: hassPlayersContext, subscribe: true })
  private hassPlayers?: PlayersHass;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUI?: UIServicesHass;
  @consume({ context: playersHiddenElementsConfigContext, subscribe: true })
  private hide!: PlayersHiddenElementsConfig;

  public playerName!: EntityName;
  public selectedService!: PlayerSelectedService;
  public transferService!: PlayerTransferService;
  private _player_entity!: ExtendedHassEntity;
  private _entityConfig!: EntityConfig;

  @consume({ context: activeEntityConfigContext, subscribe: true })
  public set entityConfig(config: EntityConfig | undefined) {
    if (jsonMatch(this._entityConfig, config) || !config) {
      return;
    }
    this._entityConfig = config;
  }
  public get entityConfig() {
    return this._entityConfig;
  }

  @property({ attribute: false })
  public set playerEntity(entity: ExtendedHassEntity | undefined) {
    if (entity) {
      this._player_entity = entity;
    }
  }
  public get playerEntity() {
    return this._player_entity;
  }

  private callOnPlayerSelectedService = () => {
    if (
      !this.playerEntity?.entity_id ||
      !playerEntityIsAvailable(this.playerEntity)
    ) {
      return;
    }
    this.selectedService(this.playerEntity.entity_id);
  };
  protected shouldUpdate(_changedProperties: PropertyValues<this>): boolean {
    return _changedProperties.size > 0;
  }
  private onTransferPressed = (event_: Event) => {
    event_.stopPropagation();
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Players.ACTION_TRANSFER);
    }
    if (!this.playerEntity) {
      return;
    }
    this.transferService(this.playerEntity.entity_id);
  };

  private _renderThumbnailFallback = (event_: Event) => {
    // eslint-disable-next-line unicorn/prevent-abbreviations
    const ev = event_ as HTMLImageElementEvent;
    const attributes = this.playerEntity?.attributes;
    const fallback = getThumbnail(this.hassUI, Thumbnail.HEADPHONES);
    const loc = attributes?.entity_picture_local;
    const pic = attributes?.entity_picture ?? fallback;
    const source = ev.target.src;
    const newSource = source == loc ? pic : fallback;
    if (ev.target.src == newSource) {
      ev.target.removeEventListener("error", this._renderThumbnailFallback);
    }
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    ev.target.src = newSource ?? "";
  };
  private renderThumbnail() {
    const attributes = this.player_entity?.attributes;
    const fallback = getThumbnail(this.hassUI, Thumbnail.HEADPHONES);
    const loc = attributes?.entity_picture_local;
    const pic = attributes?.entity_picture;
    const source = loc ?? pic ?? fallback;

    return html`
      <img
        class="thumbnail"
        src="${source}"
        loading="lazy"
        @error=${this._renderThumbnailFallback}
        slot="start"
      />
    `;
  }
  private renderTitle() {
    const title =
      computeEntityName(this.hassUI, this.playerEntity, this.playerName) ||
      "Media Player";
    const activeStyle =
      isActive(this.hassPlayers, this.playerEntity, this._entityConfig) &&
      this.playerEntity?.state == "playing"
        ? `audio-bars`
        : `audio-bars-inactive`;
    return html`
      <span slot="headline">
        <div class="title-bars">
          <div class="title">${title}</div>
          <div class="${activeStyle}">
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        </div>
      </span>
    `;
  }

  protected renderTransferButton() {
    if (this.hide.transfer_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onTransferPressed}
        role="tonal"
        size="small"
        elevation="-1"
        class="action-button"
      >
        <ha-svg-icon
          .path=${this.Icons.SWAP}
          class="svg-action-button"
        ></ha-svg-icon>
      </mpc-button>
    `;
  }
  protected renderActionButtons() {
    if (!this.selected && !this.hide.action_buttons) {
      return html`
        <span
          slot="end"
          class="button-group"
          @click=${(event_: Event) => {
            event_.stopPropagation();
          }}
        >
          ${this.renderTransferButton()}
        </span>
      `;
    }
    return html``;
  }
  render() {
    const active = this.selected ? `active` : ``;
    const entityExists = this.playerEntity;
    const entityAvailable = playerEntityIsAvailable(this.playerEntity);
    const disabled = !entityExists || !entityAvailable;
    return html`
      <ha-list-item-button
        class="button ${active}"
        @click=${this.callOnPlayerSelectedService}
        type="button"
        ?disabled=${disabled}
      >
        ${this.renderThumbnail()} ${this.renderTitle()}
        ${this.renderActionButtons()}
      </ha-list-item-button>
    `;
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
}
