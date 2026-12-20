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
  hassUIServicesContext,
  hiddenElementsConfigContext,
  IconsContext,
} from "../../const/context";

import {
  isGroupPlayer,
  jsonMatch,
  playerEntityIsAvailable,
} from "../../utils/utility";

import { HiddenElementsConfig } from "../../config/config";
import { Icons } from "../../const/icons";
import {
  EntityName,
  ExtendedHassEntity,
  UIServicesHass,
} from "../../const/types";
import { computeEntityName } from "../../utils/entity-name";
import { getTranslation } from "../../utils/translations";
import styles from "./player-row-styles";

@customElement("mpc-player-row")
export class PlayerRow extends LitElement {
  @property({ attribute: "selected", type: Boolean }) selected = false;
  /** Member of the group currently being controlled: no transfer action. */
  @property({ attribute: false }) member = false;
  @property({ attribute: false }) subtitle = ``;

  @consume({ context: IconsContext }) private Icons!: Icons;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUI?: UIServicesHass;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  private hide!: HiddenElementsConfig;

  public playerName!: EntityName;
  public selectedService!: PlayerSelectedService;
  public transferService!: PlayerTransferService;
  private _playerEntity!: ExtendedHassEntity;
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
      this._playerEntity = entity;
    }
  }
  public get playerEntity() {
    return this._playerEntity;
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

  private renderThumbnail() {
    const group = isGroupPlayer(this.playerEntity);
    const icon = group ? this.Icons.SPEAKER_MULTIPLE : this.Icons.SPEAKER;
    return html`
      <div
        class="avatar ${group ? `avatar-group` : `avatar-speaker`}"
        slot="start"
      >
        <ha-svg-icon .path=${icon}></ha-svg-icon>
      </div>
    `;
  }
  private renderTitle() {
    const title =
      computeEntityName(this.hassUI, this.playerEntity, this.playerName) ||
      "Media Player";
    return html`
      <span slot="headline" class="title">${title}</span>
      ${
        this.subtitle
          ? html`<span slot="supporting-text" class="subtitle"
              >${this.subtitle}</span
            >`
          : ``
      }
    `;
  }

  private get transferLabel(): string {
    return getTranslation(
      "players.label.move_players_label",
      this.hassUI,
    ) as string;
  }
  protected renderTransferButton() {
    if (this.hide.players.transfer_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onTransferPressed}
        role="tonal"
        size="small"
        elevation="-1"
        class="action-button"
        title=${this.transferLabel}
        aria-label=${this.transferLabel}
      >
        <ha-svg-icon
          .path=${this.Icons.SWAP}
          class="svg-action-button"
        ></ha-svg-icon>
      </mpc-button>
    `;
  }
  protected renderActionButtons() {
    if (!this.selected && !this.member && !this.hide.players.action_buttons) {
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
