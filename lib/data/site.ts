import { siteContent } from "@/lib/mock/site";
import type { SiteContent } from "./types";

// Single entry point for landing content. Later this can read from a database
// without any page changing.
export async function getSiteContent(): Promise<SiteContent> {
  return siteContent;
}
