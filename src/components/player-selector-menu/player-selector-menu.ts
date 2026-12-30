import { consume } from "@lit/context";
import { CSSResultGroup, html, LitElement, TemplateResult } from "lit";
import { customElement, state } from "lit/decorators.js";
import { Config } from "../../config/config";
import {
  activeEntityConfigContext,
  activePlayerDataContext,
  configContext,
  EntityConfig,
  hassPlayersContext,
  hassUIServicesContext,
  IconsContext,
} from "../../const/context";
import { Icons } from "../../const/icons";
import {
  ListItemData,
  PlayerData,
  PlayersHass,
  UIServicesHass,
} from "../../const/types";
import { computeEntityName } from "../../utils/entity-name";
import { getTranslation } from "../../utils/translations";
import { isGroupPlayer, playerEntityIsAvailable } from "../../utils/utility";
import "../menu-button/menu-button";
import styles from "./player-selector-menu-styles";

@customElement("mpc-player-selector")
export class MassCardPlayerSelector extends LitElement {
  @consume({ context: configContext, subscribe: true })
  private config!: Config;
  @consume({ context: activeEntityConfigContext, subscribe: true })
  private activeEntityConfig!: EntityConfig;
  @consume({ context: IconsContext, subscribe: true })
  private Icons!: Icons;
  @consume({ context: hassPlayersContext, subscribe: true })
  private hassPlayers?: PlayersHass;
  @consume({ context: hassUIServicesContext, subscribe: true })
  private hassUIServices?: UIServicesHass;

  @consume({ context: activePlayerDataContext, subscribe: true })
  @state()
  public playerData?: PlayerData;

  protected renderPlayerItems() {
    const ents = this.config.entities.map((item) => {
      const ent = this.hassPlayers?.states[item.entity_id];
      if (!ent) {
        return;
      }
      const name =
        computeEntityName(this.hassUIServices, ent, item.name) ||
        `Missing- ${item.entity_id}`;
      let url: string;
      let fallback: string;
      // eslint-disable-next-line unicorn/no-negated-condition
      if (ent.attributes.app_id != "music_assistant") {
        url = "";
        fallback = "";
      } else {
        url =
          ent.attributes.entity_picture_local ??
          ent.attributes.entity_picture ??
          "";
        fallback = ent.attributes.entity_picture ?? "";
      }
      const disabled = playerEntityIsAvailable(ent) ? {} : { disabled: true };
      const isGroup = isGroupPlayer(ent);
      const memberCount = ent.attributes.group_members?.length ?? 0;
      const r: ListItemData = {
        option: item.entity_id,
        icon: isGroup ? this.Icons.SPEAKER_MULTIPLE : this.Icons.SPEAKER,
        title: name,
        subtitle:
          isGroup && memberCount
            ? `${getTranslation("players.label.group_of", this.hassUIServices) as string} ${memberCount.toString()}`
            : undefined,
        image: {
          url,
          fallback,
        },
        ...disabled,
      };
      return r;
    });
    return ents.filter(Boolean);
  }
  private onSelect = (event_: CustomEvent) => {
    event_.stopPropagation();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const data = { detail: event_.detail };
    const _event = new CustomEvent("menu-item-selected", data);
    this.dispatchEvent(_event);
  };
  protected renderPlayers(): TemplateResult[] {
    const players = this.renderPlayerItems();
    return players.map((player) => {
      return html`
        <ha-dropdown-item
          class="player-option"
          value=${player?.option}
          ?selected=${this.activeEntityConfig.entity_id == player?.option}
          ?disabled=${player?.disabled}
        >
          <ha-svg-icon
            class="player icon"
            .path=${player?.icon}
            slot="icon"
          ></ha-svg-icon>
          ${player?.title}
          ${
            player?.subtitle
              ? html`<span class="player-note">· ${player.subtitle}</span>`
              : ``
          }
        </ha-dropdown-item>
      `;
    });
  }
  protected renderTriggerButton(): TemplateResult {
    const ent = this.hassPlayers?.states[this.activeEntityConfig.entity_id];
    const triggerIcon = isGroupPlayer(ent)
      ? this.Icons.SPEAKER_MULTIPLE
      : this.Icons.SPEAKER;
    return html`
      <mpc-button
        slot="trigger"
        id="trigger-button"
        .onPressService=${() => {
          return;
        }}
        role="tonal"
        style="display: block; height: 100%;"
        elevation="-1"
      >
        <ha-svg-icon
          slot="start"
          id="trigger-icon-player"
          .path=${triggerIcon}
        ></ha-svg-icon>
        ${this.playerData?.player_name}
        <ha-svg-icon
          slot="end"
          id="trigger-icon-caret"
          .path=${this.Icons.CARET_DOWN}
        ></ha-svg-icon>
      </mpc-button>
    `;
  }

  protected render(): TemplateResult {
    const configHide = this.config.player.hide.player_selector;
    const entityHide = this.activeEntityConfig.hide.player.player_selector;
    if (configHide || entityHide) {
      return html``;
    }
    return html`
      <div id="container">
        <ha-dropdown
          id="player-selector"
          @wa-select=${this.onSelect}
          placement="bottom"
        >
          ${this.renderTriggerButton()} ${this.renderPlayers()}
        </ha-dropdown>
      </div>
    `;
  }

  static get styles(): CSSResultGroup {
    return styles;
  }
}
