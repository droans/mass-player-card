import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  :host {
    --mdc-icon-size: calc(10em / var(--columns, 2));
    --browser-card-border-radius: 12px;
  }
  :host([direction="vertical"]) #container-outer {
    height: calc(var(--container-height) + 3rem);
    width: 100%;
    aspect-ratio: unset !important;
  }
  :host([direction="vertical"]) #media img {
    width: 100%;
    height: unset;
  }
  button.hidden {
    height: 0px;
    background: unset;
    border: unset;
    padding: unset;
  }
  wa-card {
    --wa-panel-border-width: var(--browser-card-border-width);
    height: fit-content;
    width: 100%;
    transition: transform 120ms ease-out;
  }
  /* immediate touch feedback */
  wa-card:active {
    transform: scale(0.96);
  }
  #media {
    position: relative;
  }
  .busy-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--browser-card-border-radius);
    background: color-mix(
      in srgb,
      var(--md-sys-color-scrim, #000) 45%,
      transparent
    );
  }
  .busy-spinner {
    width: 36%;
    max-width: 48px;
    aspect-ratio: 1;
    border-radius: 50%;
    border: 4px solid
      color-mix(in srgb, var(--md-sys-color-primary, #fff) 30%, transparent);
    border-top-color: var(--md-sys-color-primary, #fff);
    animation: mpc-spin 0.8s linear infinite;
  }
  @keyframes mpc-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    wa-card {
      transition: none;
    }
    .busy-spinner {
      animation-duration: 2.4s;
    }
  }
  wa-skeleton,
  wa-skeleton::part(indicator) {
    border-radius: var(--browser-card-border-radius) !important;
  }
  img {
    height: 100%;
  }

  #container {
    width: 100%;
    border-radius: var(--browser-card-border-radius) !important;
    overflow: visible !important;
    margin: 0px 0px 3px;
    aspect-ratio: 1;
    flex-direction: column;
  }
  #container,
  #container-outer {
    position: relative;
    display: flex;
  }
  #container-outer {
    height: var(--container-height, 10em);
    width: var(--container-width, 10em);
  }
  .enqueue .icon {
    --mdc-icon-size: 24px !important;
  }
  .enqueue {
    border-radius: 10% / 50%;
    --md-sys-shape-corner-medium: 1.5em;
  }
  #media {
    height: var(--image-height, 10em);
    width: var(--image-width, 10em);
    border-radius: var(--browser-card-border-radius) !important;
    overflow: hidden;
  }

  .media-card {
    border-radius: var(--browser-card-border-radius) !important;
    overflow: hidden;
    border-width: 0px;
    box-shadow: unset;
    background-color: var(--md-sys-color-background);
  }
  .media-card::part(body) {
    padding: unset;
    text-align: center;
  }
  #media img {
    border-radius: var(--browser-card-border-radius) !important;
  }
  .thumbnail-section {
    -webkit-user-select: none;
    -moz-user-select: none;
    user-select: none;
  }
  #thumbnail-div {
    background-size: 100%;
    background-repeat: no-repeat;
    background-position: center;
    height: 100%;
    aspect-ratio: 1;
  }
  .thumbnail-section {
    background-repeat: no-repeat;
    background-size: contain;
    width: 100%;
    aspect-ratio: 1;
  }

  #title-div {
    text-transform: capitalize;
    width: 100%;
    line-height: 160%;
    bottom: 0;
    background-color: var(--md-sys-color-background);
    color: var(--md-sys-color-on-background);
    border-radius: 0px 0px var(--browser-card-border-radius)
      var(--browser-card-border-radius);
    overflow: hidden;
    text-wrap: nowrap;
    text-overflow: ellipsis;
    font-size: 0.9rem;
    font-family: var(--expressive-font-family);
    font-stretch: 80%;
    font-weight: 700;
    font-variation-settings: "ROND" 100;
  }
  #subtitle-div {
    font-size: 0.8em;
    line-height: 1em;
    padding-bottom: 0.4em;
    font-weight: 400;
    font-style: italic;
    font-stretch: 60%;
  }
`;
