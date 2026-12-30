import { CSSResultOrNative, html, TemplateResult } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import { getAlbumServiceResponse } from "mass-queue-types/packages/mass_queue/actions/get_album";
import { DefaultImageSizes } from "../../const/common";
import { getTranslation } from "../../utils/translations";
import { delay } from "../../utils/utility";
import { BrowserViewBase } from "../browser-collection-view/browser-view-base";
import styles from "./browser-album-view-styles";
import sharedStyles from "./browser-view-shared-styles";

@customElement("mpc-collection-album-view")
export class MassBrowserAlbumView extends BrowserViewBase {
  // Metadata for album
  @state() private albumMetadata?: getAlbumServiceResponse;

  @query("#collection-info") private infoElement?: HTMLElement;

  // Ask HA to return the tracks in the album
  public async getTracks() {
    if (!this.browserActions || !this.collectionData || !this.activePlayer) {
      return;
    }
    this.loading = true;
    try {
      const tracks = await this.browserActions.actionGetAlbumTracks(
        this.collectionData.media_content_id,
        this.activePlayer.entity_id,
        DefaultImageSizes.MEDIA_ROW,
      );
      this.tracks = tracks.response.tracks;
      this.setHiddenElements();
      await this.getMetadata();
    } catch {
      this.tracks = undefined;
      this.raiseToast(`Failed to get tracks for album.`);
    } finally {
      this.loading = false;
    }
  }
  public async getMetadata() {
    if (!this.browserActions || !this.collectionData || !this.activePlayer) {
      return;
    }
    const metadata = await this.browserActions.actionGetAlbumData(
      this.collectionData.media_content_id,
      this.activePlayer.entity_id,
    );
    this.albumMetadata = metadata;
  }

  private animateHeaderInfo() {
    const kf = {
      fontSize: "0.7em",
    };
    this.addScrollAnimation(kf, this.infoElement as HTMLElement);
  }
  private animateHeader() {
    this.animateHeaderElement();
    this.animateHeaderImage();
    this.animateHeaderTitle();
    this.animateHeaderInfo();
    this.animateHeaderEnqueue();
  }

  protected renderHeader(): TemplateResult {
    return html`
      <div id="collection-image">
        ${this.renderImage()}
        <div id="enqueue">${this.renderEnqueue()}</div>
      </div>
      <div id="overview">${this.renderOverview()}</div>
    `;
  }
  protected renderOverview(): TemplateResult {
    const trackLabel = getTranslation(
      "browser.collections.track_count",
      this.hassUIServices,
    ) as string;
    const loadingLabel = getTranslation(
      "browser.loading",
      this.hassUIServices,
    ) as string;
    const noTracksFoundLabel = getTranslation(
      "browser.collections.label.no_tracks",
      this.hassUIServices,
    ) as string;
    const unknownLabel = getTranslation(
      "browser.collections.label.unknown",
      this.hassUIServices,
    ) as string;

    const trackString = this.tracks
      ? `${this.tracks.length.toString()} ${trackLabel}`
      : this.loading
        ? loadingLabel
        : noTracksFoundLabel;
    const metadata = this.albumMetadata?.response;
    const artists = metadata?.artists ?? [];
    const artistLs = artists.map((artist) => {
      return artist.name;
    });
    const artistString =
      artistLs.length > 0
        ? artistLs.join(", ")
        : this.loading
          ? loadingLabel
          : unknownLabel;
    return html`
      ${this.renderTitle()}
      <div id="collection-info">
        <div id="collection-artists">${artistString}</div>
        <div id="tracks-length">${trackString}</div>
        <div id="collection-year">${metadata?.year ?? ``}</div>
      </div>
    `;
  }

  protected async testAnimation(delayMs = 50) {
    await delay(delayMs);
    if (
      !this.animationsAdded &&
      (this.virtElement?.scrollHeight ?? 0) >
        (this.tracksElement?.offsetHeight ?? 1) &&
      this.titleElement &&
      this.infoElement &&
      this.enqueueElement &&
      this.imageDivElement
    ) {
      this.animationsAdded = true;
      this.animateHeader();
    } else {
      if (delayMs > 1000) {
        return;
      }
      await this.testAnimation(delayMs * 2);
    }
  }

  static get styles(): CSSResultOrNative[] {
    return [styles, sharedStyles];
  }
}
