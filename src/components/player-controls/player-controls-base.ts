import { consume } from "@lit/context";
import { LitElement, PropertyValues } from "lit";
import { state } from "lit/decorators.js";
import { Config, HiddenElementsConfig } from "../../config/config";
import {
  activeMediaPlayerContext,
  activePlayerDataContext,
  configContext,
  controllerContext,
  hiddenElementsConfigContext,
  IconsContext,
} from "../../const/context";
import { RepeatMode } from "../../const/enums";
import { Icons } from "../../const/icons";
import { ExtendedHassEntity, PlayerData } from "../../const/types";
import { MassCardController } from "../../controller/controller";
import { getIteratedRepeatMode } from "../../utils/music-player";
import { jsonMatch } from "../../utils/utility";

export class MassPlayerControlsBase extends LitElement {
  @state()
  protected _playerData!: PlayerData;
  @state() protected playing = false;
  @state() protected repeat = RepeatMode.OFF;
  @state() protected shuffle = false;
  @state() protected favorite = false;

  @consume({ context: activeMediaPlayerContext, subscribe: true })
  protected activeEntity!: ExtendedHassEntity;
  @consume({ context: hiddenElementsConfigContext, subscribe: true })
  protected hiddenElements!: HiddenElementsConfig;
  @consume({ context: controllerContext, subscribe: true })
  public controller!: MassCardController;
  @consume({ context: IconsContext }) protected Icons!: Icons;

  protected _config!: Config;

  @consume({ context: configContext, subscribe: true })
  @state()
  private set config(config: Config) {
    if (jsonMatch(this._config, config)) {
      return;
    }
    this._config = config;
  }
  public get config() {
    return this._config;
  }

  @consume({ context: activePlayerDataContext, subscribe: true })
  public set playerData(playerData: PlayerData) {
    this._playerData = playerData;
    this.playing = playerData.playing;
    this.repeat = playerData.repeat;
    this.shuffle = playerData.shuffle;
    this.favorite = playerData.favorite;
  }
  public get playerData() {
    return this._playerData;
  }

  private requestPlayerDataUpdate() {
    const event_ = new Event("request-player-data-update");
    this.controller.host.dispatchEvent(event_);
  }
  protected onPrevious = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    await this.controller.Actions.actionPlayPrevious();
    this.requestPlayerDataUpdate();
  };
  protected onNext = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    await this.controller.Actions.actionPlayNext();
    this.requestPlayerDataUpdate();
  };
  protected onPlayPause = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    this.playing = !this.playing;
    await this.controller.Actions.actionPlayPause();
  };
  protected onShuffle = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    this.shuffle = !this.shuffle;
    this.requestUpdate("shuffle", this.shuffle);
    await this.controller.Actions.actionToggleShuffle();
  };
  protected onRepeat = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    const currentRepeat = this.repeat;
    const repeat = getIteratedRepeatMode(currentRepeat);
    this.repeat = repeat;
    this.requestUpdate("repeat", this.repeat);
    await this.controller.Actions.actionSetRepeat(repeat);
  };
  protected onPower = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    await this.controller.Actions.actionTogglePower();
  };
  protected onFavorite = async (event_: Event) => {
    event_.stopPropagation();
    if (!this.controller.Actions) {
      return;
    }
    this.favorite = !this.favorite;
    this.requestUpdate("favorite", this.favorite);
    // eslint-disable-next-line unicorn/prefer-ternary
    if (this.playerData.favorite) {
      await this.controller.Actions.actionRemoveFavorite();
    } else {
      await this.controller.Actions.actionAddFavorite();
    }
    void this.controller.ActivePlayer?.updateActivePlayerData(true);
  };
  protected onSkipBackwards = async () => {
    if (!this.controller.Actions) {
      return;
    }
    const skipSeconds =
      -1 * Math.abs(this.config.player.skip_backwards_seconds);
    await this.controller.Actions.actionSkip(skipSeconds);
  };
  protected onSkipForwards = async () => {
    if (!this.controller.Actions) {
      return;
    }
    const skipSeconds = this.config.player.skip_forward_seconds;
    await this.controller.Actions.actionSkip(skipSeconds);
  };
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }
}
