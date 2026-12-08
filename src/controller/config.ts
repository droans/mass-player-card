import { ContextProvider } from "@lit/context";
import {
  Config,
  EntityConfig,
  HiddenElementsConfig,
  processConfig,
} from "../config/config";
import {
  DEFAULT_MEDIA_BROWSER_HIDDEN_ELEMENTS_CONFIG,
  MediaBrowserHiddenElementsConfig,
} from "../config/media-browser";
import {
  DEFAULT_PLAYER_HIDDEN_ELEMENTS_CONFIG,
  PlayerHiddenElementsConfig,
} from "../config/player";
import {
  DEFAULT_PLAYER_QUEUE_HIDDEN_ELEMENTS_CONFIG,
  PlayerQueueHiddenElementsConfig,
} from "../config/player-queue";
import {
  DEFAULT_PLAYERS_HIDDEN_ELEMENTS_CONFIG,
  PlayersHiddenElementsConfig,
} from "../config/players";
import { hiddenElementsConfigContext, IconsContext } from "../const/context";
import { getIcons, Icons } from "../const/icons";
import { getHiddenElements } from "../utils/config";
import { jsonMatch } from "../utils/utility";

export class MassCardConfigController {
  private _config?: Config;
  private _activeEntityConfig?: EntityConfig;
  private _icons: ContextProvider<typeof IconsContext>;

  private _hiddenElementsConfig: ContextProvider<
    typeof hiddenElementsConfigContext
  >;
  private _host: HTMLElement;

  constructor(host: HTMLElement) {
    this._host = host;
    this._icons = new ContextProvider(host, { context: IconsContext });

    this._hiddenElementsConfig = new ContextProvider(host, {
      context: hiddenElementsConfigContext,
    });
  }
  public set config(config: Config) {
    if (jsonMatch(this._config, config)) {
      return;
    }
    const config_ = processConfig(config);
    this._config = config_;
    this.Icons = getIcons();
    this.updateHiddenElements();
  }
  public get config() {
    return this._config as Config;
  }

  public set activeEntityConfig(config: EntityConfig) {
    this._activeEntityConfig = config;
    this.updateHiddenElements();
  }
  public get activeEntityConfig() {
    return this._activeEntityConfig as EntityConfig;
  }

  private set HiddenElements(elements: HiddenElementsConfig) {
    this._hiddenElementsConfig.setValue(elements);
  }
  public get HiddenElements() {
    return this._hiddenElementsConfig.value;
  }

  private updateHiddenElements() {
    /* eslint-disable @typescript-eslint/no-unnecessary-condition */
    if (!this.config && !this.activeEntityConfig) {
      return;
    }
    const ent_ = this.activeEntityConfig?.hide;
    const c = this.config;
    const config: HiddenElementsConfig = {
      player: c?.player.hide ?? ent_?.player,
      queue: c?.queue.hide ?? ent_?.queue,
      media_browser: c?.media_browser.hide ?? ent_?.media_browser,
      players: c?.players.hide ?? ent_?.players,
    };

    const ent = this.activeEntityConfig?.hide ?? config;
    /* eslint-enable @typescript-eslint/no-unnecessary-condition */

    const musicPlayerHiddenElements = getHiddenElements(
      DEFAULT_PLAYER_HIDDEN_ELEMENTS_CONFIG,
      config.player,
      ent.player,
    ) as PlayerHiddenElementsConfig;

    const playerQueueHiddenElements = getHiddenElements(
      DEFAULT_PLAYER_QUEUE_HIDDEN_ELEMENTS_CONFIG,
      config.queue,
      ent.queue,
    ) as PlayerQueueHiddenElementsConfig;

    const mediaBrowserHiddenElements = getHiddenElements(
      DEFAULT_MEDIA_BROWSER_HIDDEN_ELEMENTS_CONFIG,
      config.media_browser,
      ent.media_browser,
    ) as MediaBrowserHiddenElementsConfig;

    const playersHiddenElements = getHiddenElements(
      DEFAULT_PLAYERS_HIDDEN_ELEMENTS_CONFIG,
      config.players,
      ent.players,
    ) as PlayersHiddenElementsConfig;
    this.HiddenElements = {
      player: musicPlayerHiddenElements,
      queue: playerQueueHiddenElements,
      media_browser: mediaBrowserHiddenElements,
      players: playersHiddenElements,
    };
  }
  private set Icons(icons: Icons) {
    this._icons.setValue(icons);
  }
  public get Icons() {
    return this._icons.value;
  }

  public get Entities() {
    return this.config.entities;
  }
  public get MediaBrowser() {
    return this.config.media_browser;
  }
  public get PlayerQueue() {
    return this.config.queue;
  }
  public get MusicPlayer() {
    return this.config.player;
  }
  public get Players() {
    return this.config.players;
  }
}
