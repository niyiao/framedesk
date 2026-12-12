import { createCn } from "cn/config";

// teach the merge engine the design system's custom --text-* scale; without this
// it treats e.g. text-label-sm as a text-color class and strips it on merge
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-lg",
            "display-lg-mobile",
            "headline-lg",
            "headline-md",
            "title-md",
            "body-md",
            "body-sm",
            "label-lg",
            "label-sm",
            "mono-sm",
          ],
        },
      ],
    },
  },
});
