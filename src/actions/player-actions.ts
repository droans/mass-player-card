/* eslint-disable no-console */
import { HassEntity } from "home-assistant-js-websocket";
import { skipServiceSchema } from "mass-queue-types/packages/mass_queue/actions/skip";
import {
  getInfoWSResponseSchema,
  getInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_info";
import { RepeatMode } from "../const/enums";
import { ExtendedHass, ExtendedHassEntity } from "../const/types";
import { isEffectivelyMuted, muteTargets } from "../utils/utility";
import { WSResponseSchemaFailure } from "mass-queue-types/packages/mass_queue/types/ws";

export default class PlayerActions {
  private _hass!: ExtendedHass;
  constructor(hass: ExtendedHass) {
    this.hass = hass;
  }
  public set hass(hass: ExtendedHass) {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (hass) {
      this._hass = hass;
    }
  }
  public get hass() {
    return this._hass;
  }

  async actionPlayPause(entity: HassEntity) {
    try {
      await this.hass.callService("media_player", "media_play_pause", {
        entity_id: entity.entity_id,
      });
    } catch (error) {
      console.error(`Error calling play/pause`, error);
    }
  }
  async actionMuteToggle(entity: HassEntity) {
    // Assume that entity might not be updated
    const states = this.hass.states as Record<string, ExtendedHassEntity>;
    const ent = states[entity.entity_id];
    const mute = !isEffectivelyMuted(states, ent);
    const targets = muteTargets(states, ent).map((target) => target.entity_id);
    try {
      await this.hass.callService("media_player", "volume_mute", {
        entity_id: targets.length > 0 ? targets : entity.entity_id,
        is_volume_muted: mute,
      });
    } catch (error) {
      console.error(`Error calling mute`, error);
    }
  }
  async actionNext(entity: HassEntity) {
    try {
      await this.hass.callService("media_player", "media_next_track", {
        entity_id: entity.entity_id,
      });
    } catch (error) {
      console.error(`Error calling play next`, error);
    }
  }
  async actionPrevious(entity: HassEntity) {
    try {
      await this.hass.callService("media_player", "media_previous_track", {
        entity_id: entity.entity_id,
      });
    } catch (error) {
      console.error(`Error calling play previous`, error);
    }
  }
  async actionShuffleToggle(entity: HassEntity) {
    const shuffle = !entity.attributes.shuffle;
    try {
      await this.hass.callService("media_player", "shuffle_set", {
        entity_id: entity.entity_id,
        shuffle,
      });
    } catch (error) {
      console.error(`Error calling shuffle`, error);
    }
  }
  async actionRepeatSet(entity: HassEntity, repeatMode: RepeatMode) {
    try {
      await this.hass.callService("media_player", "repeat_set", {
        entity_id: entity.entity_id,
        repeat: repeatMode,
      });
    } catch (error) {
      console.error(`Error calling repeat`, error);
    }
  }
  async actionSetVolume(entity: HassEntity, volume: number) {
    try {
      await this.hass.callService("media_player", "volume_set", {
        entity_id: entity.entity_id,
        volume_level: volume,
      });
    } catch (error) {
      console.error(`Error setting volume`, error);
    }
  }
  async actionSeek(entity: HassEntity, position: number) {
    try {
      await this.hass.callService("media_player", "media_seek", {
        entity_id: entity.entity_id,
        seek_position: position,
      });
    } catch (error) {
      console.error(`Error calling repeat`, error);
    }
  }
  async actionTogglePlayer(entity: HassEntity) {
    try {
      await this.hass.callService("media_player", "toggle", {
        entity_id: entity.entity_id,
      });
    } catch (error) {
      console.error(`Error calling repeat`, error);
    }
  }
  async actionAddFavorite(entity: HassEntity) {
    const deviceId = this.hass.entities[entity.entity_id].device_id;
    try {
      await this.hass.callService("button", "press", {
        device_id: deviceId,
      });
    } catch (error) {
      console.error(`Error setting favorite`, error);
    }
  }
  async actionRemoveFavorite(entity: HassEntity) {
    try {
      await this.hass.callService("mass_queue", "unfavorite_current_item", {
        entity: entity.entity_id,
      });
    } catch (error) {
      console.error(`Error unfavoriting item for entity.`, error);
    }
  }
  async actionUnjoinPlayers(playerEntity: string) {
    try {
      await this.hass.callService("media_player", "unjoin", {
        entity_id: playerEntity,
      });
    } catch (error) {
      console.error(`Error unjoining players`, error);
    }
  }
  async actionSkip(playerEntity: ExtendedHassEntity, skipSeconds: number) {
    const data: skipServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "skip",
      service_data: {
        entity: playerEntity.entity_id,
        skip_seconds: skipSeconds,
      },
    };
    await this.hass.sendWS(data);
  }
  async actionAddToPlaylist(
    mediaUri: string,
    playlistUri: string,
    entity: ExtendedHassEntity,
  ): Promise<void> {
    const playerInfo = await this.actionGetPlayerInfo(entity);
    if (!playerInfo?.status) {
      throw new Error((playerInfo as WSResponseSchemaFailure).message);
    }
    const massEntry = playerInfo.entries.mass_queue;
    const playlistUriSplit = playlistUri.split("/");
    const playlistId = playlistUriSplit[playlistUriSplit.length - 1];
    const data = {
      type: "call_service",
      domain: "mass_queue",
      service: "send_command",
      service_data: {
        command: "music/playlists/add_playlist_tracks",
        config_entry_id: massEntry,
        data: {
          db_playlist_id: playlistId,
          uris: [mediaUri],
        },
      },
    };
    await this.hass.callWS(data);
  }
  async actionGetPlayerInfo(
    entity: ExtendedHassEntity,
  ): Promise<getInfoWSResponseSchema | null> {
    const data: getInfoWSServiceSchema = {
      type: "mass_queue/get_info",
      entity_id: entity.entity_id,
    };
    return await this.hass.callWS(data);
  }
}
