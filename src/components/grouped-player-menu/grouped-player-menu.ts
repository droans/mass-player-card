import { consume } from "@lit/context";
import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
  nothing,
} from "lit";
import { customElement, state } from "lit/decorators.js";
import PlayerActions from "../../actions/player-actions";
import { Config, EntityConfig } from "../../config/config";
import {
  activePlayerDataContext,
  configContext,
  controllerContext,
  groupedPlayersContext,
  groupVolumeContext,
  hassPlayersContext,
  hassUIServicesContext,
  IconsContext,
  useVibrantContext,
} from "../../const/context";
import { DetailValueEventData, JoinUnjoinEventData } from "../../const/events";
import { Icons } from "../../const/icons";
import { PlayerData, PlayersHass, UIServicesHass } from "../../const/types";
import { MassCardController } from "../../controller/controller";
import { computeEntityName } from "../../utils/entity-name";
import { getTranslation } from "../../utils/translations";
import { jsonMatch } from "../../utils/utility";
import "../menu-button/menu-button";
import "../volume-slider/volume-slider";
import styles from "./grouped-player-menu-styles";

@customElement("mpc-grouped-player-menu")
export class MassCardPlayerSelector extends LitElement {
  @state()
  private _groupedPlayers: EntityConfig[] = [];

  @state()
  @consume({ context: useVibrantContext, subscribe: true })
  private useVibrant!: boolean;
  @state()
  @consume({ context: groupVolumeContext, subscribe: true })
  private groupVolumeLevel!: number;
  @state()
  @consume({ context: configContext, subscribe: true })
  private config?: Config;

  @state()
  @consume({ context: activePlayerDataContext, subscribe: true })
  private playerData?: PlayerData;

  @consume({ context: IconsContext, subscribe: true })
  private Icons!: Icons;
  @consume({ context: hassPlayersContext, subscribe: true })
  private playersHass!: PlayersHass;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private uiHass!: UIServicesHass;
  @consume({ context: controllerContext, subscribe: false })
  private controller!: MassCardController;

  @consume({ context: groupedPlayersContext, subscribe: true })
  private set groupedPlayersList(players: string[]) {
    const cardPlayers = this.config?.entities.filter((entity) => {
      return players.includes(entity.entity_id);
    });
    if (jsonMatch(this._groupedPlayers, cardPlayers) || !cardPlayers) {
      return;
    }
    this._groupedPlayers = cardPlayers;
  }
  private get groupedPlayers() {
    return this._groupedPlayers;
  }

  private onUnjoinSelect = (event_: JoinUnjoinEventData) => {
    if (!this.controller.hass) {
      return;
    }
    const actions = new PlayerActions(this.controller.hass);
    const ent = event_.target.entity;
    void actions.actionUnjoinPlayers(ent);
  };
  private onGroupVolumeChange = (event_: DetailValueEventData) => {
    const vol = event_.detail.value;
    void this.controller.ActivePlayer?.setActiveGroupVolume(vol);
  };

  private get groupName(): string {
    const name = this.playerData?.player_name;
    if (name) {
      return name;
    }
    const entityId = this.controller.ActivePlayer?.activeEntityConfig.entity_id;
    if (!entityId) {
      return ``;
    }
    return this.playersHass.states[entityId]?.attributes.friendly_name ?? ``;
  }

  protected renderGroupedVolume(): TemplateResult {
    const volumeLevel = this.groupVolumeLevel;
    const count = this.groupedPlayers.length;
    const groupLabel = getTranslation(
      "players.label.group",
      this.uiHass,
    ) as string;
    const speakersLabel = getTranslation(
      count == 1 ? "players.label.speaker" : "players.label.speakers",
      this.uiHass,
    ) as string;
    const volumeLabel = getTranslation(
      "players.label.group_volume",
      this.uiHass,
    ) as string;
    return html`
      <div class="group-header">
        <div class="avatar avatar-group">
          <ha-svg-icon .path=${this.Icons.SPEAKER_MULTIPLE}></ha-svg-icon>
        </div>
        <div class="group-text">
          <div class="group-title">${this.groupName}</div>
          <div class="group-subtitle">
            ${groupLabel} · ${count} ${speakersLabel} · ${volumeLabel}
          </div>
        </div>
      </div>
      <div class="slider-row group-slider-row">
        <ha-control-slider
          part="slider"
          id="grouped-volume"
          .unit="%"
          .min="0"
          .max="100"
          .value=${volumeLevel}
          .label=${volumeLabel}
          @value-changed=${this.onGroupVolumeChange}
        ></ha-control-slider>
      </div>
    `;
  }

  protected renderGroupedPlayers(): TemplateResult {
    const role = this.useVibrant ? `tonal` : `filled-variant`;
    const unjoinLabel = getTranslation(
      "players.label.unjoin",
      this.uiHass,
    ) as string;
    const leadLabel = getTranslation(
      "players.label.group_leader",
      this.uiHass,
    ) as string;
    // Music Assistant lists a group's leader first. The other speakers stream
    // through it, so unjoining it breaks up the whole group and stops playback.
    const groupEntityId =
      this.controller.ActivePlayer?.activeEntityConfig.entity_id;
    const groupMembers: string[] = groupEntityId
      ? (this.playersHass.states[groupEntityId]?.attributes.group_members ?? [])
      : [];
    const leaderId = groupMembers.length > 1 ? groupMembers[0] : undefined;
    const members = this.groupedPlayers.map((item) => {
      const ent = this.playersHass.states[item.entity_id];
      const name = this.controller.hass
        ? computeEntityName(this.controller.hass, ent, item.name)
        : ``;
      const isLeader = item.entity_id == leaderId;
      return html`
        <div class="member">
          <div class="member-head">
            <div class="avatar avatar-speaker">
              <ha-svg-icon .path=${this.Icons.SPEAKER}></ha-svg-icon>
            </div>
            <span class="member-title"
              >${name}${
                isLeader
                  ? html`<span class="member-note">${leadLabel}</span>`
                  : nothing
              }</span
            >
            ${
              isLeader
                ? nothing
                : html`<mpc-button
                    .onPressService=${this.onUnjoinSelect}
                    role="${role}"
                    size="small"
                    elevation="-1"
                    class="grouped-button-unjoin"
                    title="${unjoinLabel}: ${name}"
                    aria-label="${unjoinLabel}: ${name}"
                  >
                    <ha-svg-icon
                      .path=${this.Icons.LINK_OFF}
                      class="grouped-svg-unjoin"
                      .entity="${item.entity_id}"
                    ></ha-svg-icon>
                  </mpc-button>`
            }
          </div>
          <div class="slider-row member-slider-row">
            <mpc-volume-slider
              class="grouped-players-volume-slider"
              maxVolume=${item.max_volume}
              .entityId=${item.volume_entity_id}
            ></mpc-volume-slider>
          </div>
        </div>
      `;
    });
    return html`<div class="members">${members}</div>`;
  }

  protected render(): TemplateResult {
    return html`
      <mpc-menu-button
        slot="end"
        id="grouped-players-menu"
        class="menu-header"
        .iconPath=${this.Icons.SPEAKER_MULTIPLE}
        naturalMenuWidth
        fixedMenuPosition
        elevation="-1"
        placement="bottom-end"
      >
        <div class="group-panel">
          ${this.renderGroupedVolume()} ${this.renderGroupedPlayers()}
        </div>
      </mpc-menu-button>
    `;
  }

  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0 || !this.hasUpdated;
  }

  static get styles(): CSSResultGroup {
    return styles;
  }
}
