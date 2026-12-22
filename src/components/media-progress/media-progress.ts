import { consume } from "@lit/context";
import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, query, state } from "lit/decorators.js";
import {
  activePlayerDataContext,
  controllerContext,
  hassPlayersContext,
} from "../../const/context";
import { PlayerData, PlayersHass } from "../../const/types";
import { TickSubscriberParameters } from "../../controller/active-player";
import { MassCardController } from "../../controller/controller";
import { secondsToTime } from "../../utils/utility";
import styles from "./media-progress-styles";

@customElement("mpc-progress-bar")
export class MassPlayerProgressBar extends LitElement {
  @state() private _mediaDuration!: number;
  @state() private _mediaPosition!: number;
  @state() public _playerData?: PlayerData;

  private _controller?: MassCardController;
  @consume({ context: hassPlayersContext, subscribe: true })
  private hass!: PlayersHass;

  @query("#progress-bar") private progressBar?: HTMLElement;

  private _progPct = 0;
  private _handleBarWidth = 8;
  private _updateProgress = false;
  private _isSubscribed = false;
  private _handlePosition = 0;

  @consume({ context: controllerContext, subscribe: true })
  private set controller(controller: MassCardController | undefined) {
    this._controller = controller;
    if (!this._isSubscribed && controller?.ActivePlayer) {
      controller.ActivePlayer.subscribeToProgress(this.tickSubscriber);
    }
  }
  private get controller() {
    return this._controller;
  }

  private set mediaPosition(pos: number | undefined) {
    pos ??= 0;
    this._mediaPosition = pos;
    const prog = Math.min(1, pos / this._mediaDuration);
    this._progPct = prog;
  }
  private get mediaPosition() {
    return this._mediaPosition;
  }

  private set mediaDuration(dur: number | undefined) {
    dur ??= 1;
    this._mediaDuration = dur;
    const prog = Math.min(1, this._mediaPosition / dur);
    this._progPct = prog;
  }
  private get mediaDuration() {
    return this._mediaDuration;
  }

  @consume({ context: activePlayerDataContext, subscribe: true })
  public set playerData(playerData: PlayerData | undefined) {
    if (!playerData) {
      return;
    }
    this._playerData = playerData;
  }
  public get playerData() {
    return this._playerData;
  }
  public tickSubscriber = (options: TickSubscriberParameters) => {
    if (!this._updateProgress) {
      return;
    }
    this.mediaDuration = options.duration;
    this.mediaPosition = options.progress;
  };

  private onSeek = async (event_: MouseEvent) => {
    if (!this.controller?.Actions) {
      return;
    }
    const progressWidth = this.progressBar?.offsetWidth ?? 1;
    const seek = event_.offsetX / progressWidth;
    const pos = Math.floor(seek * (this.mediaDuration ?? 1));
    await this.controller.Actions.actionSeek(pos);
    this._updateProgress = true;
    window.removeEventListener("pointerup", this.onPointerUp);
    this.removeEventListener("pointermove", this.pointerMoveListener);
  };
  protected pointerMoveListener = (event_: PointerEvent | MouseEvent) => {
    const bar = this.progressBar;
    const offset = bar?.offsetLeft ?? 36;
    const progressWidth = bar?.offsetWidth ?? 1;
    const seek = (event_.offsetX - offset) / progressWidth;
    let pos = Math.floor(seek * (this.mediaDuration ?? 1));
    pos = Math.min(this.mediaDuration ?? 1, pos);
    pos = Math.max(0, pos);
    this.mediaPosition = pos;
    this._handlePosition = pos;
  };
  protected onPointerDown = () => {
    this._updateProgress = false;
    window.addEventListener("pointerup", this.onPointerUp);
    // eslint-disable-next-line listeners/no-missing-remove-event-listener
    this.addEventListener("pointermove", this.pointerMoveListener);
  };
  protected onPointerUp = () => {
    if (!this.controller?.Actions) {
      return;
    }
    try {
      void this.controller.Actions.actionSeek(this._handlePosition);
    } finally {
      window.removeEventListener("pointerup", this.onPointerUp);
      this.removeEventListener("pointermove", this.pointerMoveListener);
    }
    this._handlePosition = this.mediaPosition ?? 0;
    this._updateProgress = true;
  };
  protected renderVolumeBar(): TemplateResult {
    if (this.controller?.Config.MusicPlayer.hide.track_progress_bar) {
      return html``;
    }
    const cls = this.playerData?.playing
      ? `wavy medium`
      : `medium progress-plain`;
    return html`
      <div
        id="progress-div"
        @pointerdown=${this.onPointerDown}
        @click=${this.onSeek}
      >
        <link
          href="https://cdn.jsdelivr.net/npm/beercss@4.0.20/dist/cdn/beer.min.css"
          rel="stylesheet"
        />
        <div
          class="prog-incomplete"
          style="--incomplete-progress-start-pct: ${Math.round(
            this._progPct * 100,
          )}%;"
        ></div>
        <progress
          class="${cls}"
          id="progress-bar"
          value="${this._progPct}"
          max="1"
        ></progress>
        ${this.renderVolumeBarHandle()}
      </div>
    `;
  }
  protected renderTime(): TemplateResult {
    if (this.controller?.Config.MusicPlayer.hide.track_progress_time) {
      return html``;
    }
    const pos = secondsToTime(this.mediaPosition ?? 0);
    const dur = secondsToTime(this.mediaDuration ?? 1);
    return html` <div id="time">${pos} - ${dur}</div> `;
  }
  protected renderVolumeBarHandle(): TemplateResult {
    const prog = `${(this._progPct * 100).toString()}%`;
    const barWidth = `${this._handleBarWidth.toString()}px`;
    return html`
      <div
        id="progress-handle"
        style="
          width: ${this._handleBarWidth.toString()}px;
          position: absolute;
          left: calc(${prog} - ${barWidth} / 2)
        "
      ></div>
    `;
  }
  protected render(): TemplateResult {
    return html`
      <div class="progress">${this.renderVolumeBar()}${this.renderTime()}</div>
    `;
  }

  disconnectedCallback(): void {
    this.removeEventListener("pointermove", this.pointerMoveListener);
    window.removeEventListener("pointerup", this.onPointerUp);
    super.disconnectedCallback();
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    const barPlaying = this.progressBar?.classList.contains("wavy");
    const playingChanged = barPlaying != this.playerData?.playing;
    return _changedProperties.size > 0 || playingChanged;
  }

  static get styles(): CSSResultGroup {
    return styles;
  }
}
