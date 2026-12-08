/* eslint-disable no-console */
import {
  getQueueItemsServiceData,
  getQueueItemsServiceResponse,
  getQueueItemsServiceSchema,
  queueItems,
} from "mass-queue-types/packages/mass_queue/actions/get_queue_items";
import {
  getImageWSServiceResponse,
  getImageWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_image";
import {
  getInfoWSResponseSchema,
  getInfoWSServiceSchema,
} from "mass-queue-types/packages/mass_queue/ws/get_info";
import {
  getQueueServiceResponse,
  getQueueServiceSchema,
} from "mass-queue-types/packages/music_assistant/actions/get_queue";
import { Thumbnail } from "../const/enums";
import { ExtendedHass } from "../const/types";
import { getThumbnail } from "../utils/thumbnails";

export default class QueueActions {
  private _hass!: ExtendedHass;
  public _player_entity!: string;

  constructor(hass: ExtendedHass, playerEntity: string) {
    this.hass = hass;
    this.player_entity = playerEntity;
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
  public set player_entity(entity: string) {
    this._player_entity = entity;
  }
  public get player_entity() {
    return this._player_entity;
  }
  async getQueue(options?: {
    limit_before?: number;
    limit_after?: number;
    limit?: number;
    offset?: number;
  }): Promise<queueItems | null> {
    const serviceData: getQueueItemsServiceData = {
      entity: this.player_entity,
    };
    if (options?.limit_before) {
      serviceData.limit_before = options.limit_before;
    }
    if (options?.limit_after) {
      serviceData.limit_after = options.limit_after;
    }
    if (options?.limit) {
      serviceData.limit = options.limit;
    }
    if (options?.offset) {
      serviceData.offset = options.offset;
    }
    const data: getQueueItemsServiceSchema = {
      type: "call_service",
      domain: "mass_queue",
      service: "get_queue_items",
      service_data: serviceData,
      return_response: true,
    };
    const resp = await this.hass.callWS<getQueueItemsServiceResponse>(data);
    const result: queueItems = resp.response[this.player_entity];
    return result;
  }
  async getQueueDetails(entityId: string): Promise<getQueueServiceResponse> {
    const data: getQueueServiceSchema = {
      type: "call_service",
      domain: "music_assistant",
      service: "get_queue",
      service_data: {
        entity_id: entityId,
      },
      return_response: true,
    };
    return await this.hass.callWS<getQueueServiceResponse>(data);
  }
  async playQueueItem(queueItemId: string) {
    try {
      await this.hass.callService("mass_queue", "play_queue_item", {
        entity: this.player_entity,
        queue_item_id: queueItemId,
      });
    } catch (error) {
      console.error("Error selecting queue item", error);
    }
  }
  async removeQueueItem(queueItemId: string) {
    try {
      await this.hass.callService("mass_queue", "remove_queue_item", {
        entity: this.player_entity,
        queue_item_id: queueItemId,
      });
    } catch (error) {
      console.error("Error removing queue item", error);
    }
  }
  async MoveQueueItemNext(queueItemId: string) {
    try {
      await this.hass.callService("mass_queue", "move_queue_item_next", {
        entity: this.player_entity,
        queue_item_id: queueItemId,
      });
    } catch (error) {
      console.error("Error moving queue item next", error);
    }
  }
  async MoveQueueItemUp(queueItemId: string) {
    try {
      await this.hass.callService("mass_queue", "move_queue_item_up", {
        entity: this.player_entity,
        queue_item_id: queueItemId,
      });
    } catch (error) {
      console.error("Error moving queue item up", error);
    }
  }
  async MoveQueueItemDown(queueItemId: string) {
    try {
      await this.hass.callService("mass_queue", "move_queue_item_down", {
        entity: this.player_entity,
        queue_item_id: queueItemId,
      });
    } catch (error) {
      console.error("Error moving queue item down", error);
    }
  }
  async clearQueue(entityId: string = this.player_entity) {
    await this.hass.callService("media_player", "clear_playlist", {
      entity_id: entityId,
    });
  }
  async getMediaImage(
    mediaUri: string,
    forceDownload = false,
    entityIdOrConfigEntryId: string,
    fallbackThumbnail: Thumbnail = Thumbnail.DISC,
  ): Promise<string> {
    const configEntry = entityIdOrConfigEntryId.includes(".")
      ? await this.getPlayerMassQueueConfigEntry(entityIdOrConfigEntryId)
      : entityIdOrConfigEntryId;
    const data: getImageWSServiceSchema = {
      type: "mass_queue/get_image",
      config_entry_id: configEntry,
      media_uri: mediaUri,
      force_download: forceDownload,
    };
    const resp = await this.hass.callWS<getImageWSServiceResponse>(data);
    if (resp.status) {
      return resp.image;
    }
    return getThumbnail(this.hass, fallbackThumbnail);
  }
  private async getPlayerMassQueueConfigEntry(
    entityId: string,
  ): Promise<string> {
    const info = await this.actionGetPlayerInfo(entityId);
    if (!info?.status) {
      throw new Error(
        `Unable to find Music Assistant Queue Actions integration for ${entityId}!`,
      );
    }
    return info.entries.mass_queue;
  }
  async actionGetPlayerInfo(
    entityId: string,
  ): Promise<getInfoWSResponseSchema | null> {
    const data: getInfoWSServiceSchema = {
      type: "mass_queue/get_info",
      entity_id: entityId,
    };
    return await this.hass.callWS(data);
  }
}
