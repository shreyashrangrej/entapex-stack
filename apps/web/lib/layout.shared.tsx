import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Wordmark } from "@/components/wordmark";
import { githubUrl } from "./shared";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <Wordmark />,
    },
    links: [
      { text: "Docs", url: "/docs", active: "nested-url" },
      { text: "Build your stack", url: "/#builder" },
      { text: "Scorecard", url: "/scorecard" },
    ],
    githubUrl,
  };
}
