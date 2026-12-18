import { consume } from "@lit/context";
import {
  CSSResultGroup,
  html,
  LitElement,
  PropertyValues,
  TemplateResult,
} from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { PlaylistTrack } from "mass-queue-types/packages/mass_queue/actions/get_playlist_tracks";
import { Track } from "mass-queue-types/packages/mass_queue/utils";
import { Config, EntityConfig } from "../../config/config";
import {
  GoToAlbumService,
  GoToArtistService,
  GoToDynamicPlaylistService,
} from "../../const/actions";
import { DefaultImageSizeNumeric } from "../../const/common";
import {
  activeEntityConfigContext,
  configContext,
  controllerContext,
  hassUIServicesContext,
  IconsContext,
  useVibrantContext,
} from "../../const/context";
import { EnqueueOptions, Thumbnail } from "../../const/enums";
import { MenuButtonEventData } from "../../const/events";
import { Icons } from "../../const/icons";
import { EnqueueConfigMap } from "../../const/media-browser";
import {
  ListItemData,
  ListItems,
  mediaCardServiceData,
  ShowToastParameters,
  UIServicesHass,
} from "../../const/types";
import { MassCardController } from "../../controller/controller";
import {
  getImageURLWithFallbacks,
  getThumbnail,
  handleImageFallback,
  ImageURLWithFallbacks,
} from "../../utils/thumbnails";
import { getTranslation } from "../../utils/translations";
import { fireToast } from "../../utils/utility";
import styles from "./browser-collection-track-row-styles";

@customElement("mpc-collection-track-row")
export class MassPlaylistTrackRow extends LitElement {
  @property({ attribute: false }) _track!: Track | PlaylistTrack;
  @property({ attribute: "divider", type: Boolean }) divider = false;
  @property({ attribute: "playlist", type: Boolean }) playlist = false;
  @property({ attribute: false }) collectionURI!: string;
  @property({ attribute: false }) onGoToArtistAction?: GoToArtistService;
  @property({ attribute: false }) onGoToAlbumAction?: GoToAlbumService;
  @property({ attribute: false })
  onGoToDynamicPlaylistAction?: GoToDynamicPlaylistService;
  private _activeEntityConfig?: EntityConfig;

  @state() private images?: ImageURLWithFallbacks;
  // @state() private defaultImageURL?: string;
  // private fallbackImageURL?: string;
  // private fallbackThumbnail?: string;

  @consume({ context: configContext, subscribe: true })
  private cardConfig!: Config;
  @consume({ context: controllerContext, subscribe: true })
  private controller?: MassCardController;
  @consume({ context: useVibrantContext, subscribe: true })
  private useVibrant?: boolean;
  @consume({ context: hassUIServicesContext, subscribe: false })
  private uiHass!: UIServicesHass;

  _enqueueButtons?: ListItems;
  private _Icons?: Icons;

  @property({ attribute: false })
  public set track(track: Track | PlaylistTrack) {
    this._track = track;
    this.getTrackImage();
  }
  public get track() {
    return this._track;
  }

  private get browserActions() {
    if (!this.controller?.Actions) {
      return;
    }
    return this.controller.Actions.browserActions;
  }
  @consume({ context: IconsContext, subscribe: true })
  public set Icons(icons: Icons | undefined) {
    this._Icons = icons;
    this.setEnqueueButtons();
  }
  public get Icons() {
    return this._Icons;
  }

  @consume({ context: activeEntityConfigContext, subscribe: true })
  private set activeEntityConfig(config: EntityConfig | undefined) {
    if (this._activeEntityConfig == config) {
      return;
    }
    this._activeEntityConfig = config;
  }
  private get activeEntityConfig() {
    return this._activeEntityConfig;
  }

  @property({ attribute: false })
  private set enqueueButtons(buttons: ListItems | undefined) {
    this._enqueueButtons = buttons;
    this.setEnqueueButtons();
  }
  private get enqueueButtons() {
    return this._enqueueButtons;
  }

  private raiseToast(message: string) {
    const details: ShowToastParameters = {
      message,
    };
    fireToast(this, details);
  }

  private hasThumbnails() {
    const hasDefault = (this.images?.imageUrl.length ?? 0) > 0;
    const hasFallback = (this.images?.fallbackUrl?.length ?? 0) > 0;
    const hasFallbackThumbnail =
      (this.images?.fallbackThumbnail.length ?? 0) > 0;
    return hasDefault || hasFallback || hasFallbackThumbnail;
  }
  private setEnqueueButtons() {
    if (!this._enqueueButtons || !this.Icons?.CLOSE || !this.playlist) {
      return;
    }
    const buttons = this._enqueueButtons;
    let shouldUpdate = true;
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (buttons) {
      shouldUpdate =
        buttons.findIndex((item) => {
          return item.option == "remove";
        }) == -1;
    }
    if (shouldUpdate) {
      const removePlaylistButton: ListItemData = {
        option: "remove",
        icon: this.Icons.CLOSE,
        title: getTranslation(
          "browser.playlists.remove_track",
          this.uiHass,
        ) as string,
      };
      this._enqueueButtons = [...this._enqueueButtons, removePlaylistButton];
    }
  }

  private getTrackImage() {
    if (this.hasThumbnails()) {
      return;
    }
    const entInfo = this.controller?.ActivePlayer?.entityInfo;
    const entry = entInfo?.status ? entInfo.entries.mass_queue : undefined;
    this.images = getImageURLWithFallbacks({
      hass: this.uiHass,
      mediaUri: this.track.media_content_id,
      mediaImage: this.track.media_image,
      configEntryId: entry,
      token: this.controller?.ActivePlayer?.accessToken,
      fallbackThumbnail: Thumbnail.CLEFT,
      imageSize: DefaultImageSizeNumeric.MEDIA_ROW,
    });
    // this.defaultImageURL = imgs.imageUrl;
    // this.fallbackImageURL = imgs.fallbackUrl;
    // this.fallbackThumbnail = imgs.fallbackThumbnail;
  }
  private enqueueTrack = (enqueue: EnqueueOptions) => {
    if (!this.activeEntityConfig) {
      this.raiseToast(`Cannot enqueue track - no active player found!`);
      return;
    }
    const ent = this.activeEntityConfig.entity_id;
    const user = this.controller?.massUser;
    void this.browserActions?.actionEnqueueMedia(
      ent,
      this.track.media_content_id,
      "music",
      enqueue,
      user,
    );
  };

  private _createMediaCardServiceData(): mediaCardServiceData {
    return {
      type: "service",
      media_content_id: this.track.media_content_id,
      media_content_type: "track",
    };
  }
  private onGoToAlbum = () => {
    if (!this.onGoToAlbumAction) {
      return;
    }
    void this.onGoToAlbumAction(this._createMediaCardServiceData());
  };
  private onGoToArtist = () => {
    if (!this.onGoToArtistAction) {
      return;
    }
    void this.onGoToArtistAction(this._createMediaCardServiceData());
  };
  private onGoToDynamicPlaylist = () => {
    if (!this.onGoToDynamicPlaylistAction) {
      return;
    }
    this.onGoToDynamicPlaylistAction(this._createMediaCardServiceData());
  };
  private onPlaylistItemSelected = (event_: Event) => {
    event_.stopPropagation();
    void this.playTrackEnqueuePlaylist();
  };
  private async playTrackEnqueuePlaylist() {
    if (!this.activeEntityConfig) {
      this.raiseToast(`Cannot enqueue playlist - no active player found!`);
      return;
    }
    const ent = this.activeEntityConfig.entity_id;
    const actions = this.browserActions;
    const uri = this.track.media_content_id;
    const enqueue =
      EnqueueConfigMap[this.cardConfig.media_browser.default_enqueue_option];
    const user = this.controller?.massUser;
    await actions?.actionEnqueueMedia(
      ent,
      uri,
      "music",
      enqueue == EnqueueOptions.RADIO ? EnqueueOptions.PLAY_NOW : enqueue,
      user,
    );
    await actions?.actionEnqueueMedia(
      ent,
      this.collectionURI,
      "playlist",
      EnqueueOptions.PLAY_NEXT,
      user,
    );
  }
  private removeTrackFromPlaylist() {
    if (!this.activeEntityConfig) {
      this.raiseToast(
        `Cannot remove track from playlist - no active player found!`,
      );
      return;
    }
    const playlistId = this.collectionURI.split("//")[1].split("/")[1];
    const position = (this.track as PlaylistTrack).position;
    void this.browserActions?.actionRemovePlaylistTrack(
      playlistId,
      position,
      this.activeEntityConfig.entity_id,
    );
    const data = {
      detail: {
        playlist: this.collectionURI,
        position,
      },
    };
    const event_ = new CustomEvent("playlist-track-removed", data);
    this.dispatchEvent(event_);
  }
  private onMenuItemSelected = (event_: MenuButtonEventData) => {
    event_.stopPropagation();
    const option = event_.detail.option;
    if (option == "remove") {
      this.removeTrackFromPlaylist();
    } else if (option == "go_to_album") {
      this.onGoToAlbum();
    } else if (option == "go_to_artist") {
      this.onGoToArtist();
    } else if (option == "go_to_dynamic_playlist") {
      this.onGoToDynamicPlaylist();
    } else {
      this.enqueueTrack(option as EnqueueOptions);
    }
  };

  protected renderTitle(): TemplateResult {
    return html`
      <div
        class="title track"
      >
        ${this.track.media_title}
      </span>
    `;
  }
  protected renderArtist(): TemplateResult {
    return html`
      <div
        class="title artist"
      >
        ${this.track.media_artist}
      </span>
    `;
  }
  protected renderMenuButton(): TemplateResult {
    return html`
      <span
        slot="end"
        class="menu-button"
        @click=${(event: Event) => {
          event.stopPropagation();
        }}
      >
          <mpc-menu-button
            id="menu-button"
            .iconPath=${this.Icons?.OVERFLOW}
            @menu-item-selected=${this.onMenuItemSelected}
            fixedMenuPosition
            naturalMenuWidth
            scheme="plain"
            outlined
            elevation="0"
            .items=${this.enqueueButtons}
          >
          </mpc-menu-button>
        </div>
      </span>
    `;
  }
  protected renderThumbnail(): TemplateResult {
    const thumb = getThumbnail(this.uiHass, Thumbnail.CLEFT);
    const fallbackImages = [
      this.images?.imageUrl,
      this.images?.fallbackUrl,
      this.images?.fallbackThumbnail,
    ];
    const _imgs = fallbackImages.filter(Boolean) as string[];
    const img = _imgs.length > 0 ? _imgs[0] : thumb;
    return html`
      <img
        class="thumbnail"
        slot="start"
        src="${img}"
        @error=${handleImageFallback(fallbackImages)}
        loading="lazy"
      />
    `;
  }
  protected render(): TemplateResult {
    const vibrantClass = this.useVibrant ? `vibrant` : ``;
    return html`
      <ha-list-item-button
        class="button ${vibrantClass}"
        @click=${this.onPlaylistItemSelected}
        type="button"
      >
        ${this.renderThumbnail()}
        <span slot="headline" id="headline">
          ${this.renderTitle()} ${this.renderArtist()}
        </span>
        ${this.renderMenuButton()}
      </ha-list-item-button>
      ${this.divider ? html`<div class="divider"></div>` : ``}
    `;
  }

  protected shouldUpdate(_changedProperties: PropertyValues): boolean {
    return _changedProperties.size > 0;
  }

  static get styles(): CSSResultGroup {
    return styles;
  }
}
