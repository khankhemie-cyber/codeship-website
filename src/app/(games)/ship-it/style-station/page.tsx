import { StyleStation } from "@/components/games/style-station";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Style Station: Learn CSS and Lists, Free Coding Game",
  description: "A free coding game for kids in Grades 2–3: tap real CSS to style a launch-day poster and build HTML lists. No typing needed.",
  path: "/ship-it/style-station/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <StyleStation />
    </div>
  );
}
