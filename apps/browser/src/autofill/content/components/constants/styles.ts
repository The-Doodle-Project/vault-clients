import { Theme } from "@bitwarden/common/platform/enums";

import { IconProps } from "../common-types";

const lightTheme = {
  transparent: {
    hover: `rgb(0 0 0 / 0.02)`,
  },
  shadow: `rgba(178, 189, 190)`,
  primary: {
    100: `rgba(222, 242, 243)`,
    300: `rgba(142, 211, 212)`,
    600: `rgba(15, 61, 62)`,
    700: `rgba(12, 49, 50)`,
  },
  secondary: {
    100: `rgba(233, 236, 236)`,
    300: `rgba(178, 189, 190)`,
    500: `rgba(90, 96, 112)`,
    600: `rgba(99, 115, 115)`,
    700: `rgba(75, 87, 87)`,
  },
  success: {
    100: `rgba(222, 242, 243)`,
    600: `rgba(142, 211, 212)`,
    700: `rgba(12, 49, 50)`,
  },
  danger: {
    100: `rgba(255, 236, 239)`,
    600: `rgba(203, 38, 58)`,
    700: `rgba(149, 27, 42)`,
  },
  warning: {
    100: `rgba(255, 248, 228)`,
    600: `rgba(255, 191, 0)`,
    700: `rgba(172, 88, 0)`,
  },
  info: {
    100: `rgba(222, 242, 243)`,
    600: `rgba(142, 211, 212)`,
    700: `rgba(12, 49, 50)`,
  },
  art: {
    primary: `rgba(8, 36, 37)`,
    accent: `rgba(79, 186, 188)`,
  },
  text: {
    main: `rgba(32, 36, 36)`,
    muted: `rgba(90, 96, 112)`,
    contrast: `rgba(255, 255, 255)`,
    alt2: `rgba(255, 255, 255)`,
    code: `rgba(192, 17, 118)`,
  },
  background: {
    DEFAULT: `rgba(255, 255, 255)`,
    alt: `rgba(245, 247, 247)`,
    alt2: `rgba(15, 61, 62)`,
    alt3: `rgba(12, 49, 50)`,
    alt4: `rgba(8, 36, 37)`,
  },
  brandLogo: `rgba(15, 61, 62)`,
  passwordSpecial: `rgba(184, 0, 23)`,
  passwordNumber: `rgba(47, 111, 111)`,
};

const darkTheme = {
  transparent: {
    hover: `rgb(255 255 255 / 0.02)`,
  },
  shadow: `rgba(0, 0, 0)`,
  primary: {
    100: `rgba(32, 71, 72)`,
    300: `rgba(29, 85, 86)`,
    600: `rgba(111, 183, 174)`,
    700: `rgba(150, 208, 200)`,
  },
  secondary: {
    100: `rgba(55, 63, 63)`,
    300: `rgba(90, 98, 98)`,
    500: `rgba(121, 128, 142)`,
    600: `rgba(143, 152, 166)`,
    700: `rgba(165, 173, 174)`,
  },
  success: {
    100: `rgba(11, 111, 21)`,
    600: `rgba(107, 241, 120)`,
    700: `rgba(191, 236, 195)`,
  },
  danger: {
    100: `rgba(149, 27, 42)`,
    600: `rgba(255, 78, 99)`,
    700: `rgba(255, 236, 239)`,
  },
  warning: {
    100: `rgba(172, 88, 0)`,
    600: `rgba(255, 191, 0)`,
    700: `rgba(255, 248, 228)`,
  },
  info: {
    100: `rgba(29, 85, 86)`,
    600: `rgba(142, 211, 212)`,
    700: `rgba(222, 242, 243)`,
  },
  art: {
    primary: `rgba(245, 247, 247)`,
    accent: `rgba(86, 189, 191)`,
  },
  text: {
    main: `rgba(245, 247, 247)`,
    muted: `rgba(151, 166, 166)`,
    contrast: `rgba(21, 36, 36)`,
    alt2: `rgba(255, 255, 255)`,
    code: `rgba(255, 143, 208)`,
  },
  background: {
    DEFAULT: `rgba(38, 45, 45)`,
    alt: `rgba(21, 36, 36)`,
    alt2: `rgba(52, 56, 56)`,
    alt3: `rgba(55, 63, 63)`,
    alt4: `rgba(21, 36, 36)`,
  },
  brandLogo: `rgba(255, 255, 255)`,
  passwordSpecial: `rgba(255, 141, 133)`,
  passwordNumber: `rgba(111, 183, 174)`,
};

export const themes = {
  light: lightTheme,
  dark: darkTheme,

  // For compatibility
  system: lightTheme,
};

export const spacing = {
  4: `16px`,
  3: `12px`,
  2: `8px`,
  "1.5": `6px`,
  1: `4px`,
};

export const border = {
  radius: {
    large: `8px`,
    full: `9999px`,
  },
};

export const typography = {
  body1: `
    line-height: 24px;
    font-family: Inter, sans-serif;
    font-size: 16px;
  `,
  body2: `
    line-height: 20px;
    font-family: Inter, sans-serif;
    font-size: 14px;
  `,
  helperMedium: `
    line-height: 16px;
    font-family: Inter, sans-serif;
    font-size: 12px;
  `,
};

export const ruleNames = {
  fill: "fill",
  stroke: "stroke",
} as const;

type RuleName = (typeof ruleNames)[keyof typeof ruleNames];

/*
 * `color` is an intentionally generic name here, since either fill or stroke may apply, due to
 * inconsistent SVG construction. This consequently precludes dynamic multi-colored icons here.
 */
export const buildIconColorRule = (color: string, rule: RuleName = ruleNames.fill) => `
  ${rule}: ${color};
`;

export const resolveIconColor = ({ color, disabled, theme }: IconProps) =>
  disabled ? themes[theme].secondary["300"] : color || themes[theme].text.main;

export const animations = {
  spin: `
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(359deg);
    }
  `,
};

export function scrollbarStyles(theme: Theme, color?: { thumb?: string; track?: string }) {
  const thumbColor = color?.thumb || themes[theme].secondary["500"];
  const trackColor = color?.track || themes[theme].background.alt;

  return {
    /* FireFox & Chrome support */
    default: `
      scrollbar-color: ${thumbColor} ${trackColor};
    `,
    /* Safari Support */
    safari: `
      ::-webkit-scrollbar {
        overflow: auto;
      }
      ::-webkit-scrollbar-thumb {
        border-width: 4px;
        border-style: solid;
        border-radius: 0.5rem;
        border-color: transparent;
        background-clip: content-box;
        background-color: ${thumbColor};
      }
      ::-webkit-scrollbar-track {
        ${trackColor};
      }
      ::-webkit-scrollbar-thumb:hover {
        ${themes[theme].secondary["600"]};
      }
    `,
  };
}
