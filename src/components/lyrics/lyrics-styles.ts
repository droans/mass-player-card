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
    justify-self: center;
    width: calc(100% - 3rem);
    mask: linear-gradient(transparent, black 4%, black 96%, transparent);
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
      line-height: 2rem;
      min-height: 2rem;
      padding-block: 1.25rem;
    }
    &.before,
    &.after {
      font-size: 1.6rem;
      font-weight: 500;
      color: var(--md-sys-color-on-surface-variant);
      line-height: 1.6rem;
      padding-block: 0.75rem;
      min-height: 1.6rem;
      opacity: 0.75;
    }
    &.before {
    }
    &.after {
    }
  }
`;
