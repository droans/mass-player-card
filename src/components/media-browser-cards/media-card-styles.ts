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
  .dropdown-multi {
    display: flex;
    column-gap: 6px;
    position: relative;
    &::before {
      content: " ";
      background-color: var(--md-sys-color-outline-variant);
      display: block;
      position: absolute;
      width: 2px;
      height: 80%;
      left: calc(80% - 3px);
      top: 10%;
    }
  }
  .enqueue {
    --md-sys-shape-corner-medium: 1.5em;
    background-color: var(--md-sys-color-container-low);

    &.option {
      flex: 1 1 80%;
      border-radius: 10% / 50%;
      border-top-right-radius: 8px;
      border-bottom-right-radius: 8px;
    }
    &.shuffle {
      flex: 1 1 20%;
      border-radius: 40% / 50%;
      border-top-left-radius: 8px;
      border-bottom-left-radius: 8px;
    }
    .icon {
      --mdc-icon-size: 24px !important;
    }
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
    touch-action: none;
    pointer-events: none;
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
