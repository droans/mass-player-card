import { mdiCreation, mdiHeart, mdiHistory } from "@mdi/js";

import { hiddenElementsConfigItem } from "../utils/config";
import { BaseHiddenElementsConfig, Config } from "./config";
import { MediaTypes } from "../const/enums";

export interface MediaBrowserConfig {
  enabled: boolean;
  favorites: FavoritesConfig;
  recents: FavoritesConfig;
  recommendations: RecommendationsConfig;
  sections: customSection[];
  hide: MediaBrowserHiddenElementsConfig;
  playlists_allow_removing_tracks: boolean;
  default_enqueue_option: EnqueueConfigOptions;
  initial_media_selection: ConfigMediaTypes;
  show_artist_subtitles: boolean;
  chip_sort: ConfigMediaTypes[];
  search_sort: ConfigMediaTypes[];
}

export interface FavoritesConfig {
  enabled: boolean;
  albums: FavoriteItemConfig;
  artists: FavoriteItemConfig;
  audiobooks: FavoriteItemConfig;
  playlists: FavoriteItemConfig;
  podcasts: FavoriteItemConfig;
  radios: FavoriteItemConfig;
  tracks: FavoriteItemConfig;
  show_collection_view: boolean;
  sort_order: GetLibrarySortOrders | null;
}
export interface FavoriteItemConfig {
  enabled: boolean;
  limit: number;
  favorites_only: boolean;
}
export interface customItem {
  name: string;
  image: string;
  media_content_id: never;
  media_content_type: never;
  service: never;
}

export interface RecommendationsConfig {
  enabled: boolean;
  providers?: string[];
  show_collection_view: boolean;
}

export interface customSection {
  name: string;
  image: string;
  media_type: MediaTypes;
  items: customItem[];
}

export interface MediaBrowserHiddenElementsConfig extends BaseHiddenElementsConfig {
  header: boolean;
  header_title: boolean;
  back_button: boolean;
  chips: boolean;
  search_button: boolean;
  titles: boolean;
  enqueue_menu: boolean;
  add_to_queue_button: boolean;
  play_now_button: boolean;
  play_now_clear_queue_button: boolean;
  play_next_button: boolean;
  play_next_clear_queue_button: boolean;
}

export type ConfigMediaTypes =
  "album" | "artist" | "audiobook" | "playlist" | "podcast" | "radio" | "track";

const DEFAULT_INITIAL_MEDIA_SELECTION: ConfigMediaTypes = "album";

export const DEFAULT_CHIP_SORT: ConfigMediaTypes[] = [
  "album",
  "artist",
  "audiobook",
  "playlist",
  "podcast",
  "radio",
  "track",
];

export type GetLibrarySortOrders =
  | "artist_name"
  | "artist_name_desc"
  | "last_played"
  | "last_played_desc"
  | "name"
  | "name_desc"
  | "play_count"
  | "play_count_desc"
  | "position"
  | "position_desc"
  | "random"
  | "random_play_count"
  | "sort_name"
  | "sort_name_desc"
  | "timestamp_added"
  | "timestamp_added_desc"
  | "year"
  | "year_desc";

export type EnqueueConfigOptions =
  | "play_now"
  | "play_now_clear_queue"
  | "play_next"
  | "play_next_clear_queue"
  | "add_to_queue"
  | "radio";
export const DEFAULT_FAVORITES_ONLY = false;

export const DEFAULT_FAVORITE_ITEM_CONFIG: FavoriteItemConfig = {
  enabled: true,
  limit: 25,
  favorites_only: DEFAULT_FAVORITES_ONLY,
};

export const DEFAULT_FAVORITES_CONFIG: FavoritesConfig = {
  enabled: true,
  albums: DEFAULT_FAVORITE_ITEM_CONFIG,
  artists: DEFAULT_FAVORITE_ITEM_CONFIG,
  audiobooks: DEFAULT_FAVORITE_ITEM_CONFIG,
  playlists: DEFAULT_FAVORITE_ITEM_CONFIG,
  podcasts: DEFAULT_FAVORITE_ITEM_CONFIG,
  radios: DEFAULT_FAVORITE_ITEM_CONFIG,
  tracks: DEFAULT_FAVORITE_ITEM_CONFIG,
  show_collection_view: true,
  sort_order: null,
};

export const DEFAULT_MEDIA_BROWSER_HIDDEN_ELEMENTS_CONFIG: MediaBrowserHiddenElementsConfig =
  {
    back_button: false,
    chips: false,
    search_button: false,
    titles: false,
    enqueue_menu: false,
    add_to_queue_button: false,
    play_next_button: false,
    play_next_clear_queue_button: false,
    play_now_button: false,
    play_now_clear_queue_button: false,
    header_title: false,
    header: false,
  };

export const HIDDEN_BUTTON_VALUE = {
  add: "add_to_queue_button",
  play: "play_now_button",
  next: "play_next_button",
  replace: "play_now_clear_queue_button",
  replace_next: "play_next_clear_queue_button",
};

const DEFAULT_CUSTOM_SECTION_CONFIG = [];

const DEFAULT_RECOMMENDATIONS_CONFIG: RecommendationsConfig = {
  enabled: true,
  show_collection_view: true,
};

export const DEFAULT_MEDIA_BROWSER_CONFIG: MediaBrowserConfig = {
  enabled: true,
  favorites: DEFAULT_FAVORITES_CONFIG,
  recents: DEFAULT_FAVORITES_CONFIG,
  recommendations: DEFAULT_RECOMMENDATIONS_CONFIG,
  sections: DEFAULT_CUSTOM_SECTION_CONFIG,
  hide: DEFAULT_MEDIA_BROWSER_HIDDEN_ELEMENTS_CONFIG,
  playlists_allow_removing_tracks: false,
  default_enqueue_option: "play_now",
  show_artist_subtitles: true,
  initial_media_selection: DEFAULT_INITIAL_MEDIA_SELECTION,
  chip_sort: DEFAULT_CHIP_SORT,
  search_sort: DEFAULT_CHIP_SORT,
};

const MEDIA_BROWSER_HIDDEN_ITEMS = [
  "enqueue_menu",
  "add_to_queue_button",
  "play_now_button",
  "play_now_clear_queue_button",
  "play_next_button",
  "play_next_clear_queue_button",
  "back_button",
  "search_button",
  "titles",
  "header",
  "header_title",
  "chips",
];

function favoritesConfigForm(section: string) {
  return {
    name: section,
    type: "expandable",
    schema: [
      {
        name: "",
        type: "grid",
        schema: [
          { name: "enabled", selector: { boolean: {} }, default: true },
          {
            name: "limit",
            selector: { number: { min: 0, max: 500, mode: "box" } },
          },
        ],
      },
    ],
  };
}

function recommendationsConfigForm() {
  return {
    name: "recommendations",
    type: "expandable",
    iconPath: mdiCreation,
    schema: [
      {
        name: "enabled",
        selector: { boolean: {} },
        default: true,
      },
      {
        name: "providers",
        selector: { text: { multiple: true } },
      },
      {
        name: "show_collection_view",
        selector: { boolean: {} },
        default: true,
      },
    ],
  };
}
function sortOrderConfigForm() {
  interface opt {
    value: GetLibrarySortOrders;
    label: string;
  }
  const options: opt[] = [
    {
      value: "artist_name",
      label: "Artist Name (Asc)",
    },
    {
      value: "artist_name_desc",
      label: "Artist Name (Desc)",
    },
    {
      value: "last_played",
      label: "Last Played (Asc)",
    },
    {
      value: "last_played_desc",
      label: "Last Played (Desc)",
    },
    {
      value: "name",
      label: "Name (Asc)",
    },
    {
      value: "name_desc",
      label: "Name (Desc)",
    },
    {
      value: "play_count",
      label: "Play Count (Asc)",
    },
    {
      value: "play_count_desc",
      label: "Play Count (Desc)",
    },
    {
      value: "position",
      label: "Position (Asc)",
    },
    {
      value: "position_desc",
      label: "Position (Desc)",
    },
    {
      value: "random",
      label: "Random",
    },
    {
      value: "random_play_count",
      label: "Random + Least Played",
    },
    {
      value: "sort_name",
      label: "Sort Name (Asc)",
    },
    {
      value: "sort_name_desc",
      label: "Sort Name (Desc)",
    },
    {
      value: "timestamp_added",
      label: "Added (Asc)",
    },
    {
      value: "timestamp_added_desc",
      label: "Added (Desc)",
    },
    {
      value: "year",
      label: "Year (Asc)",
    },
    {
      value: "year_desc",
      label: "Year (Desc)",
    },
  ];
  return {
    name: "sort_order",
    required: false,
    selector: {
      select: {
        multiple: false,
        mode: "dropdown",
        options,
      },
    },
  };
}
function defaultEnqueueOptionConfigForm() {
  interface opt {
    value: EnqueueConfigOptions;
    label: string;
  }
  const options: opt[] = [
    {
      value: "play_now",
      label: "Play Now",
    },
    {
      value: "play_now_clear_queue",
      label: "Play Now and Clear Queue",
    },
    {
      value: "play_next",
      label: "Play Next",
    },
    {
      value: "play_next_clear_queue",
      label: "Play Next and Clear Queue",
    },
    {
      value: "add_to_queue",
      label: "Add to Queue",
    },
    {
      value: "radio",
      label: "Play Radio",
    },
  ];
  return {
    name: "default_enqueue_option",
    required: false,
    selector: {
      select: {
        multiple: false,
        mode: "dropdown",
        options,
      },
    },
  };
}
function defaultInitialMediaSelectionConfigForm() {
  interface opt {
    value: ConfigMediaTypes;
    label: string;
  }
  const options: opt[] = [
    {
      value: "album",
      label: "Albums",
    },
    {
      value: "artist",
      label: "Artists",
    },
    {
      value: "audiobook",
      label: "Audiobooks",
    },
    {
      value: "playlist",
      label: "Playlists",
    },
    {
      value: "podcast",
      label: "Podcasts",
    },
    {
      value: "radio",
      label: "Radio",
    },
    {
      value: "track",
      label: "Tracks",
    },
  ];
  return {
    name: "initial_media_selection",
    required: false,
    selector: {
      select: {
        multiple: false,
        mode: "dropdown",
        options,
      },
    },
  };
}

export function mediaBrowserConfigForm() {
  return [
    { name: "enabled", selector: { boolean: {} }, default: true },
    { name: "columns", selector: { number: { min: 1, max: 10, mode: "box" } } },
    defaultEnqueueOptionConfigForm(),
    defaultInitialMediaSelectionConfigForm(),
    {
      name: "favorites",
      type: "expandable",
      iconPath: mdiHeart,
      schema: [
        {
          name: "show_collection_view",
          selector: { boolean: {} },
          default: true,
        },
        favoritesConfigForm("albums"),
        favoritesConfigForm("artists"),
        favoritesConfigForm("audiobooks"),
        favoritesConfigForm("playlists"),
        favoritesConfigForm("podcasts"),
        favoritesConfigForm("radios"),
        favoritesConfigForm("tracks"),
        sortOrderConfigForm(),
      ],
    },
    {
      name: "recents",
      type: "expandable",
      iconPath: mdiHistory,
      schema: [
        {
          name: "show_collection_view",
          selector: { boolean: {} },
          default: true,
        },
        favoritesConfigForm("album"),
        favoritesConfigForm("artists"),
        favoritesConfigForm("audiobooks"),
        favoritesConfigForm("playlists"),
        favoritesConfigForm("podcasts"),
        favoritesConfigForm("radios"),
        favoritesConfigForm("tracks"),
        sortOrderConfigForm(),
      ],
    },
    recommendationsConfigForm(),
    { name: "show_artist_subtitles", selector: { boolean: {} }, default: true },
    hiddenElementsConfigItem(MEDIA_BROWSER_HIDDEN_ITEMS),
    {
      name: "playlists_allow_removing_tracks",
      selector: { boolean: {} },
      default: false,
    },
  ];
}

function processRecommendations(
  config: MediaBrowserConfig,
): MediaBrowserConfig {
  const recommendationsConfig = config.recommendations;
  return {
    ...config,
    recommendations: {
      ...DEFAULT_RECOMMENDATIONS_CONFIG,
      ...recommendationsConfig,
    },
  };
}

function processHiddenElementsConfig(
  config: MediaBrowserConfig,
): MediaBrowserConfig {
  const hiddenElementsConfig = config.hide;
  return {
    ...config,
    hide: {
      ...DEFAULT_MEDIA_BROWSER_HIDDEN_ELEMENTS_CONFIG,
      ...hiddenElementsConfig,
    },
  };
}

function processFavoriteItemConfig(config: FavoriteItemConfig) {
  const defaultFavoritesConfig = DEFAULT_FAVORITE_ITEM_CONFIG;
  return {
    ...defaultFavoritesConfig,
    ...config,
  };
}

function processRecents(config: MediaBrowserConfig): MediaBrowserConfig {
  let recentsConfig = config.recents;
  recentsConfig = {
    ...DEFAULT_FAVORITES_CONFIG,
    ...recentsConfig,
  };
  recentsConfig = {
    ...recentsConfig,
    albums: processFavoriteItemConfig(recentsConfig.albums),
    artists: processFavoriteItemConfig(recentsConfig.artists),
    audiobooks: processFavoriteItemConfig(recentsConfig.audiobooks),
    playlists: processFavoriteItemConfig(recentsConfig.playlists),
    podcasts: processFavoriteItemConfig(recentsConfig.podcasts),
    radios: processFavoriteItemConfig(recentsConfig.radios),
    tracks: processFavoriteItemConfig(recentsConfig.tracks),
  };
  return {
    ...config,
    recents: recentsConfig,
  };
}
function processFavorites(config: MediaBrowserConfig): MediaBrowserConfig {
  let favoritesConfig = config.favorites;
  favoritesConfig = {
    ...DEFAULT_FAVORITES_CONFIG,
    ...favoritesConfig,
  };
  favoritesConfig = {
    ...favoritesConfig,
    albums: processFavoriteItemConfig(favoritesConfig.albums),
    artists: processFavoriteItemConfig(favoritesConfig.artists),
    audiobooks: processFavoriteItemConfig(favoritesConfig.audiobooks),
    playlists: processFavoriteItemConfig(favoritesConfig.playlists),
    podcasts: processFavoriteItemConfig(favoritesConfig.podcasts),
    radios: processFavoriteItemConfig(favoritesConfig.radios),
    tracks: processFavoriteItemConfig(favoritesConfig.tracks),
  };
  return {
    ...config,
    favorites: favoritesConfig,
  };
}
function processSections(config: MediaBrowserConfig): MediaBrowserConfig {
  let sectionConfig = config.sections;
  sectionConfig = [...DEFAULT_CUSTOM_SECTION_CONFIG, ...sectionConfig];
  return {
    ...config,
    sections: sectionConfig,
  };
}
function processDefaults(config: MediaBrowserConfig) {
  return {
    ...DEFAULT_MEDIA_BROWSER_CONFIG,
    ...config,
  };
}
export function processMediaBrowserConfig(config: Config): Config {
  let browserConfig = config.media_browser;
  browserConfig = processDefaults(browserConfig);
  browserConfig = processFavorites(browserConfig);
  browserConfig = processRecents(browserConfig);
  browserConfig = processSections(browserConfig);
  browserConfig = processRecommendations(browserConfig);
  browserConfig = processHiddenElementsConfig(browserConfig);
  return {
    ...config,
    media_browser: browserConfig,
  };
}
