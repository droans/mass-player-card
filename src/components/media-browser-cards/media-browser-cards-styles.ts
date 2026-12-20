import { css } from "lit";

// Styles belonging to the card
// https://lit.dev/docs/components/styles/
export default css`
  :host {
    width: 100%;
  }
  :host([direction="horizontal"]) #cards {
    overflow-x: scroll;
    scrollbar-width: none;
    row-gap: 8px;
  }
  :host([direction="vertical"]) #cards {
    display: block;
    height: auto;
  }
  :host([direction="vertical"]) #cards-virtualizer {
    width: 100%;
  }
  .cards-row {
    display: grid;
    grid-template-columns: repeat(var(--columns, 2), minmax(0, 1fr));
    column-gap: 8px;
    width: 100%;
    padding-bottom: 8px;
  }
  :host([direction="horizontal"]) mpc-browser-media-card {
    height: 8em;
    width: 8em;
    --container-height: 12em;
    --container-width: 8em;
    --image-height: 8em;
    --image-width: var(--container-width);
  }
  :host([direction="vertical"]) mpc-browser-media-card {
    display: block;
    width: 100%;
    height: auto;
    max-height: none;
    padding-inline: 0;
    --container-width: 100%;
    --container-height: 100%;
    --image-height: 100%;
    --image-width: 100%;
  }
  mpc-browser-media-card {
    max-height: 100%;
    aspect-ratio: 1;
    height: 100%;
    justify-content: center;
    padding-inline: 4px;
  }
  #drill-button {
    margin-top: 2px;
  }
  #cards {
    display: flex;
    column-gap: 8px;
    padding-bottom: 8px;
    height: 10em;
  }
  #title {
    display: flex;
    align-items: center;
    gap: 0.4em;
    min-width: 0;
    font-size: 1.5em;
    font-weight: 600;
    font-variation-settings: "ROND" 100;
    width: 100%;
    line-height: 1.5em;
  }
  .title-icon {
    --mdc-icon-size: 1em;
    flex: none;
    color: var(--md-sys-color-primary);
  }
  .title-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  #title-div {
    display: flex;
    width: 100%;
  }
`;
