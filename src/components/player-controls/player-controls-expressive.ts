import { CSSResultGroup, PropertyValues, TemplateResult } from "lit";
import { customElement } from "lit/decorators.js";
import { html, literal } from "lit/static-html.js";
import { VibrationPattern } from "../../const/common";
import { PlayerEntitySupportedFeatures, RepeatMode } from "../../const/enums";
import { getRepeatIcon } from "../../utils/music-player";
import { playerEntitySupportsFeature } from "../../utils/utility";
import "../button/button";
import { MassPlayerControlsBase } from "./player-controls-base";
import styles from "./player-controls-expressive-styles";

@customElement("mpc-player-controls-expressive")
export class MassPlayerControlsExpressive extends MassPlayerControlsBase {
  protected onFavoriteHold = () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (navigator.vibrate) {
      navigator.vibrate(VibrationPattern.Player.ACTION_FAVORITE_HOLD);
    }
    const event_ = new Event("open-add-to-playlist-dialog");
    this.controller.host.dispatchEvent(event_);
  };
  protected renderSkipBackwards(): TemplateResult {
    if (this.hiddenElements.player.skip_backwards_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onSkipBackwards}
        role="filled-variant"
        size="small"
        id="button-skip-backwards"
        elevation="-1"
        class="mpc-button skip backwards"
      >
        <div class="icon-wrapper skip backwards">
          <ha-svg-icon
            .path=${this.Icons.SKIP_BACKWARD}
            class="icons backwards"
            id="icon-backwards"
          ></ha-svg-icon>
        </div>
      </mpc-button>
    `;
  }
  protected renderPrevious(): TemplateResult {
    return html`
      <mpc-button
        .onPressService=${this.onPrevious}
        role="tonal"
        size="large"
        id="button-previous"
        elevation="-1"
        class="mpc-button previous"
      >
        <div class="icon-wrapper previous">
          <ha-svg-icon
            .path=${this.Icons.SKIP_PREVIOUS}
            class="icons previous"
            id="icon-previous"
          ></ha-svg-icon>
        </div>
      </mpc-button>
    `;
  }
  protected renderPlayPause(): TemplateResult {
    const playing = this.playing;
    return html`
      <mpc-button
        .onPressService=${this.onPlayPause}
        role="filled-variant"
        size="large"
        selectable
        ?selected=${playing}
        id="${playing ? `button-play` : `button-pause`}"
        class="mpc-button play-pause"
      >
        <div class="icon-wrapper play-pause">
          <div class="flipper-container">
            <div class="flipper ${playing ? `flipped` : ``}">
              <div class="face playing" ?inert=${!playing}>
                <ha-svg-icon
                  .path=${this.Icons.PAUSE}
                  id="icon-play"
                  class="icons play-pause"
                ></ha-svg-icon>
              </div>
              <div class="face paused" ?inert=${!playing}>
                <ha-svg-icon
                  .path=${this.Icons.PLAY}
                  id="icon-pause"
                  class="icons play-pause"
                ></ha-svg-icon>
              </div>
            </div>
          </div>
        </div>
      </mpc-button>
    `;
  }
  protected renderNext(): TemplateResult {
    return html`
      <mpc-button
        .onPressService=${this.onNext}
        role="tonal"
        size="large"
        id="button-next"
        class="mpc-button next"
        elevation="-1"
      >
        <div class="icon-wrapper skip next">
          <ha-svg-icon
            .path=${this.Icons.SKIP_NEXT}
            class="icons next"
            id="icon-previous"
          ></ha-svg-icon>
        </div>
      </mpc-button>
    `;
  }
  protected renderSkipForwards(): TemplateResult {
    if (this.hiddenElements.player.skip_backwards_button) {
      return html``;
    }
    return html`
      <mpc-button
        .onPressService=${this.onSkipForwards}
        role="filled-variant"
        size="small"
        id="button-skip-forwards"
        elevation="-1"
        class="mpc-button skip forwards"
      >
        <div class="icon-wrapper skip forwards">
          <ha-svg-icon
            .path=${this.Icons.SKIP_FORWARD}
            class="icons forwards"
            id="icon-forwards"
          ></ha-svg-icon>
        </div>
      </mpc-button>
    `;
  }
  protected renderPower(): TemplateResult {
    const feats = this.activeEntity.attributes.supported_features;
    const canToggle =
      playerEntitySupportsFeature(
        feats,
        PlayerEntitySupportedFeatures.TURN_ON,
      ) &&
      playerEntitySupportsFeature(
        feats,
        PlayerEntitySupportedFeatures.TURN_OFF,
      );
    if (this.hiddenElements.player.power_button || !canToggle) {
      return html``;
    }
    const label = this.renderLabel("player.controls.power") as
      string | undefined;
    const icon = this.renderLowerIcon(this.Icons.POWER, `icons power lower`);
    const noLabelClass = label?.length ? `` : `no-label`;
    return html`
      <mpc-button
        .onPressService=${this.onPower}
        role="filled-variant"
        size="medium"
        id="button-power"
        class="mpc-button lower ${noLabelClass}"
        elevation="1"
      >
        ${icon} ${label}
      </mpc-button>
    `;
  }
  protected renderShuffle(): TemplateResult {
    if (this.hiddenElements.player.shuffle_button) {
      return html``;
    }
    const shuffle = this.shuffle;
    const label = this.renderLabel("player.controls.shuffle") as
      string | undefined;
    const _icon = shuffle ? this.Icons.SHUFFLE : this.Icons.SHUFFLE_DISABLED;
    const noLabelClass = label?.length ? `` : `no-label`;
    const activeClass = shuffle ? `active` : ``;

    const iconHtml = this.renderLowerIcon(
      _icon,
      `icons shuffle lower ${activeClass}`,
      label,
    );
    return html`
      <mpc-button
        .onPressService=${this.onShuffle}
        role="filled-variant"
        size="medium"
        selectable
        ?selected=${shuffle}
        elevation=${shuffle ? -1 : 1}
        id="button-shuffle"
        class="mpc-button lower ${activeClass} ${noLabelClass}"
      >
        ${iconHtml} ${label}
      </mpc-button>
    `;
  }
  protected renderRepeat(): TemplateResult {
    if (this.hiddenElements.player.repeat_button) {
      return html``;
    }
    const repeat = this.repeat;
    const repeatOn = repeat != RepeatMode.OFF;

    const label = this.renderLabel("player.controls.repeat") as
      string | undefined;
    const _icon = getRepeatIcon(repeat, this.Icons);
    const noLabelClass = label?.length ? `` : `no-label`;
    const activeClass = repeatOn ? `active` : ``;

    const iconHtml = this.renderLowerIcon(
      _icon,
      `icons repeat lower ${activeClass}`,
      label,
    );
    return html`
      <mpc-button
        .onPressService=${this.onRepeat}
        role="filled-variant"
        size="medium"
        selectable
        ?selected=${repeatOn}
        elevation=${repeatOn ? -1 : 1}
        id="button-repeat"
        class="mpc-button lower ${activeClass} ${noLabelClass}"
      >
        ${iconHtml} ${label}
      </mpc-button>
    `;
  }
  protected renderFavorite(): TemplateResult {
    if (this.hiddenElements.player.favorite_button) {
      return html``;
    }
    const favorite = this.favorite;
    const label = this.renderLabel("player.controls.favorite") as
      string | undefined;
    const noLabelClass = label?.length ? `` : `no-label`;
    const activeClass = favorite ? `active` : ``;
    const _icon = favorite ? this.Icons.HEART_ALT : this.Icons.HEART_PLUS;

    const iconHtml = this.renderLowerIcon(
      _icon,
      `icons favorite lower ${activeClass}`,
      label,
    );
    return html`
      <mpc-button
        .onPressService=${this.onFavorite}
        .onHoldService=${this.onFavoriteHold}
        role="filled-variant"
        size="medium"
        selectable
        ?selected=${favorite}
        elevation=${favorite ? -1 : 1}
        id="button-favorite"
        class="mpc-button lower ${activeClass} ${noLabelClass}"
      >
        ${iconHtml} ${label}
      </mpc-button>
    `;
  }
  protected renderUpperControls(): TemplateResult {
    return html`
      <div id="player-controls-upper" class="player-controls">
        ${this.renderSkipBackwards()} ${this.renderPrevious()}
        ${this.renderPlayPause()} ${this.renderNext()}
        ${this.renderSkipForwards()}
      </div>
    `;
  }
  protected renderLowerControls(): TemplateResult {
    const hiddenElements = this.hiddenElements;
    const allHidden =
      hiddenElements.player.power_button &&
      hiddenElements.player.shuffle_button &&
      hiddenElements.player.repeat_button &&
      hiddenElements.player.favorite_button;
    if (allHidden) {
      return html``;
    }
    return html`
      <div
        id="player-controls-lower"
        class="player-controls"
      >
          ${this.renderPower()}
          ${this.renderShuffle()}
          ${this.renderRepeat()}
          ${this.renderFavorite()}
        </nav>
      </div>
    `;
  }
  protected render(): TemplateResult {
    return html`
      <link
        href="https://cdn.jsdelivr.net/npm/beercss@4.0.20/dist/cdn/beer.min.css"
        rel="stylesheet"
      />
      <div id="div-controls">
        ${this.renderUpperControls()} ${this.renderLowerControls()}
      </div>
    `;
  }
  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return super.shouldUpdate(_changedProperties);
  }
  static get styles(): CSSResultGroup {
    return styles;
  }
  private renderLowerIcon(
    path: string,
    _class: string,
    _label: string | null = null,
  ) {
    const slotAttributes = _label?.length ? literal`slot="start"` : ``;
    return html`
      <ha-svg-icon
        ${slotAttributes}
        .path=${path}
        class="${_class}"
      ></ha-svg-icon>
    `;
  }
  private renderLabel(labelKey: string): string | TemplateResult {
    return html`
      <div class="button-label">${this.controller.translate(labelKey)}</div>
    `;
  }
}
