import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  :host {
    --me-font-color: var(--md-sys-color-on-primary-container);
    --me-icon-color: var(--md-sys-color-primary-container);
    --primary-text-color: var(--md-sys-color-on-surface-variant);
    --ha-ripple-hover-color: var(--md-sys-color-on-surface);
    --action-button-width: 42px;
    --action-button-height: 42px;
  }

  .action-button {
    width: var(--media-row-icon-width);
    transform: scale(1);
    align-content: center;
  }

  .action-button {
    --used-button-border-radius: 50% !important;
    aspect-ratio: 1;
    height: 100%;
    --button-button-height: var(--action-button-width);
    --used-button-height: var(--action-button-width);
  }
  .action-button::part(button) {
    width: 100%;
  }
  .button,
  .button::part(base) {
    border-top-left-radius: var(
      --media-row-top-border-radius,
      var(--default-border-radius)
    );
    border-top-right-radius: var(
      --media-row-top-border-radius,
      var(--default-border-radius)
    );
    border-bottom-left-radius: var(
      --media-row-bottom-border-radius,
      var(--default-border-radius)
    );
    border-bottom-right-radius: var(
      --media-row-bottom-border-radius,
      var(--default-border-radius)
    );
  }

  .button-group {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    height: var(--action-button-width);
    right: 8px;
    position: absolute;
  }
  .button {
    margin: 0.15rem;
    height: var(--media-row-height);
    background-color: var(--expressive-row-color) !important;
    --md-list-item-hover-state-layer-color: var(--md-sys-color-on-surface);
    --md-ripple-hover-color: var(--md-sys-color-on-surface);
    --md-ripple-pressed-color: var(--md-sys-color-on-surface);
    --md-list-item-leading-space: 0px;
  }
  .button::part(base) {
    height: var(--media-row-height);
    padding-inline: 6px;
  }

  .button.active {
    margin: 0.15rem;
    border-radius: var(--player-row-border-radius);
    background-color: var(
      --media-row-active-background-color,
      var(--md-sys-color-secondary-container)
    );
    height: var(--media-row-height);
    padding-inline-start: 0px;
    color: var(--accent-color);
  }

  .button > .title {
    color: var(--expressive-row-color-text);
  }
  .button.active {
    --primary-text-color: var(--expressive-row-active-color-text) !important;
    --font-color: var(--expressive-row-active-color-text) !important;
    background-color: var(--expressive-row-active-color) !important;
    border-radius: var(--default-border-radius);
    --md-ripple-hover-color: var(--md-sys-color-on-surface);
    --md-ripple-pressed-color: var(--md-sys-color-on-surface);
  }
  .button.active > .title {
    color: var(--expressive-row-active-color-text);
  }

  .svg-action-button {
    height: var(--row-icon-button-height);
    width: var(--row-icon-button-height);
    color: var(--expressive-row-button-color-text);
  }
  .svg-action-button:hover {
    color: var(--expressive-row-button-color-text-hover);
  }

  .avatar {
    width: 40px;
    height: 40px;
    margin-inline: 4px 8px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    --mdc-icon-size: 22px;
  }
  .avatar-group {
    background-color: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
  }
  .avatar-speaker {
    background-color: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .title {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
    color: var(--expressive-row-color-text, var(--md-sys-color-on-surface));
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.5rem;
  }
  .subtitle {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: var(--md-sys-color-on-surface-variant);
  }
`;
