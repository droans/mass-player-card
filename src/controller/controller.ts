import { ContextProvider } from "@lit/context";
import {
  getUserInfoSuccessWSResponseSchema,
  getUserInfoWSResponseSchema,
  getUserInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_user_info";
import { Config } from "../config/config";
import {
  activeSectionContext,
  hassPlayersContext,
  hassUIServicesContext,
  hassUpdatedContext,
} from "../const/context";
import { Sections } from "../const/enums";
import { ExtendedHass } from "../const/types";
import { getTranslation } from "../utils/translations";
import {
  delay,
  jsonMatch,
  playersHaveUpdated,
  uiConfigUpdated,
} from "../utils/utility";
import { ActionsController } from "./actions";
import { ActivePlayerController } from "./active-player";
import { MediaBrowserController } from "./browser";
import { MassCardConfigController } from "./config";
import { QueueController } from "./queue";

export class MassCardController {
  // this._updatedHass is always kept updated.
  private _updatedHass = new ContextProvider(document.body, {
    context: hassUpdatedContext,
  });
  // this._playersHass is only updated when players have changed.
  private _playersHass = new ContextProvider(document.body, {
    context: hassPlayersContext,
  });
  // this._hassUI is only updated when UI config options have changed.
  private _hassUI = new ContextProvider(document.body, {
    context: hassUIServicesContext,
  });
  private _host!: HTMLElement;

  private configController: MassCardConfigController;
  private _activePlayerController?: ActivePlayerController;
  private _actionsController?: ActionsController;
  private _queueController?: QueueController;
  private _browserController?: MediaBrowserController;
  private _activeSection: ContextProvider<typeof activeSectionContext>;
  private _connected = true;
  private _reconnected = false;
  private _massUser?: string | null;
  private _massUserInfo?: getUserInfoSuccessWSResponseSchema;

  private activePlayerReadyPromise: Promise<void>;
  private markActivePlayerReady!: () => void;

  private queueReadyPromise: Promise<void>;
  private markQueueReady!: () => void;

  private browserReadyPromise: Promise<void>;
  private markBrowserReady!: () => void;

  constructor(host: HTMLElement) {
    this.host = host;
    this.configController = new MassCardConfigController(host);
    this._activeSection = new ContextProvider(this.host, {
      context: activeSectionContext,
    });
    this.activePlayerReadyPromise = new Promise((resolve) => {
      this.markActivePlayerReady = resolve;
    });
    this.queueReadyPromise = new Promise((resolve) => {
      this.markQueueReady = resolve;
    });
    this.browserReadyPromise = new Promise((resolve) => {
      this.markBrowserReady = resolve;
    });
  }
  public set host(host: HTMLElement) {
    this._host = host;
  }
  public get host() {
    return this._host;
  }
  private setupIfReady() {
    this._setupActiveController();
    // Needs the active entity, and must run before the browser loads its items.
    void this.setMassUser();
    this._setupActionsController();
    this._setupQueueController();
    this._setupBrowserController();
  }
  private _setupActiveController() {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (this.hass && this.Config && !this.ActivePlayer) {
      this.ActivePlayer = new ActivePlayerController(
        this.hass,
        this.Config,
        this.host,
      );
      this.markActivePlayerReady();
    }
  }
  private _setupActionsController() {
    if (!this.config || !this.hass || !this.ActivePlayer || this.Actions) {
      return;
    }
    this.Actions = new ActionsController(
      this.host,
      this.hass,
      this.ActivePlayer.activeEntityConfig,
    );
  }
  private _setupQueueController() {
    if (!this.hass || !this.activeEntity || !this.config || this.Queue) {
      return;
    }
    this.Queue = new QueueController(
      this.hass,
      this.activeEntity,
      this.config,
      this.host,
    );
    this.markQueueReady();
  }
  private _setupBrowserController() {
    if (!this.hass || !this.config || !this.activeEntityId || this.Browser) {
      return;
    }
    this.Browser = new MediaBrowserController(
      this.hass,
      this.config,
      this.activeEntityId,
      this.host,
      this.massUser,
    );
    this.markBrowserReady();
  }

  public set hass(hass: ExtendedHass | undefined) {
    if (!hass) {
      return;
    }
    this._updatedHass.value = hass;
    if (
      playersHaveUpdated(hass, this._playersHass.value, this.config?.entities)
    ) {
      this._playersHass.value = hass;
      this.setupIfReady();
    }
    if (uiConfigUpdated(hass, this._hassUI.value)) {
      this._hassUI.value = hass;
    }
    /* eslint-disable @typescript-eslint/no-non-null-assertion */
    if (this.ActivePlayer) {
      this.ActivePlayer.hass = hass;
    }
    this.Actions!.hass = hass;
    this.Queue!.hass = hass;
    /* eslint-enable @typescript-eslint/no-non-null-assertion */
    if (this._reconnected) {
      this._reconnected = false;
      this.hassReconnected();
    }
  }
  public get hass() {
    return this._updatedHass.value;
  }

  public set config(config: Config | undefined) {
    if (jsonMatch(this.configController.config, config) || !config) {
      return;
    }
    this.configController.config = config;
    this.setupIfReady();
  }
  public get config() {
    return this.configController.config;
  }
  public get Config() {
    return this.configController;
  }
  public set activeEntityId(entity: string) {
    if (this.ActivePlayer) {
      this.ActivePlayer.setActivePlayer(entity);
      if (this.Actions) {
        this.Actions.setEntityConfig(this.ActivePlayer.activeEntityConfig);
      }
      this.Config.activeEntityConfig = this.ActivePlayer.activeEntityConfig;
    }
    if (this.Queue) {
      this.Queue.setActiveEntityId(entity);
    }
    if (this.Browser) {
      this.Browser.activeEntityId = entity;
    }
    this._massUser = undefined;
    this._massUserInfo = undefined;
    void this.setMassUser();
  }
  public get activeEntityId(): string {
    return this.ActivePlayer?.activeEntityConfig.entity_id ?? "";
  }
  public get activeEntity() {
    return this.ActivePlayer?.activeMediaPlayer;
  }
  public get volumeEntity() {
    return this.ActivePlayer?.volumeMediaPlayer;
  }
  public set activeSection(section: Sections | undefined) {
    if (!section) {
      return;
    }
    if (section != this.activeSection) {
      this._activeSection.setValue(section);
      const event_ = new CustomEvent("section-changed", { detail: section });
      this.host.dispatchEvent(event_);
      if (section != Sections.MEDIA_BROWSER && this.Browser) {
        this.Browser.activeAlbumCollectionData = undefined;
        this.Browser.activeArtistCollectionData = undefined;
        this.Browser.activeTracksCollectionData = undefined;
      }
    }
  }
  public get activeSection() {
    return this._activeSection.value;
  }
  public get ActivePlayer() {
    return this._activePlayerController;
  }
  private set ActivePlayer(controller: ActivePlayerController | undefined) {
    if (!controller) {
      return;
    }
    this._activePlayerController = controller;
  }
  public get Actions() {
    return this._actionsController;
  }
  private set Actions(controller: ActionsController | undefined) {
    if (!controller) {
      return;
    }
    this._actionsController = controller;
  }

  public get Queue() {
    return this._queueController;
  }
  private set Queue(controller: QueueController | undefined) {
    if (!controller) {
      return;
    }
    this._queueController = controller;
  }

  public get Browser() {
    return this._browserController;
  }
  private set Browser(controller: MediaBrowserController | undefined) {
    if (!controller) {
      return;
    }
    this._browserController = controller;
  }

  public set massUser(user: string | null | undefined) {
    this._massUser = user;
    if (this.Browser) {
      this.Browser.massUser = user;
    }
  }
  public get massUser() {
    return this._massUser;
  }
  public set massUserInfo(
    userInfo: getUserInfoSuccessWSResponseSchema | undefined,
  ) {
    this._massUserInfo = userInfo;
    if (this.Browser) {
      this.Browser.massUserInfo = userInfo;
    }
  }
  public get massUserInfo() {
    return this._massUserInfo;
  }
  public disconnected() {
    /* eslint-disable @typescript-eslint/no-non-null-assertion */
    this.ActivePlayer!.disconnected();
    this.Actions!.disconnected();
    this.Queue!.disconnected();
    this.Browser!.disconnected();
    this._connected = false;
  }
  public connected() {
    this._connected = true;
    this._reconnected = true;
  }
  private hassReconnected() {
    const hass = this.hass as ExtendedHass;
    this.ActivePlayer!.reconnected(hass);
    this.Actions!.reconnected(hass);
    this.Queue!.reconnected(hass);
    this.Browser!.reconnected(hass);
    /* eslint-emable @typescript-eslint/no-non-null-assertion */
  }
  public async asyncActivePlayerReady(): Promise<void> {
    return this.activePlayerReadyPromise;
  }
  public async asyncQueueReady(): Promise<void> {
    return this.queueReadyPromise;
  }
  public async asyncBrowserReady(): Promise<void> {
    return this.browserReadyPromise;
  }
  public translate(key: string) {
    return getTranslation(key, this.hass);
  }
  private async setMassUser(retry = 0) {
    if (this.massUser || this.massUser === null) {
      return;
    }
    if (!this.config?.user || !this.hass || !this.activeEntityId) {
      return;
    }
    const massUser = this.getMassUser(this.hass);
    if (massUser == undefined) {
      this._throwMAUserError();
      return;
    }
    this.massUser = massUser;
    try {
      const userInfo = await this.getMassUserInfo(this.hass, massUser);
      if (!userInfo.status) {
        return;
      }
      this.massUserInfo = userInfo;
    } catch (error) {
      if (retry >= 5) {
        this._throwMAUserError();
        throw error;
      }
      await delay(250 * retry);
      await this.setMassUser(retry + 1);
    }
  }
  private _throwMAUserError() {
    const hassUser = this.hass!.user.id;
    const userConfig = this.config!.user;
    const formattedConfig =
      typeof userConfig === "string" ? userConfig : JSON.stringify(userConfig);
    const eventDetail = {
      detail: {
        hass_user: hassUser,
        user_config: formattedConfig,
      },
    };
    const event = new CustomEvent("user-not-found", eventDetail);
    this.host.dispatchEvent(event);
  }

  public getMassUser(hass: ExtendedHass): string | null | undefined {
    const user = this.config?.user;
    if (!user) {
      return null;
    }
    if (typeof user === "string") {
      return user;
    }
    const currentUser = hass.user.id;
    const result = user.find((user_) => {
      return user_.hass_user_id == currentUser;
    });
    return result?.mass_username;
  }

  public async getMassUserInfo(
    hass: ExtendedHass,
    massUser: string,
  ): Promise<getUserInfoWSResponseSchema> {
    const data: getUserInfoWSServiceSchema = {
      type: "mass_queue/get_user_info",
      entity_id: this.activeEntityId,
      username: massUser,
    };
    const result = hass.callWS<getUserInfoWSResponseSchema>(data);
    return result;
  }
}
