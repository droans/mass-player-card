import { consume } from "@lit/context";

import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { keyed } from "lit/directives/keyed.js";

import "../components/player-row/active-player-row";
import "../components/player-row/player-row";

import "../components/section-header/section-header";

import { Config } from "../config/config";
import { DEFAULT_PLAYERS_CONFIG, PlayersConfig } from "../config/players";

import { PlayerSelectedService } from "../const/actions";
import {
  activeMediaPlayerContext,
  configContext,
  controllerContext,
  hassPlayersContext,
  hassUIServicesContext,
} from "../const/context";
import {
  ExtendedHassEntity,
  PlayersHass,
  UIServicesHass,
} from "../const/types";

import { WaAnimation } from "../const/elements";
import { MassCardController } from "../controller/controller";
import styles from "../styles/players";
import { computeEntityName } from "../utils/entity-name";
import { getTranslation } from "../utils/translations";
import { isGroupPlayer } from "../utils/utility";

@customElement("mpc-players-card")
export class PlayersCard extends LitElement {
  @property({ attribute: false }) private entities: ExtendedHassEntity[] = [];

  @consume({ context: activeMediaPlayerContext, subscribe: true })
  private activePlayerEntity?: ExtendedHassEntity;
  @consume({ context: controllerContext, subscribe: true })
  private controller!: MassCardController;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUIServices?: UIServicesHass;

  private _sectionConfig!: PlayersConfig;

  @query("#animation") _animation?: WaAnimation;
  private _firstLoaded = false;

  private _config?: Config;
  public selectedPlayerService!: PlayerSelectedService;
  private _hassPlayers?: PlayersHass;

  @consume({ context: configContext, subscribe: true })
  public set config(config: Config | undefined) {
    if (!config) {
      return;
    }
    if (this.hassPlayers) {
      this.setEntities(this.hassPlayers);
    }
    this._config = {
      ...DEFAULT_PLAYERS_CONFIG,
      ...config,
    };
    this._sectionConfig = this._config.players;
  }
  public get config() {
    return this._config;
  }

  @consume({ context: hassPlayersContext, subscribe: true })
  public set hassPlayers(hass: PlayersHass | undefined) {
    if (!hass) {
      return;
    }
    this._hassPlayers = hass;
    this.setEntities(hass);
  }
  public get hassPlayers() {
    return this._hassPlayers;
  }

  private joinPlayers = async (groupMember: string[]) => {
    if (!this.controller.Actions || !this.activePlayerEntity) {
      return;
    }
    await this.controller.Actions.playersActions.actionJoinPlayers(
      this.activePlayerEntity.entity_id,
      groupMember,
    );
    this.controller.ActivePlayer?.setGroupAttributes();
  };
  private unjoinPlayers = async (playerEntity: string[]) => {
    if (!this.controller.Actions) {
      return;
    }
    await this.controller.Actions.playersActions.actionUnjoinPlayers(
      playerEntity,
    );
    this.controller.ActivePlayer?.setGroupAttributes();
  };
  private transferQueue = async (targetPlayer: string) => {
    if (!this.controller.Actions || !this.activePlayerEntity) {
      return;
    }
    await this.controller.Actions.playersActions.actionTransferQueue(
      this.activePlayerEntity.entity_id,
      targetPlayer,
    );
    this.selectedPlayerService(targetPlayer);
  };
  private setEntities(hass: PlayersHass) {
    if (!this._config) {
      return;
    }
    const entities: ExtendedHassEntity[] = [];
    this._config.entities.forEach((item) => {
      const state = hass.states[item.entity_id];
      if (state) {
        entities.push(state);
      }
    });
    this.entities = entities;
  }
  private hideSectionHeader(): boolean {
    return this.config?.players.hide.header ?? false;
  }
  private playerDisplayName(entityId: string): string {
    const cfg = this.config?.entities.find(
      (entity) => entity.entity_id == entityId,
    );
    const ent = this.hassPlayers?.states[entityId];
    if (!ent) {
      return typeof cfg?.name == "string" ? cfg.name : entityId;
    }
    return computeEntityName(this.hassUIServices, ent, cfg?.name) || entityId;
  }
  private stateLabel(item: ExtendedHassEntity): string {
    if (item.state == "idle") {
      return getTranslation(
        "players.label.idle",
        this.hassUIServices,
      ) as string;
    }
    return item.state.charAt(0).toUpperCase() + item.state.slice(1);
  }
  private rowSubtitle(item: ExtendedHassEntity, member: boolean): string {
    const t = (key: string) =>
      getTranslation(key, this.hassUIServices) as string;
    if (member && this.activePlayerEntity) {
      const groupName = this.playerDisplayName(
        this.activePlayerEntity.entity_id,
      );
      return `${t("players.label.in_group")} ${groupName} · ${item.state}`;
    }
    if (isGroupPlayer(item)) {
      const members: string[] = item.attributes.group_members ?? [];
      const names = members.map((m) => this.playerDisplayName(m)).join(", ");
      const n = members.length;
      const speakers = t(
        n == 1 ? "players.label.speaker" : "players.label.speakers",
      );
      return `${t("players.label.group")} · ${n.toString()} ${speakers}${names ? `: ${names}` : ``}`;
    }
    return this.stateLabel(item);
  }
  private renderRow(item: ExtendedHassEntity, member: boolean) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const player = this.config!.entities.find(
      (entity) => entity.entity_id == item.entity_id,
    )!;
    const attributes = this.activePlayerEntity?.attributes;
    const groupMembers: string[] = attributes?.group_members ?? [];
    const allowJoin = attributes?.group_members !== undefined;
    const canGroupWith = this.controller.ActivePlayer?.canGroupWith ?? [];
    return keyed(
      item.entity_id,
      html`
        <mpc-player-row
          class="player-row"
          .playerEntity=${item}
          .playerName=${player.name}
          .selectedService=${this.selectedPlayerService}
          .joinService=${this.joinPlayers}
          .unjoinService=${this.unjoinPlayers}
          .transferService=${this.transferQueue}
          .joined=${groupMembers.includes(item.entity_id)}
          .allowJoin=${allowJoin}
          .member=${member}
          .subtitle=${this.rowSubtitle(item, member)}
          ?can-group=${canGroupWith.includes(player.entity_id)}
        >
        </mpc-player-row>
      `,
    );
  }
  private renderSectionTitle(label: string) {
    return html`
      <div class="div-players-title">
        <div class="players-title">${label}</div>
        <div class="divider"></div>
      </div>
    `;
  }
  protected renderPlayerRows() {
    if (!this.hassPlayers || !this.controller.ActivePlayer) {
      return html``;
    }
    const activeId = this.activePlayerEntity?.entity_id;
    const groupMembers: string[] =
      this.activePlayerEntity?.attributes.group_members ?? [];
    const others = this.entities.filter(
      (entity) => entity.entity_id != activeId,
    );
    // Only a group player's members are "in" it; a single speaker lists
    // itself as its own group member.
    const isGroup = isGroupPlayer(this.activePlayerEntity);
    const members = isGroup
      ? others.filter((entity) => groupMembers.includes(entity.entity_id))
      : [];
    const rest = others.filter((entity) => !members.includes(entity));
    const t = (key: string) =>
      getTranslation(key, this.hassUIServices) as string;
    const moveLabel = t("players.label.move_players_label").replace(
      /:\s*$/,
      "",
    );
    const groupName = activeId ? this.playerDisplayName(activeId) : ``;
    return html`
      ${
        members.length > 0
          ? html`${this.renderSectionTitle(`${t("players.label.speakers_in")} ${groupName}`)}
              <div class="list-group">
                ${members.map((item) => this.renderRow(item, true))}
              </div>`
          : ``
      }
      ${
        rest.length > 0
          ? html`${this.renderSectionTitle(moveLabel)}
              <div class="list-group">
                ${rest.map((item) => this.renderRow(item, false))}
              </div>`
          : ``
      }
    `;
  }
  protected renderHeader(): TemplateResult {
    if (this.hideSectionHeader()) {
      return html``;
    }
    const label = getTranslation(
      "players.header",
      this.hassUIServices,
    ) as string;
    const usedLabel = this.config?.players.hide.header_title ? `` : label;
    return html`
      <mpc-section-header>
        <span slot="label" id="title"> ${usedLabel} </span>
      </mpc-section-header>
    `;
  }
  protected render(): TemplateResult {
    const paddedCls = this.hideSectionHeader() ? `padded` : ``;
    return html`
      <div id="container">
        ${this.renderHeader()}
        <wa-animation
          id="animation"
          name="fadeIn"
          easing="ease-in"
          iterations="1"
          play=${this.checkVisibility()}
          playback-rate="4"
        >
          <div class="selected-player">
            <mpc-active-player-row
              .joinService=${this.joinPlayers}
              .unJoinService=${this.unjoinPlayers}
            >
            </mpc-active-player-row>
          </div>
          <div class="list ${paddedCls}">${this.renderPlayerRows()}</div>
        </wa-animation>
      </div>
    `;
  }
  connectedCallback(): void {
    super.connectedCallback();
    if (this._animation && this._firstLoaded) {
      this._animation.play = true;
    }
    if (this.controller.ActivePlayer?.canGroupWith.length == 0) {
      setTimeout(() => {
        this.requestUpdate("update-groups", true);
      }, 1000);
    }
  }
  protected firstUpdated(): void {
    this._firstLoaded = true;
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
}
