import { FactOrFakeFeed } from "@/components/games/fact-or-fake-feed";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Fact or Fake Feed: Arrays, Loops and Media Literacy Game",
  description: "A free coding game for kids in Grades 4–5: loop over a feed of posts in JavaScript to flag warning signs, then decide which posts to trust.",
  path: "/ship-it/fact-or-fake-feed/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <FactOrFakeFeed />
    </div>
  );
}
