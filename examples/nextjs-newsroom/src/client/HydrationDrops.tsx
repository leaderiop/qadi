"use client";
/**
 * What hydration refused to seed on this render, said on the page.
 *
 * The host's own demo and not the dock's: the dock reports the counts it samples, and this line names the
 * reasons the `/edge` routes exist to provoke. Read from the provider above, so it is this render's drops
 * and never another request's.
 */
import { useDrops } from "./Providers.tsx";

export const HydrationDrops = () => {
  const drops = useDrops();

  return drops.length > 0
    ? (
      <p data-testid="hydration-drops" style={{ fontFamily: "monospace", fontSize: 12 }}>
        hydration dropped:{" "}
        {drops.map((drop) => `${drop.reason}×${drop.count}`).join(", ")}
      </p>
    )
    : null;
};
