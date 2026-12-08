import { consume } from "@lit/context";
import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";

import {
  activeEntityConfigContext,
  activePlayerDataContext,
  controllerContext,
  EntityConfig,
  hiddenElementsConfigContext,
  IconsContext,
} from "../../const/context";
import { PlayerData, ShowToastParameters } from "../../const/types";

import { customElement, property, state } from "lit/decorators.js";
import { HiddenElementsConfig } from "../../config/config";
import { DetailValueEventData } from "../../const/events";
import { Icons } from "../../const/icons";
import { MassCardController } from "../../controller/controller";
import { fireToast, jsonMatch } from "../../utils/utility";
import styles from "./volume-row-styles";

@customElement("mpc-volume-row")
export class VolumeRow extends LitElement {
  @property({ attribute: "can-mute", type: Boolean, default: false })
  canMute = false;

  @state() public _playerData?: PlayerData;

  @consume({ context: IconsContext }) private Icons!: Icons;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  private hide!: HiddenElementsConfig;
  @consume({ context: controllerContext, subscribe: true })
  private controller!: MassCardController;

  private maxVolume!: number;

  @consume({ context: activeEntityConfigContext, subscribe: true })
  public set entityConfig(config: EntityConfig | undefined) {
    if (!config) {
      return;
    }
    this.maxVolume = config.max_volume;
  }

  @consume({ context: activePlayerDataContext, subscribe: true })
  public set playerData(playerData: PlayerData | undefined) {
    if (!playerData || jsonMatch(this._playerData, playerData)) {
      return;
    }
    this._playerData = playerData;
  }
  public get playerData() {
    return this._playerData;
  }

  private raiseToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  private onVolumeMuteToggle = async () => {
    if (!this.controller.Actions) {
      this.raiseToast(`Cannot mute - no controller present!`);
      return;
    }
    await this.controller.Actions.actionToggleMute();
  };
  private onVolume = async (event_: DetailValueEventData) => {
    if (!this.controller.Actions) {
      this.raiseToast(`Cannot set volume - no controller present!`);
      return;
    }
    let volume: number = event_.detail.value;
    if (!this.playerData || Number.isNaN(volume)) return;
    this.playerData.volume = volume;
    volume = volume / 100;
    this.requestUpdate("volume", this.playerData.volume);
    await this.controller.Actions.actionSetVolume(volume);
  };
  protected renderMute(): TemplateResult {
    if (this.hide.player.mute_button || !this.canMute) {
      return html``;
    }
    return html`
      <ha-button
        appearance="plain"
        variant="brand"
        size="m"
        id="button-mute"
        class="button min"
        part="button-mute"
        @click=${this.onVolumeMuteToggle}
      >
        <ha-svg-icon
          .path=${
            this.playerData?.muted
              ? this.Icons.VOLUME_MUTE
              : this.Icons.VOLUME_HIGH
          }
          class="svg plain"
        ></ha-svg-icon>
      </ha-button>
    `;
  }
  protected renderTicks() {
    const tickCt = 19;
    const rng = [...Array(tickCt).keys()];
    const vol = this.playerData?.volume ?? 0;
    const maxVolume = this.maxVolume;
    return html`
      <div id="ticks">
        ${rng.map((i) => {
          const tickPercent = ((i + 1) * maxVolume) / (tickCt + 1);
          const tickInside = tickPercent <= vol;
          return html`
            <div
              class="tick ${tickInside ? `in` : `out`}"
              value=${tickPercent}
              tick=${i}
            ></div>
          `;
        })}
      </div>
    `;
  }
  protected renderVolumeBar(): TemplateResult {
    if (this.hide.player.volume) {
      return html``;
    }
    return html`
      <div id="div-slider">
        <ha-control-slider
          .unit="%"
          .value=${this.playerData?.volume ?? 0}
          .min="0"
          .max=${this.maxVolume}
          @value-changed=${this.onVolume}
          id="volume-slider"
          class="volume-slider"
          part="volume-slider"
        ></ha-control-slider>
        ${this.renderTicks()}
      </div>
    `;
  }
  protected render(): TemplateResult {
    return html`
      <div id="volume" part="volume-div">
        ${this.renderVolumeBar()} ${this.renderMute()}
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
