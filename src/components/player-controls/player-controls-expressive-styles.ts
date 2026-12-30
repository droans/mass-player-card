import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  :host {
    --lower-button-border-radius: 8px;
    --lower-button-start-border-radius: 24px 8px 8px 24px;
    --lower-button-end-border-radius: 8px 24px 24px 8px;
    --lower-button-only-border-radius: 24px 24px 24px 24px;

    --lower-controls-first-button-start-border-radius: 24px;
    --lower-controls-first-button-end-border-radius: 8px;
    --lower-controls-last-button-start-border-radius: 8px;
    --lower-controls-last-button-end-border-radius: 24px;
    --lower-controls-only-button-start-border-radius: 24px;
    --lower-controls-only-button-end-border-radius: 24px;
    --lower-controls-button-start-border-radius: 8px;
    --lower-controls-button-end-border-radius: 8px;

    --next-border-radius: 36px 18px 18px 36px !important;
    --next-start-border-radius: 18px;
    --next-end-border-radius: 36px;
    --prev-start-border-radius: 36px;
    --prev-end-border-radius: 18px;
    --prev-border-radius: 18px 36px 36px 18px !important;

    --play-pause-border-radius: 18px !important;
    --icon-transition-duration: 350ms;
  }

  .button-label {
    display: contents;
  }

  #button-next {
    --ha-button-start-border-radius: var(--next-start-border-radius);
    --ha-button-end-border-radius: var(--next-end-border-radius);
    --used-button-border-radius: var(--prev-border-radius);
    --button-button-height: max(
      100%,
      var(--play-pause-icon-height),
      var(--next-prev-button-height)
    );
  }
  #button-previous {
    --ha-button-start-border-radius: var(--prev-start-border-radius);
    --ha-button-end-border-radius: var(--prev-end-border-radius);
    --used-button-border-radius: var(--next-border-radius);
    --button-button-height: max(
      100%,
      var(--play-pause-icon-height),
      var(--next-prev-button-height)
    );
  }
  #button-skip-backwards,
  #button-skip-forwards {
    place-content: center;
  }

  #div-controls {
    container-name: controls;
    container-type: inline-size;
    row-gap: 6px;
    display: grid;
    margin-bottom: 6px;
  }

  .icon-wrapper {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    transition-duration: var(--icon-transition-duration);
    transition-property: transform;
    transform: scale(1);
    height: 100%;
    place-content: center;
    &:hover {
      transform: scale(1.2);
    }
  }
  .face {
    inset: 0;
    -webkit-backface-visibility: hidden;
    backface-visibility: hidden;
    position: relative;
    &.playing {
      transform: rotateY(180deg);
    }
    &.paused {
      transform: rotateY(0deg);
      position: absolute;
    }
  }
  .flipper {
    position: relative;
    transform-style: preserve-3d;
    transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
    &.flipped {
      transform: rotateY(-180deg);
    }
    flex: 1;
  }
  .icons {
    &.favorite.lower.active {
      color: var(--md-sys-color-tertiary);
    }
    &.lower {
      height: var(--icon-height);
      width: var(--icon-height);
    }
    &.next,
    &.previous {
      height: var(--next-prev-icon-height);
      width: var(--next-prev-icon-height);
    }
    &.play-pause {
      height: var(--play-pause-icon-height);
      width: var(--play-pause-icon-height);
    }
  }

  .mpc-button.lower {
    --ha-button-start-border-radius: var(
      --lower-controls-button-start-border-radius
    );
    --ha-button-end-border-radius: var(
      --lower-controls-button-end-border-radius
    );
    --used-button-border-radius: var(--lower-button-border-radius);
  }
  .mpc-button.lower::part(button) {
    --button-padding-left: 8px;
    --button-padding-right: 12px;
    border-radius: var(--button-border-radius);
  }
  .mpc-button.lower:hover {
    --button-border-radius: 40px !important;
  }

  .mpc-button.lower:first-of-type {
    --ha-button-start-border-radius: var(
      --lower-controls-first-button-start-border-radius
    );
    --ha-button-end-border-radius: var(
      --lower-controls-first-button-end-border-radius
    );
    --used-button-border-radius: var(--lower-button-start-border-radius);
  }
  .mpc-button.lower:last-of-type {
    --ha-button-start-border-radius: var(
      --lower-controls-last-button-start-border-radius
    );
    --ha-button-end-border-radius: var(
      --lower-controls-last-button-end-border-radius
    );
    --used-button-border-radius: var(--lower-button-end-border-radius);
  }
  .mpc-button.lower:only-of-type {
    --ha-button-start-border-radius: var(
      --lower-controls-only-button-start-border-radius
    );
    --ha-button-end-border-radius: var(
      --lower-controls-only-button-end-border-radius
    );
    --used-button-border-radius: var(
      --lower-button-only-border-radius
    ) !important;
  }

  .mpc-button.lower.active {
    --button-border-radius: 20px;
  }
  .mpc-button.play-pause {
    width: 30%;
    --button-button-height: max(100%, var(--play-pause-button-height));
  }
  .mpc-button.play-pause::part(button) {
    width: 100%;
    height: var(--play-pause-icon-height);
  }
  .mpc-button.next,
  .mpc-button.previous {
    width: 20%;
  }
  :is(.mpc-button.next, .mpc-button.previous)::part(button) {
    width: 100%;
    height: 100%;
    --button-elevation: var(--md-sys-elevation-level1);
    --button-padding: 0px;
  }

  .mpc-button.skip {
    width: 10%;
  }
  .mpc-button.skip::part(button) {
    --button-background-color: var(--md-sys-color-surface-container);
    width: 100%;
    aspect-ratio: 1;
  }
  .mpc-button.play-pause {
    --button-border-radius: var(--play-pause-border-radius);
    --button-padding: 0px;
    --button-elevation: var(--md-sys-elevation-level2);
  }

  .no-label::part(button) {
    --button-padding-left: 12px;
    --button-padding-right: 12px;
  }
  .player-controls {
    justify-items: center;
  }
  #player-controls-lower {
    place-self: center;
    padding: 6px;
    border-radius: 24px;
    background-color: rgba(
      from var(--ha-card-background) r g b / 0.4
    ) !important;
  }
  #player-controls-upper {
    place-self: center;
    column-gap: 8px;
    display: flex;
    margin-top: unset;
    row-gap: unset;
    width: 100%;
    justify-content: center;
  }
  @container controls (width <= 30em) {
    #player-controls-lower {
      --md-sys-typescale-label-large-size: 10px;
      --icon-height: 16px;
    }
    .mpc-button.lower::part(label) {
      --md-sys-typescale-label-large-size: 10px;
      --icon-height: 16px;
    }
  }
  @container controls (width > 30em) {
    #player-controls-lower {
      --md-sys-typescale-label-large-size: 14px;
      --icon-height: 24px;
    }
    .mpc-button-lower::part(label) {
      --md-sys-typescale-label-large-size: 14px;
      --icon-height: 24px;
    }
  }
`;
