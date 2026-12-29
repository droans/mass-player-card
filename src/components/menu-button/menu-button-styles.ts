import { css } from "lit";
export default css`
  :host {
    --default-border-radius: var(--control-select-menu-border-radius, 6px);
    --used-border-radius: var(
      --menu-button-border-radius,
      var(--default-border-radius)
    );
    --mass-menu-background-color-expressive: var(
      --md-sys-color-surface-container-low
    );
    --mass-menu-text-color-expressive: var(--md-sys-color-on-surface);
    --mass-menu-icon-color-expressive: var(--md-sys-color-on-surface-variant);

    --mass-menu-background-color-expressive-vibrant: var(
      --md-sys-color-tertiary-container
    );
    --mass-menu-text-color-expressive-vibrant: var(
      --md-sys-color-on-tertiary-container
    );
    --mass-menu-icon-color-expressive-vibrant: var(
      --md-sys-color-on-tertiary-container
    );
    --animation-duration: 0.25s;
    --button-border-radius: var(--used-border-radius);
  }
  :host([scheme="filled"]) {
    --menu-button-background-color: var(--md-sys-color-primary);
    --button-icon-color: var(--md-sys-color-on-primary);
  }
  :host([scheme="tonal"]) {
    --menu-button-background-color: var(--md-sys-color-secondary-container);
    --button-icon-color: var(--md-sys-color-on-secondary-container);
  }
  :host([scheme="standard"]) {
    --menu-button-background-color: unset;
    --button-icon-color: var(--md-sys-color-on-surface-variant);
  }
  :host([scheme="plain"]) {
    --menu-button-background-color: none;
    --button-icon-color: var(--md-sys-color-on-surface-variant);
  }
  mpc-button::part(button) {
    --used-button-background-color: var(--menu-button-background-color);
  }
  #menu-button {
    border-radius: var(--used-border-radius);
  }
  #menu-select-menu {
    --menu-background-color: var(--mass-menu-background-color-expressive);
    --mdc-shape-medium: var(--default-border-radius);
    /* No fade-in: on a busy page (long scroll-animated lists) the fade can sit
       half-way for a while and the list shows through the open menu. */
    --show-duration: 1ms;
    --hide-duration: 1ms;
  }
  #menu-select-menu::part(menu) {
    background-color: var(
      --menu-background-color,
      var(--card-background-color, var(--ha-card-background, #1c1b1f))
    );
    border-radius: 24px;
  }
  #menu-select-menu.vibrant {
    --menu-background-color: var(
      --mass-menu-background-color-expressive-vibrant
    );
  }
  #menu-select-menu {
    border-radius: var(--used-border-radius);
  }
  mpc-menu-item {
    height: 100%;
    width: 100%;
    display: block;
    border: none;
  }
  mpc-menu-item:first-of-type {
    margin-top: 4px;
  }
  mpc-menu-item:last-of-type {
    margin-bottom: 4px;
  }
  .svg-menu {
    border-radius: var(--used-border-radius);
    --icon-primary-color: var(--button-icon-color);
    /* the trigger is drawn with the "variant" role (tertiary-container), so its icon
       pairs with on-tertiary-container unless a scheme sets its own icon colour */
    color: var(--button-icon-color, var(--md-sys-color-on-tertiary-container));
  }
`;
