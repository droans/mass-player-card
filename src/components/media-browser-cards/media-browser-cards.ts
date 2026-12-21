import { html, LitElement, TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";

import "./media-card";

import { mediaCardData, MediaCardItem } from "../../const/types";

import { flow } from "@lit-labs/virtualizer/layouts/flow.js";
import { grid } from "@lit-labs/virtualizer/layouts/grid.js";
import { consume } from "@lit/context";
import { literal } from "lit/static-html.js";
import {
  CardEnqueueService,
  CardSelectedService,
  GoToAlbumService,
  GoToArtistService,
  GoToDynamicPlaylistService,
} from "../../const/actions";
import { IconsContext } from "../../const/context";
import { EnqueueOptions } from "../../const/enums";
import { Icons } from "../../const/icons";
import styles from "./media-browser-cards-styles";

export type SectionType = "favorite" | "recent" | "recommendation" | "search";

@customElement("mpc-browser-cards")
export class MediaBrowserCards extends LitElement {
  @property({ attribute: "title" }) title!: string;
  // optional icon (mdi path) shown before the title, in the accent colour
  @property({ attribute: false }) titleIcon?: string;
  @property({ attribute: "id" }) id!: string;
  @property({ attribute: "direction", type: String })
  direction: "horizontal" | "vertical" = "horizontal";
  @property({ attribute: false })
  public onEnqueueAction!: CardEnqueueService;
  @property({ attribute: false })
  public onSelectAction!: CardSelectedService;
  @property({ attribute: false })
  public onDrillAction!: (
    mediaType: string,
    mediaId: string,
    mediaTitle: string,
  ) => void;
  @property({ attribute: false })
  public onGoToArtistAction!: GoToArtistService;
  @property({ attribute: false })
  public onGoToAlbumAction!: GoToAlbumService;
  @property({ attribute: false })
  public onGoToDynamicPlaylistAction!: GoToDynamicPlaylistService;
  @property({ attribute: "section-type", type: String })
  public sectionType!: SectionType | "drill";
  @property({ attribute: "hide-drilldown", type: Boolean })
  public hideDrillDown = false;
  @property({ attribute: "skeleton", type: Boolean })
  public skeleton = false;

  @state()
  private _cards!: MediaCardItem[];
  // columns of the vertical ("see all") grid, from the available width
  @state() private _columns = 2;
  private _resizeObserver?: ResizeObserver;
  private static readonly MIN_CARD_WIDTH = 150;
  private static readonly CARD_GAP = 8;

  connectedCallback(): void {
    super.connectedCallback();
    this._resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      const { MIN_CARD_WIDTH, CARD_GAP } = MediaBrowserCards;
      const columns = Math.max(
        2,
        Math.floor((width + CARD_GAP) / (MIN_CARD_WIDTH + CARD_GAP)),
      );
      if (columns != this._columns) {
        this._columns = columns;
      }
    });
    // the host is display:inline (no width of its own): measure #cards
    void this.updateComplete.then(() => {
      const cards = this.renderRoot.querySelector("#cards");
      if (cards) {
        this._resizeObserver?.observe(cards);
      }
    });
  }
  disconnectedCallback(): void {
    this._resizeObserver?.disconnect();
    super.disconnectedCallback();
  }

  @consume({ context: IconsContext }) public Icons!: Icons;

  @property({ attribute: false })
  public set cards(cards: MediaCardItem[]) {
    if (cards == this._cards) {
      return;
    }
    this._cards = cards;
  }
  public get cards() {
    return this._cards;
  }

  private onItemSelected = (data: mediaCardData, target: HTMLElement) => {
    return this.onSelectAction(data, target);
  };
  private onEnqueue = (data: mediaCardData, enqueue: EnqueueOptions) => {
    this.onEnqueueAction(data, enqueue);
  };
  private onDrill = () => {
    this.onDrillAction(this.sectionType, this.id, this.title);
  };
  protected renderCard(card: MediaCardItem): TemplateResult {
    const queueable = [
      "service",
      "playlist",
      "album",
      "artist",
      "podcast",
    ].includes(card.data.type)
      ? literal`queueable`
      : literal``;
    return html`
      <mpc-browser-media-card
        .config=${card}
        .onSelectAction=${this.onItemSelected}
        .onEnqueueAction=${this.onEnqueue}
        .onGoToArtistAction=${this.onGoToArtistAction}
        .onGoToAlbumAction=${this.onGoToAlbumAction}
        .onGoToDynamicPlaylistAction=${this.onGoToDynamicPlaylistAction}
        direction="${this.direction}"
        ${queueable}
      ></mpc-browser-media-card>
    `;
  }
  protected renderSkeleton(): TemplateResult {
    return html`
      <lit-virtualizer
        id="cards-virtualizer"
        .items=${[1, 2, 3, 4, 5, 6, 7, 8]}
        .layout=${grid({ flex: { preserve: "aspect-ratio" } })}
        .renderItem=${(i) => {
          return html`
            <mpc-browser-media-card
              skeleton
              fake="${i}"
            ></mpc-browser-media-card>
          `;
        }}
      >
      </lit-virtualizer>
    `;
  }
  protected renderVerticalCards(): TemplateResult {
    // Virtualize rows of cards; CSS grid lays out the columns in each row.
    const columns = this._columns;
    const rows: MediaCardItem[][] = [];
    for (let i = 0; i < this.cards.length; i += columns) {
      rows.push(this.cards.slice(i, i + columns));
    }
    return html`
      <lit-virtualizer
        id="cards-virtualizer"
        .items=${rows}
        .layout=${flow({ direction: "vertical" })}
        .renderItem=${(row: MediaCardItem[]) => {
          return html`
            <div class="cards-row" style="--columns: ${columns}">
              ${row.map((card) => this.renderCard(card))}
            </div>
          `;
        }}
      >
      </lit-virtualizer>
    `;
  }
  protected renderCards(): TemplateResult {
    if (this.skeleton) {
      return this.renderSkeleton();
    }
    if (this.direction == "vertical") {
      return this.renderVerticalCards();
    }
    return html`
      <lit-virtualizer
        id="cards-virtualizer"
        .items=${this.cards}
        .layout=${flow({ direction: "horizontal" })}
        .renderItem=${(item: MediaCardItem) => {
          return this.renderCard(item);
        }}
      >
      </lit-virtualizer>
    `;
  }

  protected renderDrillButton(): TemplateResult {
    if (this.sectionType == "drill" || this.hideDrillDown) {
      return html``;
    }
    return html`
      <div id="drill-button">
        <mpc-button
          .onPressService=${this.onDrill}
          role="plain"
          size="xsmall"
          elevation="none"
          class="button drill"
        >
          <ha-svg-icon
            .path=${this.Icons.ARROW_RIGHT_CIRCLE}
            class="svg drill"
          ></ha-svg-icon>
        </mpc-button>
      </div>
    `;
  }

  protected render(): TemplateResult {
    return html`
      <div id="title-div">
        <div id="title">
          ${
            this.titleIcon
              ? html`<ha-svg-icon
                  class="title-icon"
                  .path=${this.titleIcon}
                ></ha-svg-icon>`
              : ""
          }
          <span class="title-text">${this.title}</span>
        </div>
        ${this.renderDrillButton()}
      </div>
      <div id="cards">${this.renderCards()}</div>
    `;
  }

  static get styles() {
    return styles;
  }
}
