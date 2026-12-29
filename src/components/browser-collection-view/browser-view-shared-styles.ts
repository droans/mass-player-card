import { css } from "lit";

export default css`
  :host {
    --view-header-height: 12em;
    --view-header-min-height: 8em;
    --view-header-wrapper-border-div-height: 1em;
    --view-header-wrapper-height: calc(
      var(--view-header-height) + var(--view-header-wrapper-border-div-height)
    );
    --view-header-wrapper-min-height: calc(
      var(--view-header-min-height) +
        var(--view-header-wrapper-border-div-height)
    );
    --header-expanded-menu-icon-size: 5em;
    --header-expanded-menu-control-size: 5em;
    --header-collapsed-menu-icon-size: 3em;
    --header-collapsed-menu-control-size: 3em;
  }
  :host {
    display: block;
  }
  button.hidden {
    height: 0px;
    background: unset;
    border: unset;
    padding: unset;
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
  mpc-collection-track-row {
    width: 100%;
    padding-left: 4px;
    padding-right: 4px;
  }
  #browser-view {
    background-color: var(--md-sys-color-background);
    border-radius: var(--default-border-radius);
    height: 100%;
    scrollbar-width: none;
  }
  #collection-image {
    display: flex;
    height: 10em;
    aspect-ratio: 1;
    --collection-image-div-collapsed-height: 6em;
    margin-left: 1em;
    margin-top: 1em;
  }
  #collection-info {
    text-align: end;
  }
  #container {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  #enqueue {
    display: flex;
    align-self: end;
    position: relative;
    right: 37.5%;
    bottom: -12.5%;
    z-index: 1;
  }
  #header {
    display: flex;
    width: 100%;
    z-index: 1;
    height: var(--view-header-height);
    border-top-left-radius: var(--default-border-radius);
    border-top-right-radius: var(--default-border-radius);
    z-index: 2;
    padding-bottom: 1.5rem;
  }
  #img-header {
    display: flex;
    border-radius: 15%;
    height: 100%;
    width: 100%;
    will-change: transform;
    place-self: center;
  }
  .loading-indicator {
    background-color: var(--md-sys-color-primary);
    justify-self: center;
    top: 2em;
  }
  .no-tracks.div {
    display: flex;
    flex-direction: column;
    padding-top: 6rem;
    opacity: 75%;
  }
  .no-tracks.icon {
    align-self: center;
  }
  .no-tracks.svg {
    --mdc-icon-size: 10rem;
    fill: var(--md-sys-color-on-background);
  }
  .no-tracks.text {
    font-size: 2rem;
    font-stretch: 60%;
    font-weight: 200;
    font-variation-settings: "ROND" 100;
    text-align: center;
  }

  #overview {
    display: block;
    width: 0%;
    justify-items: end;
    line-height: normal;
    margin-right: 1em;
    height: 100%;
    flex: 1 1 100%;
    padding-top: 1em;
  }
  .svg-menu {
    border-radius: var(--used-border-radius);
    --icon-primary-color: var(--button-icon-color);
    color: var(--md-sys-color-on-secondary-container);
    --mdc-icon-size: 5rem;
  }
  .enqueue-trigger::part(button) {
    --used-button-background-color: var(
      --browser-button-enqueue-menu-icon-secondary-color
    );
    --button-icon-color: var(--browser-button-enqueue-menu-icon-primary-color);
  }
  #title {
    display: block;
    text-wrap: nowrap;
    width: 100%;
    font-size: 3em;
    font-style: italic;
    will-change: font-size;
    transition: font-size;
    font-variation-settings:
      "slnt" 0,
      "GRAD" 0,
      "ROND" 100;
    font-weight: 900;
    font-stretch: 25%;
    text-align: end;
  }
  #title,
  #tracks-length {
    font-family: var(--expressive-font-family);
  }
  #title-text {
    padding-right: 4px;
  }
  #tracks {
    scrollbar-width: none;
    height: 98%;
  }
  #tracks:not(.no-scroll) #virtualizer {
    overflow: scroll;
  }
  #tracks-container {
    overflow: hidden;
    height: 100%;
  }
  #tracks-length {
    margin-right: 0.5em;
    will-change: font-size;
  }
  #tracks-padding {
    height: 0em;
  }
  #virtualizer {
    background-color: var(
      --md-sys-color-background,
      var(--card-background-color)
    );
    border-radius: var(--default-border-radius);
    scrollbar-width: none;
    height: 100%;
  }
  @keyframes scroll-image {
    to {
      transform: scale(0.5);
    }
  }
`;
