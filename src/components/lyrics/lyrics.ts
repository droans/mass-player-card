import { consume } from "@lit/context";
import { html, LitElement, PropertyValues, TemplateResult } from "lit";
import {
  customElement,
  property,
  query,
  queryAll,
  state,
} from "lit/decorators.js";
import { controllerContext, trackLyricsContext } from "../../const/context";
import { ShowToastParameters } from "../../const/types";
import { TickSubscriberParameters } from "../../controller/active-player";
import { MassCardController } from "../../controller/controller";
import { delay, fireToast } from "../../utils/utility";
import styles from "./lyrics-styles";

@customElement("mpc-lyrics")
export class MassPlayerCardLyrics extends LitElement {
  @property({ attribute: false }) resetPosition = false;
  @state() private activeLyricIdx = 0;
  @state() private parsedLyrics: [number, string][] = [];

  @queryAll(".lyrics") private lyricDivs?: HTMLDivElement[];

  @query(".lyrics.active") private activeLyric?: HTMLDivElement;
  @query(".container") private scrollContainer?: HTMLDivElement;

  private _controller?: MassCardController;
  private _mediaPosition = 0;
  private _trackLyrics?: Record<number, string>;
  private _ev!: PointerEvent;

  @consume({ context: controllerContext, subscribe: true })
  private set controller(controller: MassCardController | undefined) {
    if (!controller) {
      return;
    }
    this._controller = controller;
    void this.updateProgressWhenReady();
  }
  private get controller() {
    return this._controller;
  }

  @consume({ context: trackLyricsContext, subscribe: true })
  public set trackLyrics(lyrics: Record<number, string> | undefined | null) {
    if (!lyrics || lyrics == this._trackLyrics) {
      return;
    }
    this._trackLyrics = lyrics;
    this.parseLyrics(lyrics);
    this.setActiveLyricsIndex();
    this.resetPosition = true;
  }
  public get trackLyrics() {
    return this._trackLyrics;
  }

  private raiseToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  private async updateProgressWhenReady() {
    if (!this._controller) {
      return;
    }
    await this._controller.asyncActivePlayerReady();
    if (!this._controller.ActivePlayer) {
      return;
    }
    this._controller.ActivePlayer.subscribeToProgress(this.updateProgress);
  }

  private activeLyricsNearCentered(): boolean {
    if (!this.scrollContainer || !this.activeLyric) {
      return false;
    }
    const visibleYMin = this.scrollContainer.scrollTop;
    const containerHeight = this.scrollContainer.offsetHeight;
    const visibleYMax = visibleYMin + containerHeight;
    const midSectionMin = visibleYMin + 0.25 * containerHeight;
    const midSectionMax = visibleYMax - 0.25 * containerHeight;

    const currentLyricScrollTop = this.activeLyric.offsetTop;
    const currentLyricsHeight = this.activeLyric.offsetHeight;
    const currentLyricMidPosition =
      currentLyricScrollTop + 0.5 * currentLyricsHeight;
    return (
      currentLyricMidPosition > midSectionMin &&
      currentLyricMidPosition < midSectionMax
    );
  }

  private updateProgress = (options: TickSubscriberParameters) => {
    this._mediaPosition = options.progress;
    this.setActiveLyricsIndex();
  };
  private parseLyrics(lyrics: Record<number, string>) {
    const parsedLyrics: [number, string][] = Object.entries(lyrics).map(
      (items) => {
        const [tsString, lyric] = items;
        const tsNumber = Number.parseFloat(tsString);
        return [tsNumber, lyric];
      },
    );
    this.parsedLyrics = parsedLyrics;
  }
  private setActiveLyricsIndex() {
    const lyricsBefore = this.parsedLyrics.filter((item) => {
      return item[0] <= this._mediaPosition;
    });
    if (lyricsBefore.length === 0) {
      this.activeLyricIdx = 0;
      return;
    }
    this.activeLyricIdx = lyricsBefore.length - 1;
  }
  private getCenteredLyric(): HTMLDivElement | undefined {
    if (!this.scrollContainer || !this.lyricDivs) {
      return;
    }

    const visibleYMin = this.scrollContainer.scrollTop;
    const containerHeight = this.scrollContainer.offsetHeight;
    const midPoint = visibleYMin + 0.5 * containerHeight;
    const centeredLyric = [...this.lyricDivs].find((lyricDiv) => {
      const lyricDivTop = lyricDiv.offsetTop;
      const lyricDivHeight = lyricDiv.offsetHeight;
      const lyricDivBottom = lyricDivTop + lyricDivHeight;
      return lyricDivTop <= midPoint && lyricDivBottom >= midPoint;
    });
    return centeredLyric;
  }
  private async centerActiveLyric() {
    if (
      !this.activeLyric ||
      (!this.activeLyricsNearCentered() && !this.resetPosition)
    ) {
      return;
    }
    const scrollOptions = {
      behavior: `smooth`,
      block: `center`,
      container: "nearest",
    } as ScrollIntoViewOptions;
    this.activeLyric.scrollIntoView(scrollOptions);
    await delay(100);
    this.activeLyric.scrollIntoView(scrollOptions);
  }

  protected onLyricClick = async (event_: PointerEvent) => {
    if (event_.button != 0) {
      return;
    }
    this._ev = event_;
    const element = event_.target as HTMLDivElement;
    const attributes = element.attributes;
    const timestamp = attributes.getNamedItem("timestamp");
    if (!timestamp) {
      return;
    }
    if (!this.controller?.Actions?.actionSeek) {
      this.raiseToast("Cannot seek - action not found");
      return;
    }
    try {
      await this.controller.Actions.actionSeek(
        Number.parseFloat(timestamp.value),
      );
    } catch {
      this.raiseToast(`Could not seek - action failed.`);
    }
  };

  protected renderLyric(
    lyric: string,
    lyricTs: number,
    index: number,
  ): TemplateResult {
    const posClass =
      this.activeLyricIdx > index
        ? `before`
        : this.activeLyricIdx < index
          ? `after`
          : `active`;
    return html`
      <div
        class="lyrics ${posClass}"
        timestamp="${lyricTs}"
        @click=${this.onLyricClick}
      >
        ${lyric}
      </div>
    `;
  }
  protected renderLyrics(): TemplateResult[] {
    return this.parsedLyrics.map((item, index) => {
      return this.renderLyric(item[1], item[0], index);
    });
  }

  protected render(): TemplateResult {
    return html` <div class="container">${this.renderLyrics()}</div> `;
  }

  protected updated(_changedProperties: PropertyValues): void {
    if (
      this.activeLyric &&
      (_changedProperties.has("activeLyricIdx") ||
        _changedProperties.has(`parsedLyrics`) ||
        this.resetPosition)
    ) {
      void this.centerActiveLyric();
    }
  }

  static get styles() {
    return styles;
  }
}
