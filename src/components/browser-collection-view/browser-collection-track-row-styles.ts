import { css } from "lit";

export default css`
  mpc-menu-button::part(menu-select-menu) {
    --control-select-menu-background-opacity: 0;
    width: 2.5em;
    margin-top: var(--md-list-item-top-space);
    margin-bottom: var(--md-list-item-bottom-space);
  }
  .button {
    border-radius: var(--default-border-radius);
    border-radius: var(--media-row-border-radius);
    margin: 0.15rem;
  }
  .button::part(base) {
    height: var(--media-row-height);
    padding-inline: 6px;
    border-radius: var(--default-border-radius);
  }
  .button {
    transition: background-color 150ms ease-out;
  }
  .button.selected {
    background-color: color-mix(
      in srgb,
      var(--md-sys-color-primary) 16%,
      transparent
    );
    outline: 1px solid
      color-mix(in srgb, var(--md-sys-color-primary) 45%, transparent);
  }
  .thumbnail-wrap {
    position: relative;
    display: inline-flex;
  }
  .busy-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--media-row-thumbnail-border-radius);
    background: rgba(0, 0, 0, 0.5);
  }
  .busy-spinner {
    width: 55%;
    aspect-ratio: 1;
    box-sizing: border-box;
    border-radius: 50%;
    border: 3px solid rgba(255, 255, 255, 0.25);
    border-top-color: var(--md-sys-color-primary, #fff);
    animation: mpc-row-spin 0.8s linear infinite;
  }
  @keyframes mpc-row-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .busy-spinner {
      animation-duration: 2.4s;
    }
  }
  .divider {
    --divider-color: var(--md-sys-color-surface-variant);
  }
  .divider::before {
    content: " ";
    display: block;
    height: 1px;
    background-color: var(--divider-color);
    margin-left: 64px;
    margin-right: 24px;
  }
  .menu-button {
    height: 100%;
    padding-right: 8px;
    position: absolute;
    right: 0;
    place-content: center;
  }
  .thumbnail {
    width: var(--media-row-thumbnail-height);
    height: var(--media-row-thumbnail-height);
    background-size: contain;
    background-repeat: no-repeat;
    background-position: left;
    border-radius: var(--media-row-thumbnail-border-radius);
    -webkit-user-select: none;
    -moz-user-select: none;
    user-select: none;
  }
  .title {
    font-family: var(--expressive-font-family);
    font-variation-settings: "ROND" 100;
    text-transform: uppercase;
  }
  .title.track {
    font-size: 1.3em;
    font-stretch: 25%;
    font-weight: 500;
  }
  .title.artist {
    font-size: 1.2em;
    font-stretch: 30%;
    font-weight: 275;
  }
`;
