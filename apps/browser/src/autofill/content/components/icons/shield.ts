import { css } from "@emotion/css";
import { html } from "lit";

import { IconProps } from "../common-types";
import { buildIconColorRule, ruleNames, themes } from "../constants/styles";

export function Shield({ ariaHidden = true, color, theme }: IconProps) {
  const shapeColor = color || themes[theme].brandLogo;

  return html`
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="7 2 50 60"
      fill="none"
      aria-hidden="${ariaHidden}"
    >
      <path
        class=${css(buildIconColorRule(shapeColor, ruleNames.fill))}
        d="M32 4 55 17.5v29L32 60 9 46.5v-29Z"
      />
      <path fill="#E58A1F" d="M28.1 32.8A7 7 0 1 1 35.9 32.8L37.5 46H26.5Z" />
    </svg>
  `;
}
