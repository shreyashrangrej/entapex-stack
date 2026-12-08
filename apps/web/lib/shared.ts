import { createGetUrl } from "fumadocs-core/source";

export const appName = "EntApex Stack";
/** The public site. Set NEXT_PUBLIC_SITE_URL to override it, for example on preview deploys. */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://stack.entapex.com";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

export const gitConfig = {
  user: "ShreyashRangrej",
  repo: "entapex-stack",
  branch: "main",
  /** Where the docs live inside the repo, used for "edit on GitHub" links. */
  docsDir: "apps/web/content/docs",
};

export const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}`;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.png"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
