import { createContext } from "@lit/context";

import {
  mediaCardAlbumData,
  mediaCardArtistData,
  mediaCardTracksData,
  type ExtendedHass,
  type ExtendedHassEntity,
  type newMediaBrowserItemsConfig,
  type PlayerData,
  type PlayersHass,
  type QueueItems,
  type UIServicesHass,
} from "./types";

import { DynamicScheme } from "@ktibow/material-color-utilities-nightly";
import { PlayerFeature } from "mass-queue-types/packages/mass_queue/types/enums";
import { getInfoSuccessWSResponseSchema } from "mass-queue-types/packages/mass_queue/ws/get_info";
import { getQueueInfoSuccessWSServiceResponseSchema } from "mass-queue-types/packages/mass_queue/ws/get_queue_info";
import { getUserInfoSuccessWSResponseSchema } from "mass-queue-types/packages/mass_queue/ws/get_user_info";
import {
  Config,
  HiddenElementsConfig,
  type EntityConfig,
} from "../config/config";
import { MassCardController } from "../controller/controller";
import { uuid4 } from "../utils/utility";
import { Sections } from "./enums";
import { Icons } from "./icons";
export type { EntityConfig } from "../config/config";

export const hassPlayersContext = createContext<PlayersHass>(uuid4());
export const hassUIServicesContext = createContext<UIServicesHass>(uuid4());
export const hassUpdatedContext = createContext<ExtendedHass>(uuid4());

export const activeEntityConfigContext = createContext<EntityConfig>(uuid4());
export const activePlayerDataContext = createContext<PlayerData>(uuid4());
export const activePlayerNameContext = createContext<string>(uuid4());
export const activeMediaPlayerContext =
  createContext<ExtendedHassEntity>(uuid4());

export const volumeMediaPlayerContext =
  createContext<ExtendedHassEntity>(uuid4());

export const groupedPlayersContext = createContext<string[]>(uuid4());
export const groupVolumeContext = createContext<number>(uuid4());

export const configContext = createContext<Config>(uuid4());

export const activeSectionContext = createContext<Sections>(uuid4());

export const controllerContext = createContext<MassCardController>(uuid4());

export const expressiveSchemeContext = createContext<DynamicScheme | undefined>(
  uuid4(),
);
export const useExpressiveContext = createContext<boolean>(uuid4());
export const useVibrantContext = createContext<boolean>(uuid4());
export const IconsContext = createContext<Icons>(uuid4());

export const queueContext = createContext<QueueItems | null>(uuid4());

export const mediaBrowserCardsContext =
  createContext<newMediaBrowserItemsConfig>(uuid4());

export const hiddenElementsConfigContext =
  createContext<HiddenElementsConfig>(uuid4());

export const activeAlbumCollectionContext = createContext<
  mediaCardAlbumData | undefined
>(uuid4());
export const albumsCollectionContext =
  createContext<mediaCardAlbumData[]>(uuid4());
export const activeArtistCollectionContext = createContext<
  mediaCardArtistData | undefined
>(uuid4());
export const artistsCollectionContext =
  createContext<mediaCardArtistData[]>(uuid4());
export const tracksCollectionContext = createContext<
  mediaCardTracksData | undefined
>(uuid4());

export const canGroupWithContext = createContext<string[]>(uuid4());

export const activeQueueInfoContext =
  createContext<getQueueInfoSuccessWSServiceResponseSchema>(uuid4());

export const activePlayerFeaturesContext =
  createContext<PlayerFeature[]>(uuid4());

export const activeEntityInfoContext =
  createContext<getInfoSuccessWSResponseSchema>(uuid4());

export const activeUserInfoContext =
  createContext<getUserInfoSuccessWSResponseSchema>(uuid4());
export const trackLyricsContext = createContext<
  Record<number, string> | null | undefined
>(uuid4());
