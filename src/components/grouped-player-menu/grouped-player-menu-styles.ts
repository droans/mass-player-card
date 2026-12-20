import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  /* Panel: a group header (icon, name, summary, group volume) followed by
     the member speakers, indented under a guide line so they read as part
     of the group. Sliders start at the text column of their row. */
  .group-panel {
    --gpm-avatar: 40px;
    --gpm-gap: 12px;
    --gpm-pad: 16px;
    --gpm-text-start: calc(var(--gpm-avatar) + var(--gpm-gap));
    box-sizing: border-box;
    width: 320px;
    max-width: calc(100vw - 32px);
    padding: 12px var(--gpm-pad) 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    color: var(--md-sys-color-on-surface);
  }
  .avatar {
    flex: 0 0 var(--gpm-avatar);
    width: var(--gpm-avatar);
    height: var(--gpm-avatar);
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
  .group-header,
  .member-head {
    display: flex;
    align-items: center;
    gap: var(--gpm-gap);
    min-height: 48px;
  }
  .group-text {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .group-title,
  .member-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .group-title {
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.5rem;
    color: var(--md-sys-color-on-surface);
  }
  .group-subtitle {
    font-size: 0.8125rem;
    line-height: 1.25rem;
    color: var(--md-sys-color-on-surface-variant);
  }
  .slider-row {
    padding-left: var(--gpm-text-start);
  }
  #grouped-volume,
  .grouped-players-volume-slider::part(slider) {
    width: 100%;
    height: 2.5rem;
  }
  #grouped-volume {
    --control-slider-color: var(--md-sys-color-primary) !important;
    --control-slider-background: var(--md-sys-color-surface-container-highest);
    --control-slider-background-opacity: 1;
  }
  .group-slider-row {
    padding-bottom: 8px;
  }
  .members {
    position: relative;
    display: flex;
    flex-direction: column;
    margin-left: calc(var(--gpm-avatar) / 2);
    padding-left: calc(var(--gpm-avatar) / 2);
    border-left: 2px solid var(--md-sys-color-outline-variant);
    gap: 4px;
  }
  .member + .member {
    border-top: 1px solid var(--md-sys-color-outline-variant);
    padding-top: 4px;
  }
  .member {
    padding-bottom: 8px;
  }
  .member-title {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 0.9375rem;
    font-weight: 500;
    color: var(--md-sys-color-on-surface);
  }
  .grouped-button-unjoin {
    flex: 0 0 40px;
    --button-button-width: 40px;
    --button-button-height: 40px;
    --used-button-height: 40px;
    --used-button-border-radius: 50% !important;
    --button-border-radius: 50%;
    --button-padding: 0px;
    width: 40px;
    height: 40px;
  }
  .grouped-svg-unjoin {
    --mdc-icon-size: 20px;
    width: 20px;
    height: 20px;
    color: var(--expressive-row-button-color-text, currentColor);
  }
  .grouped-svg-unjoin:hover {
    color: var(
      --expressive-row-button-color-text-hover,
      var(--expressive-row-button-color-text, currentColor)
    );
  }
  #grouped-players-menu {
    --control-select-thickness: 2.5em;
    max-width: var(--control-select-menu-height);
  }
  #grouped-players-menu::part(menu-button) {
    --ha-ripple-color: rgba(0, 0, 0, 0);
  }
  .menu-header {
    --menu-button-border-radius: 50%;
  }
  .menu-header::part(menu-select-menu) {
    height: 2.5em;
    width: 2.5em;
    --control-select-menu-padding: 7px;
    --mdc-icon-size: 1.5em;
    --control-select-menu-height: 2.5em;
    background-color: var(--control-select-menu-background-color);
  }
  .menu-header::part(menu-select-menu) {
    --control-select-menu-background-color: var(
      --md-sys-color-secondary-container
    ) !important;
  }
  .menu-header::part(menu-svg) {
    color: var(--md-sys-color-on-secondary-container);
  }
  .member-note {
    display: block;
    font-size: 0.75rem;
    font-weight: 400;
    color: var(--md-sys-color-on-surface-variant);
  }
`;
