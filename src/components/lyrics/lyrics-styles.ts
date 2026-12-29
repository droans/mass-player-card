import { css } from "lit";

export default css`
  :host {
    --transition-duration: 0.5s;
  }
  .container {
    height: 100%;
    overflow-y: scroll;
    overflow-x: hidden;
    scrollbar-width: none;
    background-color: var(--md-sys-color-surface-container);
    margin-inline: 1rem;
    border-radius: 2rem;
    padding-inline: 0.5rem;
    box-shadow: var(--md-sys-elevation-level2);
    justify-self: center;
    width: calc(100% - 3rem);
  }
  .lyrics {
    font-variation-settings: "ROND" 100;
    font-stretch: 85%;
    transition-duration: var(--transition-duration);
    transition-property: font-size, font-weight, color, line-height;

    &.active {
      font-size: 2rem;
      font-weight: 800;
      color: var(--md-sys-color-on-surface);
      line-height: 3rem;
      min-height: 3rem;
    }
    &.before,
    &.after {
      font-size: 1.6rem;
      font-weight: 500;
      color: var(--md-sys-color-on-surface-variant);
      line-height: 2.2rem;
      padding-block: 0.2rem;
      min-height: 2.2rem;
    }
    &.before {
    }
    &.after {
    }
  }
`;
