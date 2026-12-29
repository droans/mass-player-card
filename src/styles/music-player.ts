import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  /* Artwork */
  /* Large */
  @container player (height >= 47rem) {
    .artwork {
      --artwork-height: var(--artwork-height-large);
    }
  }
  /* Medium */
  @container player ((height >= 42rem) and (height < 47rem)) {
    .artwork {
      --artwork-height: var(--artwork-height-medium);
    }
  }
  /* Small */
  @container player ((height >= 38rem) and (height < 42rem)) {
    .artwork {
      --artwork-height: var(--artwork-height-small);
    }
  }
  /* XSmall */
  @container player ((height < 38rem)) {
    .artwork {
      --artwork-height: var(--artwork-height-xsmall);
    }
  }

  /* Controls */
  /* Large */
  @container player (height >= 48rem) {
    .controls {
      --play-pause-icon-height: var(--play-pause-icon-height-large);
      --next-prev-icon-height: var(--next-prev-icon-height-large);
    }
  }
  /* Medium */
  @container player ((height >= 43rem) and (height < 48rem)) {
    .controls {
      --play-pause-icon-height: var(--play-pause-icon-height-medium);
      --next-prev-icon-height: var(--next-prev-icon-height-medium);
      --play-pause-button-height: var(--play-pause-icon-height-medium);
      --next-prev-button-height: var(--next-prev-icon-height-medium);
    }
  }
  /* Small */
  @container player ((height >= 38rem) and (height < 43rem)) {
    .controls {
      --play-pause-icon-height: var(--play-pause-icon-height-small);
      --next-prev-icon-height: var(--next-prev-icon-height-small);
      --play-pause-button-height: var(--play-pause-icon-height-small);
      --next-prev-button-height: var(--next-prev-icon-height-small);
    }
  }
  /* XSmall */
  @container player ((height < 38rem)) {
    .controls {
      --play-pause-icon-height: var(--play-pause-icon-height-xsmall);
      --next-prev-icon-height: var(--next-prev-icon-height-xsmall);
      --play-pause-button-height: var(--play-pause-icon-height-xsmall);
      --next-prev-button-height: var(--next-prev-icon-height-xsmall);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .flipper {
      transition: none;
    }
  }

  button.hidden {
    background: unset;
    border: unset;
  }
  ha-dialog.dialog.go-to {
    --ha-dialog-width-md: 35rem;
    .items {
      row-gap: 4px;
      display: flex;
      flex-direction: column;
    }

    .item::part(base) {
      border-radius: 8px;
      background-color: var(--md-sys-color-surface);
    }
    .item:first-of-type::part(base) {
      border-radius: var(--default-border-radius) var(--default-border-radius)
        8px 8px;
    }
    .item:last-of-type::part(base) {
      border-radius: 8px 8px var(--default-border-radius)
        var(--default-border-radius);
    }
  }
  mpc-player-artwork {
    display: flex;
    justify-content: center;
    justify-self: center;
    height: var(--artwork-height);
    aspect-ratio: 1;
    box-shadow: var(--md-sys-elevation-level4);
    border-radius: var(--artwork-border-radius);
  }

  .active-track {
    margin-inline: 1.75rem;
    text-align: center;
    overflow: hidden;
    padding-top: 1rem;
  }
  .artwork-button {
    --button-button-height: 3rem;
    --button-button-width: 3rem;
    --button-icon-size: 2rem;
    --icons-div-height: calc(var(--button-icon-size) * 2 + 0.5rem);
    .icons {
      display: block;
      position: absolute;
      height: var(--button-icon-size);
      width: var(--button-icon-size);
      top: calc(50% - (var(--button-icon-size) / 2));
      left: calc(50% - (var(--button-icon-size) / 2));
      overflow: hidden;
      .icons-scroller {
        transition-duration: var(--transition-duration-lyrics-icon, 500ms);
        transition-property: top;
        display: flex;
        flex-direction: column;
        row-gap: 0.5rem;
        position: absolute;
        left: 0%;
        &.show-lyrics {
          top: 0;
        }
        &.hide-lyrics {
          top: calc(-100% - 0.5rem);
        }
        .icon-artwork-button {
          height: var(--button-icon-size);
          width: var(--button-icon-size);
        }
      }
    }
  }
  .buttons-start {
    display: flex;
    position: absolute;
    top: 0.5rem;
    left: 0.5rem;
    column-gap: 0.5rem;
  }
  #container {
    height: var(--mass-player-card-height);
    border-radius: var(--expressive-border-radius-container);
    display: flex;
    flex-direction: column;
    container-name: player;
    container-type: size;
    row-gap: 0.5rem;
  }
  .controls {
    display: flex;
    flex-direction: column;
  }
  .face {
    inset: 0;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    &.front {
      transform: rotateY(0deg);
      position: relative;
    }
    &.lyrics {
      transform: rotateY(180deg);
      position: absolute;
      padding-bottom: 0.5rem;
    }
  }
  .flipper {
    position: relative;
    height: var(--artwork-height);
    transform-style: preserve-3d;
    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    &.flipped {
      transform: rotateY(180deg);
    }
    flex: 1;
  }
  #header {
    justify-self: center;
    padding-block: 8px;
    display: flex;
    width: 100%;
  }
  .lyrics {
    height: calc(100% - 1rem);
  }
  .menu-grouped {
    position: absolute;
    right: 1rem;
  }
  .menu-item {
    border-radius: 10% / 50%;
    --md-sys-shape-corner-medium: 1.5em;
    .player-menu-icon {
      height: 2rem;
      width: 2rem;
    }
  }
  .menu-player {
  }
  .menu-player-selector {
    justify-content: center;
    display: flex;
    width: 100%;
  }
  #player-card-header {
    width: 100%;
    z-index: 3;
    border-radius: var(--default-border-radius) var(--default-border-radius) 0px
      0px;
  }
  .player-menu-trigger {
    --button-button-height: 3rem;
    --button-button-width: 3rem;
    display: block;
  }
  .player-menu-trigger-icon {
    --mdc-icon-size: 2rem;
  }
  .player-track-artist {
    line-height: 1em;
    color: var(--md-sys-color-on-primary-container) !important;
    text-shadow: 0 0 var(--md-sys-color-on-primary-container);
    font-family: var(--expressive-font-family);
    font-style: italic;
    font-size: 1.5em;
    font-variation-settings: "ROND" 100;
    font-weight: 300;
    font-stretch: 50%;
  }
  .player-track-title {
    white-space: nowrap;
    text-overflow: clip;
    color: var(--md-sys-color-on-primary-container);
    text-shadow: 0px 0px var(--md-sys-color-primary);
    font-size: 2.5rem;
    font-weight: 500;
    font-stretch: 25%;
    font-style: italic;
    font-variation-settings: "ROND" 100;
    line-height: 1.3em;
    font-family: var(--expressive-font-family);
    margin-top: -0.2em;
  }
  .thumbnail {
    height: 3rem;
    width: 3rem;
    border-radius: 0.75rem;
  }
  .title {
    font-size: 1.5rem;
    font-weight: 500;
    font-variation-settings: "ROND" 100;
    font-stretch: 75%;
  }
  #volume {
    flex: 1;
    align-content: end;
    padding-bottom: 1rem;
  }
`;
