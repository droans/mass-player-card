import { CSSResultOrNative, html, TemplateResult } from "lit";
import { customElement, query, state } from "lit/decorators.js";
import { getPlaylistServiceResponse } from "mass-queue-types/packages/mass_queue/actions/get_playlist";
import { PlaylistTrack } from "mass-queue-types/packages/mass_queue/actions/get_playlist_tracks";
import { DefaultImageSizes } from "../../const/common";
import { TrackRemovedEventData } from "../../const/events";
import { getTranslation } from "../../utils/translations";
import { delay, formatDuration } from "../../utils/utility";
import { BrowserViewBase } from "../browser-collection-view/browser-view-base";
import styles from "./browser-playlist-view-styles";
import sharedStyles from "./browser-view-shared-styles";

@customElement("mpc-collection-playlist-view")
export class MassBrowserPlaylistView extends BrowserViewBase {
  // Metadata for playlist
  @state() private playlistMetadata?: getPlaylistServiceResponse;

  @query("#collection-info") private infoElement?: HTMLElement;

  // Duration of playlist
  private playlistDuration = 0;

  // Ask HA to return the tracks in the playlist
  public async getTracks() {
    if (!this.browserActions || !this.collectionData || !this.activePlayer) {
      return;
    }
    this.loading = true;
    try {
      const tracks = await this.browserActions.actionGetPlaylistTracks(
        this.collectionData.media_content_id,
        this.activePlayer.entity_id,
        DefaultImageSizes.MEDIA_ROW,
      );
      this.tracks = tracks.response.tracks;
      this.loading = false;
      let dur = 0;
      this.tracks.forEach((track) => {
        dur += track.duration ?? 0;
      });
      this.playlistDuration = dur;
      this.setHiddenElements();
      await this.getPlaylistMetadata();
    } catch {
      this.raiseToast(`Failed to get tracks for playlist!`);
      this.tracks = undefined;
    } finally {
      this.loading = false;
    }
  }
  public async getPlaylistMetadata() {
    if (!this.browserActions || !this.collectionData || !this.activePlayer) {
      return;
    }
    const metadata = await this.browserActions.actionGetPlaylistData(
      this.collectionData.media_content_id,
      this.activePlayer.entity_id,
    );
    this.playlistMetadata = metadata;
  }

  private animateHeaderInfo() {
    const kf = {
      fontSize: "0.8em",
    };
    this.addScrollAnimation(kf, this.infoElement as HTMLElement);
  }
  private animateHeader() {
    this.animateHeaderElement();
    this.animateHeaderImage();
    this.animateHeaderTitle();
    this.animateHeaderInfo();
    this.animateHeaderEnqueue();
    this.animateTracksElement();
  }

  private onTrackRemoved = (event_: TrackRemovedEventData) => {
    const data = event_.detail;
    const pos = data.position;
    const tracks = (this.tracks as PlaylistTrack[])
      .filter((track) => {
        return track.position != pos;
      })
      .map((track) => {
        if (track.position > pos) {
          track.position -= 1;
        }
        return track;
      });
    this.tracks = tracks;
  };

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
    const unknwonOwnerLabel = getTranslation(
      "browser.collections.playlist.unknown_owner",
      this.hassUIServices,
    ) as string;
    const noTracksFoundLabel = getTranslation(
      "browser.collections.label.no_tracks",
      this.hassUIServices,
    ) as string;
    const trackString = this.tracks
      ? `${this.tracks.length.toString()} ${trackLabel}`
      : this.loading
        ? loadingLabel
        : noTracksFoundLabel;
    const owner = this.playlistMetadata?.response.owner ?? unknwonOwnerLabel;
    return html`
      ${this.renderTitle()}
      <div id="collection-info">
        <div id="tracks-length">${trackString}</div>
        <div id="playlist-duration">
          ${formatDuration(this.playlistDuration)}
        </div>
        <div id="playlist-owner">${owner}</div>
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
