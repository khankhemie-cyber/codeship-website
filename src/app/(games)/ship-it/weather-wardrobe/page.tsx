import { WeatherWardrobe } from "@/components/games/weather-wardrobe";
import { pageMetadata } from "@/lib/pageMetadata";

export const metadata = pageMetadata({
  title: "Weather Wardrobe: Learn If-Then Rules, Free Coding Game",
  description: "A free coding game for kids in Grades 2–3: tap to write if-then rules so every kind of weather gets the right advice. No typing needed.",
  path: "/ship-it/weather-wardrobe/",
});

export default function Page() {
  return (
    <div className="arcade-light">
      <WeatherWardrobe />
    </div>
  );
}
