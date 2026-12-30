import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  *[selected] {
    color: var(--accent-color);
  }
  *[hide] {
    display: none;
  }
  :host {
    --media-row-normal-border-radius: 8px;
    --media-row-end-border-radius: var(--default-border-radius);
  }
  .player-row:first-of-type {
    --media-row-top-border-radius: var(--media-row-end-border-radius);
  }
  .player-row:last-of-type {
    --media-row-bottom-border-radius: var(--media-row-end-border-radius);
  }
  .player-row {
    --media-row-top-border-radius: var(--media-row-normal-border-radius);
    --media-row-bottom-border-radius: var(--media-row-normal-border-radius);
  }

  #container {
    overflow: hidden;
    width: 100%;
    justify-content: center;
    box-shadow: unset;
    height: 100%;
    border-radius: var(--expressive-border-radius-container);
  }
  .div-players-title {
    display: flex;
    padding-inline: 8px;
    color: var(--md-sys-color-on-background);
  }
  .players-title {
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.5rem;
    text-wrap: nowrap;
    color: var(--md-sys-color-on-surface-variant);
  }
  .list .div-players-title {
    padding: 10px 8px 4px;
  }
  .div-players-title .divider {
    width: 100%;
    background-color: var(--divider-color);
    height: 1px;
    align-self: center;
    margin-left: 8px;
  }

  .list {
    overflow-y: scroll;
    -ms-overflow-style: none;
    scrollbar-width: none;
    padding-left: 4px;
    padding-right: 4px;
    border-radius: var(--players-border-radius-expressive, 28px);
    background-color: var(--md-sys-color-background);
  }
  .list:not(.padded) {
    --queue-height: calc(100% - 3.5em);
    height: var(--queue-height);
  }
  .list.padded {
    --queue-height: 100%;
    height: var(--mass-player-card-height);
  }
`;
