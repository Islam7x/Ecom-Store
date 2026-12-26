import baby from "./baby.jsx";
import beauty from "./beauty.jsx";
import electronics from "./electronics.jsx";
import fashion from "./fashion.jsx";
import grocery from "./grocery.jsx";
import homeAppliances from "./home-appliances.jsx";
import sportsOutdoors from "./sports-outdoors.jsx";
import stationaryBooks from "./stationary-books.jsx";
import toys from "./toys.jsx";

export const categoryCarouselConfig = {
  baby: { slides: baby },
  "beauty-fragrance": { slides: beauty },
  electronics: { slides: electronics },
  fashion: { slides: fashion },
  grocery: { slides: grocery },
  "home-appliances": { slides: homeAppliances },
  "sports-outdoors": { slides: sportsOutdoors },
  "stationary-books": { slides: stationaryBooks, centered: true },
  "toys-games": { slides: toys },
};
