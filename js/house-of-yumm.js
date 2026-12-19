// ─────────────────────────────────────────────────────────────
//  HOUSE OF YUMM — popular recipes
//  https://houseofyumm.com/
//
//  The recipes House of Yumm features on its homepage: its "Popular
//  Recipes" picks plus its taco, holiday pie, holiday side, soup and chili,
//  appetizer and sweet-treat collections (34 recipes; ones already in
//  js/mexican-christmas.js are not repeated). Each keeps its own source
//  link. Ingredients come from each recipe card; the method is written in
//  our own words.
//
//  Kept as written, so no 'fodmap' tag — they show under the 🍽️ Family
//  filter. Each fodmapNote names what makes the recipe high-FODMAP and how
//  to adapt it. Tagged 'house of yumm' and 'popular'.
// ─────────────────────────────────────────────────────────────

const HOUSE_OF_YUMM_RECIPES = [
  {
    "id": "fam-hoy-turkey-gravy-without-drippings",
    "name": "Turkey Gravy Without Drippings",
    "emoji": "🦃",
    "category": "sides",
    "time": "25 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/turkey-gravy-without-drippings/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1/4 cup",
        "item": "unsalted butter"
      },
      {
        "qty": "1",
        "item": "shallot, finely diced"
      },
      {
        "qty": "2 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1/4 cup",
        "item": "all-purpose flour"
      },
      {
        "qty": "2–3 cups",
        "item": "turkey broth (or chicken broth)"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "pepper"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground sage"
      },
      {
        "qty": "1 tbsp",
        "item": "fresh herbs (thyme, rosemary, parsley), chopped"
      },
      {
        "qty": "1/8 tsp",
        "item": "poultry seasoning"
      }
    ],
    "steps": [
      "Melt the butter in a large saucepan over medium heat.",
      "Cook the shallot 2–3 minutes until soft, then add the garlic for about 30 seconds.",
      "Stir in the flour to make a smooth paste and keep stirring 5–8 minutes until it turns golden — that's where the flavor comes from.",
      "Whisk in 2 cups of the broth and keep stirring as it thickens. Add more broth if it gets too thick.",
      "Season with the herbs, sage, poultry seasoning, salt and pepper. Taste and adjust."
    ],
    "fodmapNote": "High-FODMAP as written: shallot and garlic, wheat flour, and most store broth contains onion and garlic. Butter, herbs and spices are fine. For low-FODMAP: skip the shallot and garlic and melt 1 tbsp garlic-infused oil with the butter, thicken with a gluten-free flour blend (or cornstarch slurry), and use an onion- and garlic-free broth. Check that your poultry seasoning is just herbs."
  },
  {
    "id": "fam-hoy-thick-chocolate-chip-cookies",
    "name": "Thick Chocolate Chip Cookies (Texas Size)",
    "emoji": "🍪",
    "category": "desserts",
    "time": "56 min",
    "serves": 12,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/thick-chocolate-chip-cookies/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1/2 cup",
        "item": "salted butter, room temperature"
      },
      {
        "qty": "3/4 cup",
        "item": "light brown sugar"
      },
      {
        "qty": "1/4 cup",
        "item": "white sugar"
      },
      {
        "qty": "2 large",
        "item": "eggs"
      },
      {
        "qty": "1 tbsp",
        "item": "vanilla extract"
      },
      {
        "qty": "2 1/4 cups",
        "item": "all-purpose flour"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1 tsp",
        "item": "baking soda"
      },
      {
        "qty": "1/2 tsp",
        "item": "baking powder"
      },
      {
        "qty": "2 cups",
        "item": "semisweet chocolate chips"
      }
    ],
    "steps": [
      "Line a large baking sheet with a silicone mat.",
      "Cream the butter and both sugars until fluffy, then beat in the eggs and vanilla.",
      "Add the flour, baking soda, baking powder and salt and mix just until the dough comes together — it may still look crumbly. Gently stir in the chips.",
      "Divide into 12 portions (about 2.9 oz each) or 6 giant ones (about 5.7 oz each). Roll into tall, rounded balls.",
      "Set them on the sheet and chill 30 minutes. Heat the oven to 375°F.",
      "Bake about 10 minutes for 12 cookies or 15 minutes for 6, until the centers reach 160°F.",
      "Cool on the pan at least 10 minutes; the centers finish setting as they cool."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour (fructans). Butter, eggs, sugar and semisweet chocolate are fine in one normal cookie. For low-FODMAP: use a gluten-free flour blend with xanthan gum, and stick to one cookie — these are big."
  },
  {
    "id": "fam-hoy-autumn-apple-salad-with-a-maple-vinaigrette",
    "name": "Autumn Apple Salad with Maple Vinaigrette",
    "emoji": "🍎",
    "category": "sides",
    "time": "10 min",
    "serves": 2,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/autumn-apple-salad-with-a-maple-vinaigrette/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 cups",
        "item": "baby spinach"
      },
      {
        "qty": "1/4 cup",
        "item": "dried cranberries"
      },
      {
        "qty": "1/4 cup",
        "item": "pecan halves"
      },
      {
        "qty": "2 tbsp",
        "item": "feta cheese"
      },
      {
        "qty": "1/2",
        "item": "Granny Smith apple, sliced"
      },
      {
        "qty": "1/2",
        "item": "Fuji apple, sliced"
      },
      {
        "qty": "2 slices",
        "item": "bacon, cooked and chopped"
      },
      {
        "qty": "2 tbsp",
        "item": "extra virgin olive oil (dressing)"
      },
      {
        "qty": "1 tbsp",
        "item": "apple cider vinegar (dressing)"
      },
      {
        "qty": "1 tbsp",
        "item": "maple syrup (dressing)"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "Dijon mustard (dressing)"
      },
      {
        "qty": "",
        "item": "salt and pepper, to taste"
      }
    ],
    "steps": [
      "Shake the olive oil, vinegar, maple syrup, Dijon, salt and pepper together in a small jar.",
      "Put the spinach in a bowl or on plates.",
      "Top with the cranberries, pecans, feta, apple slices and bacon.",
      "Drizzle with the dressing, toss and serve."
    ],
    "fodmapNote": "High-FODMAP as written: apples are high in fructose and sorbitol, and dried cranberries add up in a 1/4-cup amount. Spinach, pecans, feta, bacon, olive oil, maple syrup, cider vinegar and Dijon are fine. For low-FODMAP: swap the apples for orange segments, grapes or strawberries, and use just a sprinkle of dried cranberries. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-homemade-peppermint-patties",
    "name": "Homemade Peppermint Patties",
    "emoji": "🍬",
    "category": "desserts",
    "time": "1 hr 20 min",
    "serves": 50,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/homemade-peppermint-patties/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1/2 cup",
        "item": "sweetened condensed milk"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "peppermint extract"
      },
      {
        "qty": "3 cups",
        "item": "powdered sugar, plus more for rolling"
      },
      {
        "qty": "8 oz",
        "item": "dark chocolate, chopped"
      },
      {
        "qty": "2 tsp",
        "item": "oil"
      }
    ],
    "steps": [
      "Mix the condensed milk, peppermint extract and powdered sugar into a thick dough.",
      "Dust the counter with powdered sugar and roll the dough out 1/4 inch thick.",
      "Cut 1-inch circles (a medicine cup works well) and set them on a wax-paper-lined baking sheet. Chill 30 minutes.",
      "Microwave the chocolate with the oil in 15-second bursts, stirring, until smooth.",
      "Dip each patty with a fork, let the extra drip off, and return it to the wax paper.",
      "Chill another 30 minutes until set. Keep in the fridge. Makes about 50."
    ],
    "fodmapNote": "Mostly fine as written: dark chocolate, powdered sugar and peppermint are low-FODMAP, and the sweetened condensed milk (lactose) is spread over about 50 small patties. If you're sensitive to lactose, use a lactose-free sweetened condensed milk. I cannot confirm how many patties make a low-FODMAP serving. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-mexican-shredded-beef-tacos",
    "name": "Mexican Shredded Beef Tacos",
    "emoji": "🌮",
    "category": "dinner",
    "time": "8 hr 30 min",
    "serves": 10,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/mexican-shredded-beef-tacos/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "chuck roast"
      },
      {
        "qty": "1 tbsp",
        "item": "cooking oil"
      },
      {
        "qty": "3 tsp",
        "item": "salt"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tsp",
        "item": "ground coriander"
      },
      {
        "qty": "2 tsp",
        "item": "smoked paprika"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground cayenne"
      },
      {
        "qty": "1 tsp",
        "item": "dried Mexican oregano"
      },
      {
        "qty": "1/2",
        "item": "white onion, quartered"
      },
      {
        "qty": "4 cloves",
        "item": "garlic, smashed"
      },
      {
        "qty": "2–3 cups",
        "item": "unsalted beef broth"
      },
      {
        "qty": "2",
        "item": "bay leaves"
      }
    ],
    "steps": [
      "Cut the roast into chunks about 3 inches wide and trim off any hard fat.",
      "Brown the beef on all sides in the oil in a large skillet over medium-high, in batches, moving each batch to the slow cooker.",
      "Pour a little broth into the hot skillet, scrape up the browned bits, and add it to the slow cooker.",
      "Sprinkle the beef with the salt, pepper, cumin, coriander, paprika, cayenne and oregano. Add the onion and garlic.",
      "Pour in broth just to cover the meat and tuck in the bay leaves.",
      "Cook on LOW 7–8 hours until tender.",
      "Remove the onion, garlic and bay leaves. Shred the beef, return it to the juices for 30 more minutes on LOW, and adjust the seasoning.",
      "Serve on corn tortillas with your favorite toppings, or in burritos, gorditas or tostadas."
    ],
    "fodmapNote": "High-FODMAP as written: onion and garlic cook in the juices for 8 hours, and most beef broth contains onion and garlic. Beef and all the ground spices are fine. For low-FODMAP: leave out the onion and garlic, use an onion- and garlic-free broth, and stir 1–2 tbsp garlic-infused oil into the shredded beef. Serve on corn tortillas."
  },
  {
    "id": "fam-hoy-chicken-tacos",
    "name": "30-Minute Chicken Tacos",
    "emoji": "🌮",
    "category": "dinner",
    "time": "30 min",
    "serves": 8,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/chicken-tacos/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 tsp",
        "item": "chili powder (seasoning)"
      },
      {
        "qty": "1/2 tsp",
        "item": "paprika (seasoning)"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "salt (seasoning)"
      },
      {
        "qty": "1 tsp",
        "item": "garlic powder (seasoning)"
      },
      {
        "qty": "1 tsp",
        "item": "onion powder (seasoning)"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground cumin (seasoning)"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground black pepper (seasoning)"
      },
      {
        "qty": "1/2 tsp",
        "item": "dried oregano (seasoning)"
      },
      {
        "qty": "1 tbsp",
        "item": "extra virgin olive oil"
      },
      {
        "qty": "2 lb",
        "item": "boneless skinless chicken breasts or thighs"
      },
      {
        "qty": "1 cup",
        "item": "low- or no-sodium chicken broth"
      },
      {
        "qty": "",
        "item": "tortillas"
      },
      {
        "qty": "",
        "item": "shredded cheese"
      },
      {
        "qty": "",
        "item": "diced tomato"
      },
      {
        "qty": "",
        "item": "guacamole"
      },
      {
        "qty": "",
        "item": "sour cream"
      },
      {
        "qty": "",
        "item": "cilantro, chopped"
      }
    ],
    "steps": [
      "Stir all the seasoning ingredients together to make the taco seasoning.",
      "Rub it over both sides of the chicken.",
      "Heat the oil in a large skillet over medium and brown the chicken 2–3 minutes per side.",
      "Pour in the broth, cover and cook 15–20 minutes, until the chicken reaches 165°F.",
      "Shred the chicken with forks and return it to the skillet. Stir it through the pan juices and keep warm on low 3–5 minutes.",
      "Serve in warm tortillas with your toppings."
    ],
    "fodmapNote": "High-FODMAP as written: garlic powder and onion powder in the seasoning, chili powder blends often contain garlic, most broth has onion and garlic, and guacamole and sour cream add more. Chicken and the other spices are fine. For low-FODMAP: leave out the garlic and onion powders, use pure ground chile instead of chili powder, cook the chicken in garlic-infused oil with onion- and garlic-free broth, and use corn tortillas, a hard cheese, lactose-free sour cream and only a little avocado."
  },
  {
    "id": "fam-hoy-salmon-tacos",
    "name": "Simple Salmon Tacos",
    "emoji": "🐟",
    "category": "dinner",
    "time": "30 min",
    "serves": 4,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/salmon-tacos/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "salmon fillet"
      },
      {
        "qty": "1 tbsp",
        "item": "avocado oil"
      },
      {
        "qty": "1/4 tsp",
        "item": "chipotle chili powder"
      },
      {
        "qty": "1 tsp",
        "item": "chili powder"
      },
      {
        "qty": "3/4 tsp",
        "item": "kosher salt"
      },
      {
        "qty": "1/2 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1/2 tsp",
        "item": "onion powder"
      },
      {
        "qty": "",
        "item": "corn tortillas"
      },
      {
        "qty": "",
        "item": "cabbage, shredded"
      },
      {
        "qty": "",
        "item": "avocado, sliced"
      },
      {
        "qty": "",
        "item": "cilantro, chopped"
      },
      {
        "qty": "",
        "item": "queso fresco, crumbled"
      },
      {
        "qty": "",
        "item": "crema"
      }
    ],
    "steps": [
      "Heat the oven to 350°F and oil a baking sheet. Lay the salmon on it skin side down.",
      "Mix the chipotle powder, chili powder, salt, garlic powder and onion powder.",
      "Spread the oil over the top of the salmon and press the seasoning on in an even layer.",
      "Bake about 14 minutes, until it's opaque and flakes easily.",
      "Flake the salmon into chunks, leaving the skin behind.",
      "Warm the tortillas in a skillet or over a gas flame so they don't crack (char the edges if you like).",
      "Fill with cabbage, salmon, avocado, cilantro and queso fresco, drizzle with crema and serve right away."
    ],
    "fodmapNote": "High-FODMAP as written: garlic and onion powder in the rub, and chili powder blends often contain garlic. Avocado is high in sorbitol in larger amounts, and queso fresco and crema add lactose. Salmon, chipotle powder, corn tortillas, green cabbage and cilantro are fine. For low-FODMAP: drop the garlic and onion powders and brush the salmon with garlic-infused oil, use pure ground chile, keep the avocado to a slice or two, and use lactose-free sour cream thinned with lime instead of crema."
  },
  {
    "id": "fam-hoy-slow-cooker-carnitas",
    "name": "Slow Cooker Pork Carnitas Tacos",
    "emoji": "🌮",
    "category": "dinner",
    "time": "6 hr 5 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/slow-cooker-carnitas/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "pork shoulder roast"
      },
      {
        "qty": "2 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tbsp",
        "item": "chipotle powder"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "2 tsp",
        "item": "dried oregano"
      },
      {
        "qty": "1 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1",
        "item": "white onion, quartered"
      },
      {
        "qty": "2 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "2",
        "item": "oranges, juiced"
      },
      {
        "qty": "1",
        "item": "jalapeño, seeds and membranes removed, sliced"
      }
    ],
    "steps": [
      "Mix the cumin, chipotle powder, salt, oregano and pepper into a dry rub.",
      "Cut the pork into 2–3 inch chunks, rub them all over with the spices, and put them in the slow cooker.",
      "Add the onion, garlic, jalapeño and orange juice.",
      "Cook on LOW 6–8 hours.",
      "Shred the pork and save the cooking juices — they're for crisping now and reheating leftovers later.",
      "Heat the broiler for 5 minutes. Spread the pork on a large baking sheet and drizzle with some of the juices.",
      "Broil 2–3 minutes, until the edges crisp and caramelize."
    ],
    "fodmapNote": "High-FODMAP as written: a whole onion and garlic cook into the juices, which are poured back over the meat. Pork, the spices, jalapeño and the juice of 2 oranges spread over 6 servings are fine. For low-FODMAP: leave out the onion and garlic, and drizzle the pork with 1–2 tbsp garlic-infused oil before broiling. Serve on corn tortillas."
  },
  {
    "id": "fam-hoy-butternut-squash-pie",
    "name": "Butternut Squash Pie",
    "emoji": "🥧",
    "category": "desserts",
    "time": "1 hr 35 min",
    "serves": 12,
    "difficulty": "medium",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/butternut-squash-pie/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1",
        "item": "butternut squash (about 3 lb), or 2 lb diced squash, or 2 cups canned squash purée"
      },
      {
        "qty": "1 tbsp",
        "item": "unsalted butter (skip if using canned purée)"
      },
      {
        "qty": "2 cups",
        "item": "butternut squash purée"
      },
      {
        "qty": "1 1/2 cups",
        "item": "whole milk (use less with canned purée)"
      },
      {
        "qty": "2 large",
        "item": "eggs"
      },
      {
        "qty": "3/4 cup",
        "item": "light brown sugar"
      },
      {
        "qty": "1 tbsp",
        "item": "cornstarch"
      },
      {
        "qty": "1 1/4 tsp",
        "item": "ground cinnamon"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground nutmeg"
      },
      {
        "qty": "3/4 tsp",
        "item": "ground ginger"
      },
      {
        "qty": "1/2 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt (filling)"
      },
      {
        "qty": "1 1/4 cups",
        "item": "all-purpose flour (crust)"
      },
      {
        "qty": "1/4 tsp",
        "item": "salt (crust)"
      },
      {
        "qty": "1/8 tsp",
        "item": "baking powder (crust)"
      },
      {
        "qty": "1 tbsp",
        "item": "sugar (crust)"
      },
      {
        "qty": "8 tbsp",
        "item": "cold unsalted butter (crust)"
      },
      {
        "qty": "4–5 tbsp",
        "item": "ice water (crust)"
      }
    ],
    "steps": [
      "Purée: peel, halve and seed a whole squash and bake at 350°F for 30–40 minutes until soft (or heat a bag of prepared squash as directed). Blend with the butter until silky.",
      "Filling: put 2 cups of the purée in a large bowl. In another bowl, mix the brown sugar, cornstarch, cinnamon, ginger, nutmeg and salt.",
      "Stir the eggs and vanilla into the squash, then the sugar mixture, then slowly stir in the milk. Set aside.",
      "Crust: heat the oven to 350°F. Pulse the flour, salt, baking powder and sugar in a food processor.",
      "Add the cold butter in tablespoon pieces and pulse to a coarse meal. Pulse in ice water a tablespoon at a time just until the dough clumps into a ball.",
      "On a floured counter, smooth the dough into a disc, roll it into a circle, and drape it into the pie dish over the rolling pin. Flute the edge and trim the excess.",
      "Pour in the filling and bake about 1 hour 15–20 minutes, until the center no longer wobbles and a knife comes out clean.",
      "Serve with whipped cream."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour in the crust, whole milk (lactose) in the filling, and butternut squash is high in larger servings (it contains GOS and mannitol). Eggs, brown sugar, cornstarch, spices and butter are fine. For low-FODMAP: use a gluten-free flour blend for the crust and lactose-free milk in the filling, and keep to a thin slice. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-easy-butter-pie-crust",
    "name": "Easy Butter Pie Crust",
    "emoji": "🥧",
    "category": "desserts",
    "time": "40 min",
    "serves": 8,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/easy-butter-pie-crust/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 1/4 cups",
        "item": "all-purpose flour"
      },
      {
        "qty": "1/4 tsp",
        "item": "salt"
      },
      {
        "qty": "1/8 tsp",
        "item": "baking powder"
      },
      {
        "qty": "8 tbsp",
        "item": "cold unsalted butter"
      },
      {
        "qty": "2–4 tbsp",
        "item": "ice water"
      }
    ],
    "steps": [
      "Pulse the flour, salt and baking powder in a food processor.",
      "Add the cold butter in tablespoon slices and pulse until combined.",
      "Pulse in 2 tbsp ice water, then more a little at a time, just until the dough clumps together.",
      "Turn it out onto a lightly floured counter and shape into a disc.",
      "Roll it about 1/4 inch thick on a floured surface, lay it in a 9-inch glass pie dish, trim, and crimp or flute the edge.",
      "Blind bake it, or fill and bake as your pie recipe says."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour (fructans). Butter, salt and baking powder are fine. For low-FODMAP: use a gluten-free flour blend made for pastry; chill the dough well, since gluten-free crusts tear more easily."
  },
  {
    "id": "fam-hoy-sweet-potato-pie",
    "name": "Southern Sweet Potato Pie",
    "emoji": "🥧",
    "category": "desserts",
    "time": "2 hr 10 min",
    "serves": 8,
    "difficulty": "medium",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/sweet-potato-pie/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 1/2 lb",
        "item": "sweet potatoes"
      },
      {
        "qty": "1/4 cup",
        "item": "unsalted butter"
      },
      {
        "qty": "1 cup",
        "item": "light brown sugar"
      },
      {
        "qty": "1 tbsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1 tsp",
        "item": "ground cinnamon"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground nutmeg"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground ginger"
      },
      {
        "qty": "1/4 tsp",
        "item": "salt"
      },
      {
        "qty": "2 large",
        "item": "eggs"
      },
      {
        "qty": "1/2 cup",
        "item": "heavy cream"
      },
      {
        "qty": "1",
        "item": "unbaked pie crust"
      }
    ],
    "steps": [
      "Heat the oven to 375°F and line a baking sheet with foil.",
      "Rinse the sweet potatoes, prick them all over with a fork, and bake 45–60 minutes until tender.",
      "When cool enough to handle, slip off the skins (a paring knife helps), chop, and beat smooth with a hand mixer.",
      "Beat in the butter while the potatoes are still warm, then the brown sugar, vanilla, spices and salt. Taste and adjust.",
      "Beat in the eggs and cream.",
      "Fit the crust into a 9-inch glass pie dish and crimp the edge. Pour in the filling (bake any extra in a ramekin).",
      "Bake 15 minutes at 375°F, then lower to 350°F and bake 40–45 minutes more, until the center is set.",
      "Cool to room temperature and serve with whipped cream."
    ],
    "fodmapNote": "High-FODMAP as written: the wheat pie crust, and sweet potato is high in mannitol in larger servings. Butter, brown sugar, spices, eggs and a little heavy cream are fine. For low-FODMAP: use a gluten-free crust and keep to a modest slice. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-classic-southern-pecan-pie",
    "name": "Classic Southern Pecan Pie",
    "emoji": "🥧",
    "category": "desserts",
    "time": "1 hr 10 min",
    "serves": 8,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/classic-southern-pecan-pie/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 large",
        "item": "eggs, beaten"
      },
      {
        "qty": "1/2 cup",
        "item": "white sugar"
      },
      {
        "qty": "1/4 cup",
        "item": "light brown sugar"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1 cup",
        "item": "corn syrup"
      },
      {
        "qty": "1 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1/3 cup",
        "item": "unsalted butter, melted"
      },
      {
        "qty": "1 cup",
        "item": "pecans, chopped"
      },
      {
        "qty": "1",
        "item": "unbaked pie crust"
      }
    ],
    "steps": [
      "Heat the oven to 350°F.",
      "Fit the crust into a 9-inch pie dish, crimp the edge, and keep it in the fridge or freezer while you make the filling.",
      "Beat the eggs, then stir in both sugars and the salt until smooth.",
      "Stir in the corn syrup and vanilla, then the melted butter.",
      "Scatter the pecans in the cold crust and pour the filling over them.",
      "Bake on the middle rack 50–60 minutes, until the center no longer jiggles.",
      "Cool to room temperature before slicing."
    ],
    "fodmapNote": "High-FODMAP as written mainly because of the wheat pie crust. Pecans, eggs, sugar and butter are fine. Regular corn syrup is mostly glucose, which is not a FODMAP; just make sure the label doesn't say high-fructose corn syrup. For low-FODMAP: use a gluten-free pie crust."
  },
  {
    "id": "fam-hoy-perfect-mashed-potatoes",
    "name": "Perfect Mashed Potatoes (House of Yumm)",
    "emoji": "🥔",
    "category": "sides",
    "time": "30 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/perfect-mashed-potatoes/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "russet or gold potatoes"
      },
      {
        "qty": "3 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "3 tbsp",
        "item": "unsalted butter"
      },
      {
        "qty": "1/2 cup",
        "item": "milk"
      },
      {
        "qty": "1/4 cup",
        "item": "sour cream"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "salt"
      }
    ],
    "steps": [
      "Peel the potatoes and cut them into 1-inch cubes.",
      "Put them in a large pot with the garlic, cover with water and add a pinch of salt.",
      "Bring to a boil over medium-high and simmer 10–15 minutes until fork-tender.",
      "Drain, return the potatoes to the pot over low heat, and stir 1–2 minutes to dry them out.",
      "Mash however you like.",
      "Warm the milk and butter in a small saucepan until just warm — don't boil.",
      "Stir the warm milk into the potatoes, then the sour cream and salt. Add more salt to taste."
    ],
    "fodmapNote": "High-FODMAP as written: garlic is boiled with the potatoes and mashed in, and milk and sour cream add lactose. Potatoes and butter are fine. For low-FODMAP: boil the potatoes without the garlic and stir in a tablespoon of garlic-infused oil instead, and use lactose-free milk and sour cream."
  },
  {
    "id": "fam-hoy-roasted-brussels-sprouts-with-bacon",
    "name": "Roasted Brussels Sprouts with Bacon",
    "emoji": "🥬",
    "category": "sides",
    "time": "50 min",
    "serves": 4,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/roasted-brussels-sprouts-with-bacon/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "Brussels sprouts, washed, trimmed and halved"
      },
      {
        "qty": "2 tbsp",
        "item": "extra virgin olive oil"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1/4 tsp",
        "item": "pepper"
      },
      {
        "qty": "4 slices",
        "item": "bacon, chopped"
      },
      {
        "qty": "1/2 cup",
        "item": "pecan halves, roughly chopped"
      },
      {
        "qty": "2 tbsp",
        "item": "maple syrup"
      },
      {
        "qty": "2 tbsp",
        "item": "Dijon mustard"
      },
      {
        "qty": "1/3 cup",
        "item": "dried cranberries"
      }
    ],
    "steps": [
      "Heat the oven to 425°F and line a large baking sheet with a silicone mat or parchment.",
      "Cook the chopped bacon in a skillet 3–4 minutes, just to render some fat.",
      "Toss the sprouts with the oil, salt, pepper and garlic powder and spread them on the sheet with the bacon scattered around.",
      "Roast 20 minutes, stirring halfway.",
      "Add the pecans. Whisk the maple syrup and Dijon, drizzle it over, and stir to coat.",
      "Roast 7–10 minutes more, then stir in the dried cranberries."
    ],
    "fodmapNote": "High-FODMAP as written: garlic powder, and Brussels sprouts and dried cranberries both become high-FODMAP in larger portions. Bacon, pecans, olive oil, maple syrup and Dijon are fine. For low-FODMAP: drop the garlic powder and use garlic-infused olive oil, keep your own serving of sprouts small, and use just a sprinkle of cranberries. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-cornbread-dressing",
    "name": "Cornbread Dressing (House of Yumm)",
    "emoji": "🍞",
    "category": "sides",
    "time": "1 hr 40 min",
    "serves": 8,
    "difficulty": "medium",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/cornbread-dressing/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 batch",
        "item": "cornbread (8x8-inch pan, about 1 3/4 lb)"
      },
      {
        "qty": "4 slices",
        "item": "thick-sliced white bread"
      },
      {
        "qty": "1/2 cup",
        "item": "unsalted butter"
      },
      {
        "qty": "1/2 cup",
        "item": "onion, finely diced"
      },
      {
        "qty": "2 stalks",
        "item": "celery, finely diced"
      },
      {
        "qty": "2 tsp",
        "item": "poultry seasoning"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "1 tsp",
        "item": "ground sage"
      },
      {
        "qty": "1 tsp",
        "item": "dried parsley"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "3 cups",
        "item": "low- or no-sodium chicken broth"
      },
      {
        "qty": "2 large",
        "item": "eggs, beaten"
      }
    ],
    "steps": [
      "Heat the oven to 300°F.",
      "Cut the cornbread and white bread into 3/4-inch cubes (cornbread is thick, so cube it and then halve the cubes).",
      "Spread on a large baking sheet and dry in the oven 30–60 minutes (usually about 45), gently tossing after 20. They should feel crisp like croutons, or the dressing will be mushy.",
      "Raise the oven to 375°F.",
      "Melt the butter in a saucepan over medium and soften the onion and celery.",
      "Stir in the herbs, salt and pepper, add the broth, and bring to a simmer. Taste and adjust.",
      "Put the bread cubes in a 2 1/2-quart baking dish and ladle in enough broth to moisten them without making them soggy.",
      "Pour the beaten eggs over and fold gently so the cornbread doesn't crumble.",
      "Cover with foil and bake 20–25 minutes, then uncover and bake 15 minutes more."
    ],
    "fodmapNote": "High-FODMAP as written: wheat in the white bread (and in most cornbread), onion, celery (high in mannitol in larger amounts), and most broth contains onion and garlic. Butter, eggs and herbs are fine. For low-FODMAP: use a gluten-free cornbread and gluten-free bread, swap the onion for green onion tops sautéed in butter with a little garlic-infused oil, use only a small amount of celery, and use an onion- and garlic-free broth. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-sweet-potato-casserole",
    "name": "Sweet Potato Casserole with Pecan Crumble",
    "emoji": "🍠",
    "category": "sides",
    "time": "1 hr 45 min",
    "serves": 12,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/sweet-potato-casserole/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "sweet potatoes"
      },
      {
        "qty": "1/4 cup",
        "item": "unsalted butter, melted (filling)"
      },
      {
        "qty": "1/4 cup",
        "item": "maple syrup"
      },
      {
        "qty": "2 large",
        "item": "eggs, beaten"
      },
      {
        "qty": "1 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1/2 cup",
        "item": "whole milk"
      },
      {
        "qty": "1 tsp",
        "item": "ground cinnamon (filling)"
      },
      {
        "qty": "1 tsp",
        "item": "salt (filling)"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground nutmeg"
      },
      {
        "qty": "1/3 cup",
        "item": "light brown sugar (topping)"
      },
      {
        "qty": "1/4 tsp",
        "item": "salt (topping)"
      },
      {
        "qty": "1/3 cup",
        "item": "all-purpose flour (topping)"
      },
      {
        "qty": "1/3 cup",
        "item": "pecans, chopped (topping)"
      },
      {
        "qty": "1/2 tsp",
        "item": "cinnamon (topping)"
      }
    ],
    "steps": [
      "Scrub the sweet potatoes, prick them with a fork, and bake at 425°F for 50–60 minutes until tender (start checking at 40).",
      "Cool until you can handle them, peel, and put the flesh in a large bowl.",
      "Topping: mix the brown sugar, flour, salt and cinnamon, cut in some butter with a fork until crumbly, and stir in the pecans.",
      "Mash the sweet potatoes with the butter, then mash in the eggs, milk, maple syrup, cinnamon, salt and nutmeg until smooth.",
      "Spread in a greased 3-quart baking dish and sprinkle the topping evenly over it.",
      "Bake at 350°F for 35–40 minutes, until the topping is lightly browned. Cool briefly and serve warm."
    ],
    "fodmapNote": "High-FODMAP as written: sweet potato is high in mannitol in larger servings, whole milk adds lactose, and the topping uses wheat flour. Maple syrup, eggs, butter, pecans and spices are fine. For low-FODMAP: use lactose-free milk, a gluten-free flour blend in the topping, and keep to a small scoop. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-cornbread-casserole",
    "name": "Cornbread Casserole",
    "emoji": "🌽",
    "category": "sides",
    "time": "1 hr",
    "serves": 8,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/cornbread-casserole/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2/3 cup",
        "item": "all-purpose flour"
      },
      {
        "qty": "2/3 cup",
        "item": "cornmeal"
      },
      {
        "qty": "1/4 cup + 1 tsp",
        "item": "sugar"
      },
      {
        "qty": "1 tsp",
        "item": "baking powder"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "1/2 cup",
        "item": "unsalted butter, melted and cooled"
      },
      {
        "qty": "1 large",
        "item": "egg, beaten"
      },
      {
        "qty": "1 cup",
        "item": "sour cream"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "whole kernel corn, drained"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "creamed corn"
      }
    ],
    "steps": [
      "Heat the oven to 350°F and spray a 3-quart casserole dish.",
      "Stir the flour, cornmeal, sugar, baking powder and salt together with a fork.",
      "Add the butter, egg, both cans of corn and the sour cream and mix completely.",
      "Pour into the dish and bake 50 minutes, until lightly golden on top and set in the center.",
      "Rest 10 minutes before serving."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour, sour cream (lactose), and a lot of sweet corn — two cans, including creamed corn, which can also contain added sugars or wheat. Cornmeal, butter, egg and sugar are fine. For low-FODMAP: use a gluten-free flour blend and lactose-free sour cream, and keep your own portion small because of the corn. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-potato-soup",
    "name": "Creamy Potato Soup",
    "emoji": "🥣",
    "category": "dinner",
    "time": "45 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/potato-soup/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "6 slices",
        "item": "bacon, chopped"
      },
      {
        "qty": "1",
        "item": "yellow onion, diced"
      },
      {
        "qty": "3 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "3 tbsp",
        "item": "all-purpose flour"
      },
      {
        "qty": "4 cups",
        "item": "unsalted chicken broth"
      },
      {
        "qty": "1 1/2 cups",
        "item": "milk"
      },
      {
        "qty": "1/2 cup",
        "item": "cream"
      },
      {
        "qty": "3 lb",
        "item": "potatoes, peeled and diced"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1/3 cup",
        "item": "sour cream"
      },
      {
        "qty": "1 cup",
        "item": "sharp cheddar cheese, shredded"
      },
      {
        "qty": "",
        "item": "green onion, diced (topping)"
      },
      {
        "qty": "",
        "item": "cooked bacon, diced (topping)"
      },
      {
        "qty": "",
        "item": "shredded cheese (topping)"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      }
    ],
    "steps": [
      "Cook the bacon in a large pot over medium-high until crisp. Move it to paper towels and leave the fat in the pot.",
      "Cook the onion in the fat until soft, then add the garlic for 30 seconds.",
      "Stir in the flour and cook 2–3 minutes.",
      "Add the broth, milk and cream, then the potatoes, salt and pepper.",
      "Simmer, stirring now and then, until the potatoes are soft.",
      "Turn off the heat and blend part of the soup with an immersion blender, leaving plenty of chunks (or blend a portion in a blender and return it).",
      "With the heat still off, stir in the sour cream, cheddar and bacon.",
      "Serve with your favorite toppings."
    ],
    "fodmapNote": "High-FODMAP as written: onion and garlic, wheat flour, store broth, and milk, cream and sour cream (lactose). Potatoes, bacon and aged cheddar are fine. For low-FODMAP: cook green onion tops and garlic-infused oil in the bacon fat instead of onion and garlic, thicken with a gluten-free flour blend, use onion- and garlic-free broth, and use lactose-free milk and sour cream."
  },
  {
    "id": "fam-hoy-easy-chili",
    "name": "Easy Chili",
    "emoji": "🌶️",
    "category": "dinner",
    "time": "35 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/easy-chili-recipe/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "ground beef"
      },
      {
        "qty": "2 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1/2",
        "item": "yellow onion, diced"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "tomato sauce"
      },
      {
        "qty": "1 (14.5 oz) can",
        "item": "diced tomatoes"
      },
      {
        "qty": "1 (7 oz) can",
        "item": "diced green chiles"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "kidney beans, drained and rinsed"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "black beans, drained and rinsed"
      },
      {
        "qty": "2 tbsp",
        "item": "chili powder"
      },
      {
        "qty": "2 tsp",
        "item": "cumin"
      },
      {
        "qty": "1/2 tsp",
        "item": "black pepper"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "2 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1 tsp",
        "item": "brown sugar"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      },
      {
        "qty": "",
        "item": "shredded cheese (topping)"
      },
      {
        "qty": "",
        "item": "green onion (topping)"
      }
    ],
    "steps": [
      "Stovetop: brown the beef with the onion in a large pot over medium until the onion is soft and the beef is cooked. Add the garlic for 30 seconds, then drain the grease.",
      "Stir in the chili powder, cumin, pepper, salt and garlic powder and cook about 1 minute.",
      "Add everything else, bring to a simmer, cover and cook 15–20 minutes.",
      "Slow cooker option: brown the beef, onion and garlic the same way, drain, put it in the slow cooker with everything else, and cook on LOW 4–6 hours.",
      "Serve topped with sour cream, cheese and green onion."
    ],
    "fodmapNote": "High-FODMAP as written: onion, garlic and garlic powder, two cans of beans (GOS), and chili powder blends often contain garlic. Some canned tomato sauces also add onion or garlic. Beef, tomatoes, green chiles and cumin are fine. For low-FODMAP: leave out the onion and garlic and brown the beef in garlic-infused oil, use pure ground chile, check the tomato sauce label, and and either swap the beans for a small amount of rinsed canned lentils or keep your own portion of beans small. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-black-bean-soup",
    "name": "Black Bean Soup (House of Yumm)",
    "emoji": "🥣",
    "category": "dinner",
    "time": "30 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/black-bean-soup/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 tbsp",
        "item": "avocado oil"
      },
      {
        "qty": "1/2 cup",
        "item": "yellow onion, finely diced"
      },
      {
        "qty": "1",
        "item": "jalapeño, seeded, membranes removed, diced"
      },
      {
        "qty": "4 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground coriander"
      },
      {
        "qty": "1/2 tsp",
        "item": "dried Mexican oregano"
      },
      {
        "qty": "1/4 tsp",
        "item": "smoked paprika"
      },
      {
        "qty": "4 (15 oz) cans",
        "item": "no-salt black beans, drained and rinsed"
      },
      {
        "qty": "2 cups",
        "item": "low- or no-sodium chicken bone broth"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1",
        "item": "bay leaf"
      },
      {
        "qty": "1 tsp",
        "item": "fresh lime juice"
      },
      {
        "qty": "2 tbsp",
        "item": "cilantro, chopped"
      },
      {
        "qty": "1/4 tsp",
        "item": "red pepper flakes"
      },
      {
        "qty": "1",
        "item": "avocado, diced (topping)"
      },
      {
        "qty": "",
        "item": "cilantro (topping)"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      }
    ],
    "steps": [
      "Heat the oil in a large Dutch oven and cook the onion and jalapeño until soft.",
      "Add the garlic for 30 seconds, then stir in the spices.",
      "Add the beans, broth, salt, pepper and bay leaf. Bring to a simmer, cover and cook 15 minutes.",
      "Mash some of the beans against the side of the pot (or blend part of the soup) to thicken it.",
      "Stir in the lime juice and cilantro. Taste, adjust the salt, and add red pepper flakes for more heat.",
      "Serve with avocado, cilantro and sour cream."
    ],
    "fodmapNote": "High-FODMAP as written: four cans of black beans make this a bean-heavy soup (GOS), plus onion, garlic, broth, avocado and sour cream. There's no real low-FODMAP version of a black bean soup. If you have it, keep it to a small cup, skip the onion and garlic in favor of garlic-infused oil and green onion tops, use onion- and garlic-free broth, and top with lactose-free sour cream. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-crockpot-turkey-chili",
    "name": "Award-Winning Turkey Chili",
    "emoji": "🌶️",
    "category": "dinner",
    "time": "6 hr 25 min",
    "serves": 5,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/crockpot-turkey-chili/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "lean ground turkey"
      },
      {
        "qty": "2 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1/2 cup",
        "item": "yellow onion, diced"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "tomato sauce"
      },
      {
        "qty": "1 (14.5 oz) can",
        "item": "diced tomatoes"
      },
      {
        "qty": "1 (7 oz) can",
        "item": "diced green chiles"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "kidney beans, drained and rinsed"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "black beans, drained and rinsed"
      },
      {
        "qty": "1–2 tbsp",
        "item": "chili powder"
      },
      {
        "qty": "2 tsp",
        "item": "cumin"
      },
      {
        "qty": "1/2 tsp",
        "item": "black pepper"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "2 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1 tsp",
        "item": "brown sugar"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      },
      {
        "qty": "",
        "item": "shredded cheese (topping)"
      },
      {
        "qty": "",
        "item": "green onion, sliced (topping)"
      }
    ],
    "steps": [
      "Slow cooker: cook the turkey and onion in a skillet over medium until the turkey is done and the onion is soft. Add the garlic for 30 seconds.",
      "Move it to the slow cooker, add everything else, stir, and cook on LOW 4–6 hours.",
      "Stovetop: cook the turkey in a large pot, adding the onion as it browns. Drain any liquid, add the garlic for 30 seconds, then add everything else and simmer 10–15 minutes.",
      "Serve with your favorite toppings."
    ],
    "fodmapNote": "High-FODMAP as written: onion, garlic and garlic powder, two cans of beans (GOS), and chili powder blends often contain garlic. Some tomato sauces add onion or garlic too. Turkey, tomatoes, green chiles and cumin are fine. For low-FODMAP: cook the turkey in garlic-infused oil without onion and garlic, use pure ground chile, check the tomato sauce label, keep your own portion of beans small, and top with green onion tops and lactose-free sour cream. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-creamy-chicken-taco-soup",
    "name": "Creamy Chicken Taco Soup",
    "emoji": "🥣",
    "category": "dinner",
    "time": "50 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/creamy-chicken-taco-soup/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 tbsp",
        "item": "avocado oil"
      },
      {
        "qty": "2 lb",
        "item": "chicken thighs"
      },
      {
        "qty": "1/2 cup",
        "item": "yellow onion, diced"
      },
      {
        "qty": "3 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "4 cups",
        "item": "unsalted chicken broth"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "diced tomatoes"
      },
      {
        "qty": "1 (4.5 oz) can",
        "item": "diced green chiles"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "black beans"
      },
      {
        "qty": "1 cup",
        "item": "corn (frozen, fresh or one 15 oz can)"
      },
      {
        "qty": "1 tsp",
        "item": "chili powder"
      },
      {
        "qty": "1 tsp",
        "item": "smoked paprika"
      },
      {
        "qty": "1 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "4 oz",
        "item": "cream cheese"
      },
      {
        "qty": "1/2 cup",
        "item": "sharp cheddar cheese, shredded"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      },
      {
        "qty": "",
        "item": "tortilla chips (topping)"
      },
      {
        "qty": "",
        "item": "avocado (topping)"
      },
      {
        "qty": "",
        "item": "fresh cilantro (topping)"
      }
    ],
    "steps": [
      "Heat the oil in a large Dutch oven over medium-high. Brown the chicken 3–4 minutes per side, then set it aside.",
      "Soften the onion in the same pot, then add the garlic for 30 seconds.",
      "Pour in the broth and scrape up the browned bits.",
      "Add the tomatoes, green chiles, black beans, corn and spices, then return the chicken, making sure it's under the broth.",
      "Bring to a simmer, cover, turn to low, and cook about 20 minutes, until the chicken is cooked through and shreds easily.",
      "Shred the chicken and return it to the pot.",
      "Take the pot off the heat and stir in the cream cheese and cheddar until melted.",
      "Serve with avocado, cilantro, sour cream and tortilla chips."
    ],
    "fodmapNote": "High-FODMAP as written: onion and garlic, black beans (GOS), corn, store broth, and chili powder blends often contain garlic. Chicken, tomatoes, green chiles, cheddar and a little cream cheese are generally fine. For low-FODMAP: cook in garlic-infused oil instead of onion and garlic, use onion- and garlic-free broth and pure ground chile, cut the beans and corn way down or leave them out, and top with lactose-free sour cream and only a little avocado. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-weeknight-chuck-roast-chili",
    "name": "Chuck Roast Chili",
    "emoji": "🌶️",
    "category": "dinner",
    "time": "8 hr 30 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/weeknight-chuck-roast-chili/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "chuck roast, cut into 3-inch chunks"
      },
      {
        "qty": "2 tsp",
        "item": "salt"
      },
      {
        "qty": "2 tbsp",
        "item": "extra virgin olive oil"
      },
      {
        "qty": "1 small",
        "item": "yellow onion, diced"
      },
      {
        "qty": "4 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "tomato sauce"
      },
      {
        "qty": "1 (14.5 oz) can",
        "item": "fire-roasted tomatoes"
      },
      {
        "qty": "1 (7 oz) can",
        "item": "diced green chiles"
      },
      {
        "qty": "3–4 tbsp",
        "item": "chili powder (to your heat level)"
      },
      {
        "qty": "1 tbsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tsp",
        "item": "black pepper"
      },
      {
        "qty": "2 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1 tbsp",
        "item": "light brown sugar"
      },
      {
        "qty": "",
        "item": "grated cheese (topping)"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      },
      {
        "qty": "",
        "item": "green onion, diced (topping)"
      },
      {
        "qty": "",
        "item": "tortilla chips (topping)"
      }
    ],
    "steps": [
      "Pat the roast dry, cut it into 3-inch chunks and salt all sides.",
      "Heat the oil in a large skillet over medium-high and sear the beef about 2 minutes per side, a few pieces at a time, moving them to the slow cooker as they finish.",
      "Soften the onion in the same skillet, add the garlic for 30 seconds, and scrape everything (juices and browned bits) into the slow cooker.",
      "Add the tomato sauce, tomatoes, green chiles, chili powder, cumin, pepper, garlic powder and brown sugar and stir.",
      "Cook on LOW 8 hours, until the beef shreds easily.",
      "Serve in bowls with your favorite toppings."
    ],
    "fodmapNote": "High-FODMAP as written: onion, garlic and garlic powder, and 3–4 tbsp of chili powder (blends usually contain garlic). There are no beans. Beef, tomatoes, green chiles and cumin are fine. For low-FODMAP: sear in garlic-infused oil and skip the onion, garlic and garlic powder, use pure ground chiles (such as ancho) instead of chili powder, check the tomato sauce label for onion or garlic, and top with green onion tops and lactose-free sour cream."
  },
  {
    "id": "fam-hoy-jalapeno-deviled-eggs",
    "name": "Jalapeño Deviled Eggs",
    "emoji": "🥚",
    "category": "snacks",
    "time": "22 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/jalapeno-deviled-eggs/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "6 large",
        "item": "eggs"
      },
      {
        "qty": "3–4 tbsp",
        "item": "mayonnaise"
      },
      {
        "qty": "1 tsp",
        "item": "Dijon mustard"
      },
      {
        "qty": "2 tsp",
        "item": "pickled jalapeño juice (from the jar)"
      },
      {
        "qty": "2 tbsp",
        "item": "pickled jalapeños, diced"
      },
      {
        "qty": "2 tsp",
        "item": "fresh dill, chopped"
      },
      {
        "qty": "2 tsp",
        "item": "fresh chives, chopped"
      },
      {
        "qty": "1/8 tsp",
        "item": "salt"
      },
      {
        "qty": "pinch",
        "item": "cayenne"
      },
      {
        "qty": "",
        "item": "paprika (garnish)"
      },
      {
        "qty": "",
        "item": "fresh herbs (garnish)"
      },
      {
        "qty": "",
        "item": "pickled jalapeño slices (optional garnish)"
      }
    ],
    "steps": [
      "Bring a pot two-thirds full of water to a boil, lower the eggs in with a spoon, and boil 12 minutes.",
      "Move them to a bowl of ice water for 5–10 minutes, then crack and peel them in the water or under cool running water.",
      "Halve the eggs lengthwise and pop the yolks into a small bowl. Mash them with a fork until crumbly.",
      "Mash in the mayo, Dijon, jalapeño juice, diced jalapeños, dill, chives, salt and cayenne until creamy, adding more mayo if needed. Taste and adjust.",
      "Pipe (with a star or plain tip) or spoon the filling into the whites.",
      "Dust with paprika, garnish with herbs, and add a jalapeño slice for extra heat."
    ],
    "fodmapNote": "Likely low-FODMAP as written: eggs, Dijon, dill, chives and spices are fine. Check two labels: some mayonnaise and some jarred pickled jalapeños include onion or garlic."
  },
  {
    "id": "fam-hoy-texas-trash",
    "name": "Texas Trash (Spicy Chex Mix)",
    "emoji": "🥨",
    "category": "snacks",
    "time": "1 hr 10 min",
    "serves": 8,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/texas-trash/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 cups",
        "item": "mini pretzels"
      },
      {
        "qty": "1 cup",
        "item": "Goldfish crackers"
      },
      {
        "qty": "1 cup",
        "item": "cheese crackers"
      },
      {
        "qty": "2 cups",
        "item": "Rice Chex"
      },
      {
        "qty": "2 cups",
        "item": "Wheat Chex"
      },
      {
        "qty": "2 cups",
        "item": "Corn Chex"
      },
      {
        "qty": "3/4 cup",
        "item": "salted butter"
      },
      {
        "qty": "1/4 cup",
        "item": "light brown sugar, packed"
      },
      {
        "qty": "1/4 cup",
        "item": "Worcestershire sauce"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "onion powder"
      },
      {
        "qty": "1 tsp",
        "item": "smoked paprika"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground cayenne"
      },
      {
        "qty": "1 tbsp",
        "item": "hot sauce"
      },
      {
        "qty": "",
        "item": "salt, to taste"
      }
    ],
    "steps": [
      "Heat the oven to 250°F and line a large baking pan with a silicone mat or parchment.",
      "Toss the pretzels, Goldfish, cheese crackers and all three Chex cereals together on the pan.",
      "Melt the butter and stir in the brown sugar, Worcestershire, garlic and onion powders, paprika, cayenne and hot sauce.",
      "Pour it over the mix and toss gently with your hands until everything is coated. Taste and add salt if needed.",
      "Bake 1 hour, stirring every 15 minutes.",
      "Cool on the pan 30 minutes. Keeps in a sealed container at room temperature up to 2 weeks."
    ],
    "fodmapNote": "High-FODMAP as written: garlic and onion powder in the butter coating, plus wheat in the pretzels, Goldfish, cheese crackers and Wheat Chex. Rice Chex, Corn Chex, butter, brown sugar and spices are fine. For low-FODMAP: use only Rice and Corn Chex with gluten-free pretzels and crackers, and leave out the garlic and onion powders (melt a little garlic-infused oil into the butter instead). Worcestershire sauce and hot sauce can contain garlic or onion, so check those labels. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-rotel-dip",
    "name": "Rotel Dip with Cream Cheese",
    "emoji": "🧀",
    "category": "snacks",
    "time": "30 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/rotel-dip/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 (10 oz) can",
        "item": "Rotel diced tomatoes and green chiles"
      },
      {
        "qty": "1 lb",
        "item": "ground beef"
      },
      {
        "qty": "1 packet",
        "item": "taco seasoning (or homemade)"
      },
      {
        "qty": "8 oz",
        "item": "cream cheese, cubed"
      },
      {
        "qty": "2 cups",
        "item": "cheddar cheese, shredded"
      },
      {
        "qty": "",
        "item": "cilantro, chopped (topping)"
      },
      {
        "qty": "",
        "item": "tomato, diced (topping)"
      }
    ],
    "steps": [
      "Heat the oven to 375°F.",
      "Brown the ground beef in a skillet over medium, breaking it up, then drain the grease.",
      "Stir in the taco seasoning to coat the meat.",
      "Spread the beef in a square baking dish and add the cream cheese cubes, cheddar and Rotel on top — no need to stir yet.",
      "Bake 15–20 minutes until the cheese is fully melted, then stir until creamy.",
      "Top with tomato, cilantro and chives and serve warm with tortilla chips."
    ],
    "fodmapNote": "High-FODMAP as written: packet taco seasoning is loaded with onion and garlic powder, and 8 oz of cream cheese adds lactose. Beef, cheddar and Rotel are generally fine. For low-FODMAP: season the beef with your own mix of cumin, paprika, pure ground chile, oregano and salt, use lactose-free cream cheese, and serve with corn tortilla chips."
  },
  {
    "id": "fam-hoy-cinnamon-blondies",
    "name": "Churro Cinnamon Squares",
    "emoji": "🍩",
    "category": "desserts",
    "time": "45 min",
    "serves": 16,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/cinnamon-blondies/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 cups",
        "item": "all-purpose flour"
      },
      {
        "qty": "2 tsp",
        "item": "ground cinnamon"
      },
      {
        "qty": "1 tsp",
        "item": "baking powder"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1 1/2 cups",
        "item": "light brown sugar, packed"
      },
      {
        "qty": "1 cup",
        "item": "unsalted butter, melted"
      },
      {
        "qty": "2 large",
        "item": "eggs"
      },
      {
        "qty": "1 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1 tsp",
        "item": "ground cinnamon (topping)"
      },
      {
        "qty": "1/4 cup",
        "item": "granulated sugar (topping)"
      },
      {
        "qty": "2 tbsp",
        "item": "unsalted butter, melted (topping)"
      }
    ],
    "steps": [
      "Heat the oven to 350°F and line a 9x9-inch pan with parchment.",
      "Mix the flour, 2 tsp cinnamon, baking powder and salt in a small bowl.",
      "In a larger bowl, stir the melted butter and brown sugar until smooth, then stir in the eggs and vanilla.",
      "Stir in the flour mixture and spread the batter in the pan.",
      "Bake 30 minutes, then cool in the pan 5 minutes.",
      "Brush the top with the 2 tbsp melted butter and sprinkle with the cinnamon sugar. Cut into 16 squares."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour (fructans). Butter, eggs, sugars and cinnamon are fine. For low-FODMAP: use a gluten-free flour blend."
  },
  {
    "id": "fam-hoy-sopapilla-cheesecake",
    "name": "Sopapilla Cheesecake Bars",
    "emoji": "🍰",
    "category": "desserts",
    "time": "1 hr",
    "serves": 24,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/sopapilla-cheesecake/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "2 sheets",
        "item": "puff pastry, thawed"
      },
      {
        "qty": "3 (8 oz) blocks",
        "item": "full-fat cream cheese, room temperature"
      },
      {
        "qty": "1 1/4 cups",
        "item": "sugar"
      },
      {
        "qty": "1/4 cup",
        "item": "sour cream"
      },
      {
        "qty": "2 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "pinch",
        "item": "salt (filling)"
      },
      {
        "qty": "3 large",
        "item": "eggs, room temperature"
      },
      {
        "qty": "1/3 cup",
        "item": "sugar (topping)"
      },
      {
        "qty": "1 tbsp",
        "item": "ground cinnamon (topping)"
      },
      {
        "qty": "pinch",
        "item": "sea salt (topping)"
      },
      {
        "qty": "6 tbsp",
        "item": "unsalted butter, melted"
      }
    ],
    "steps": [
      "Heat the oven to 350°F and grease a 9x13-inch pan.",
      "On a lightly floured counter, roll both pastry sheets to just over 9x13 inches. Lay one in the pan and set the other aside.",
      "Prick the bottom sheet all over with a fork and bake 15 minutes. Cool 5 minutes; it will deflate.",
      "Meanwhile, beat the cream cheese and sugar about 2 minutes until smooth. Mix in the sour cream, vanilla and salt.",
      "Beat in the eggs one at a time, just until combined — don't overmix.",
      "Spread the filling over the baked pastry and lay the second sheet on top.",
      "Brush with about 2 tbsp of the butter, sprinkle with the cinnamon sugar and salt, and drizzle with the rest of the butter.",
      "Bake about 40 minutes, until puffed and golden. Butter may pool — it soaks in as it cools.",
      "Cool to room temperature, then refrigerate. They slice best made a day ahead. Drizzle with honey if you like."
    ],
    "fodmapNote": "High-FODMAP as written: wheat puff pastry, a lot of cream cheese plus sour cream (lactose), and the optional honey drizzle. Eggs, sugar, cinnamon and butter are fine. For low-FODMAP: use gluten-free puff pastry, lactose-free cream cheese and sour cream, and skip the honey or use maple syrup. Keep to one small bar."
  },
  {
    "id": "fam-hoy-easy-baked-apples",
    "name": "Easy Baked Apples",
    "emoji": "🍎",
    "category": "desserts",
    "time": "40 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/easy-baked-apples/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "3 lb",
        "item": "apples (Honeycrisp, Gala or Granny Smith), peeled, cored and sliced"
      },
      {
        "qty": "1/2 cup",
        "item": "light brown sugar"
      },
      {
        "qty": "2 tsp",
        "item": "ground cinnamon"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground nutmeg"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground cloves"
      },
      {
        "qty": "1/8 tsp",
        "item": "salt"
      },
      {
        "qty": "",
        "item": "juice of 1/2 lemon"
      },
      {
        "qty": "1 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "2 tbsp",
        "item": "unsalted butter"
      }
    ],
    "steps": [
      "Heat the oven to 350°F.",
      "Peel and core the apples and cut them into slices 1/3–1/2 inch thick.",
      "Toss them with the brown sugar, spices, salt, lemon juice and vanilla in a bowl or right in a pie dish or 2-quart baking dish.",
      "Dot the top with small cubes of butter.",
      "Bake 30 minutes, stirring at the halfway point so the top doesn't dry out, until the apples are soft.",
      "Serve warm with a scoop of vanilla ice cream."
    ],
    "fodmapNote": "High-FODMAP as written: apples are high in fructose and sorbitol, and this is mostly apple. Brown sugar, butter, spices and lemon are fine. There isn't a low-FODMAP version with apples; the same method works with firm bananas or pineapple. Use lactose-free vanilla ice cream on top. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-lemon-cookies",
    "name": "Glazed Lemon Cookies",
    "emoji": "🍋",
    "category": "desserts",
    "time": "24 min",
    "serves": 24,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/lemon-cookies/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1/2 cup",
        "item": "unsalted butter, room temperature"
      },
      {
        "qty": "1 cup",
        "item": "sugar"
      },
      {
        "qty": "1 tbsp",
        "item": "lemon zest (1 small lemon)"
      },
      {
        "qty": "2 tbsp",
        "item": "fresh lemon juice"
      },
      {
        "qty": "1 large",
        "item": "egg"
      },
      {
        "qty": "1 tsp",
        "item": "vanilla extract"
      },
      {
        "qty": "1 3/4 cups",
        "item": "all-purpose flour"
      },
      {
        "qty": "1/2 tsp",
        "item": "baking soda"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "2 cups",
        "item": "powdered sugar (glaze)"
      },
      {
        "qty": "2 tbsp",
        "item": "lemon zest (glaze)"
      },
      {
        "qty": "1/3 cup",
        "item": "fresh lemon juice (glaze)"
      }
    ],
    "steps": [
      "Heat the oven to 350°F and grease or line a large baking sheet.",
      "Beat the butter briefly, add the sugar, and cream until fluffy.",
      "Mix in the lemon zest, lemon juice, vanilla and egg until smooth.",
      "Add the flour, baking soda and salt and mix until fully combined.",
      "Drop spoonfuls onto the sheet and bake about 10 minutes, until the edges just turn light golden. Cool 2–3 minutes on the sheet, then on a rack.",
      "Whisk the powdered sugar, lemon juice and zest into a glaze, spoon or drizzle it over the cooled cookies, and let it harden.",
      "Store airtight at room temperature."
    ],
    "fodmapNote": "High-FODMAP as written: wheat flour (fructans). Butter, sugar, egg and lemon are fine. For low-FODMAP: use a gluten-free flour blend."
  },
  {
    "id": "fam-hoy-pork-chops-with-cream-of-mushroom-soup",
    "name": "Pork Chops with Cream of Mushroom Sauce",
    "emoji": "🍖",
    "category": "dinner",
    "time": "1 hr",
    "serves": 4,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/pork-chops-with-cream-of-mushroom-soup/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "4",
        "item": "pork chops"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1/2 tsp",
        "item": "onion powder"
      },
      {
        "qty": "1/2 tsp",
        "item": "paprika"
      },
      {
        "qty": "2 tbsp",
        "item": "extra virgin olive oil"
      },
      {
        "qty": "2 tbsp",
        "item": "butter"
      },
      {
        "qty": "1 cup",
        "item": "sliced mushrooms"
      },
      {
        "qty": "3 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1/4 cup",
        "item": "white wine"
      },
      {
        "qty": "1 can",
        "item": "cream of mushroom soup (or homemade)"
      },
      {
        "qty": "1/2 cup",
        "item": "whole milk"
      },
      {
        "qty": "2 tbsp",
        "item": "fresh parsley, chopped"
      },
      {
        "qty": "1 tbsp",
        "item": "fresh thyme, chopped"
      },
      {
        "qty": "",
        "item": "salt and pepper, to taste"
      }
    ],
    "steps": [
      "Let the chops sit at room temperature 30 minutes, then pat dry.",
      "Mix the salt, pepper, garlic powder, onion powder and paprika and season both sides of the chops.",
      "Heat the oil and butter in a large skillet over medium. Sear two chops 2–3 minutes per side, set aside, and repeat with the other two.",
      "Cook the mushrooms in the skillet 3–4 minutes until browned, then add the garlic for 30 seconds.",
      "Pour in the wine and scrape up the browned bits.",
      "Stir in the cream of mushroom soup, then slowly stir in the milk. Add the herbs, taste, and season.",
      "Return the chops to the pan, spoon sauce over them, and simmer until they reach 145°F.",
      "Serve topped with more fresh herbs."
    ],
    "fodmapNote": "High-FODMAP as written: button mushrooms (mannitol), garlic and garlic powder, onion powder, canned cream of mushroom soup (onion, garlic, wheat and dairy), and whole milk. Pork, butter, white wine, paprika and herbs are fine. For low-FODMAP: season with salt, pepper and paprika only, sear in garlic-infused oil, swap the mushrooms for a small amount of canned (drained) mushrooms or oyster mushrooms, and make the sauce with a little gluten-free flour, onion- and garlic-free broth and lactose-free milk instead of the canned soup. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-sloppy-joe",
    "name": "Old-Fashioned Sloppy Joes",
    "emoji": "🍔",
    "category": "dinner",
    "time": "25 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/sloppy-joe-recipe/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 tbsp",
        "item": "extra virgin olive oil"
      },
      {
        "qty": "1",
        "item": "bell pepper, chopped"
      },
      {
        "qty": "1/2",
        "item": "onion, diced"
      },
      {
        "qty": "2 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1 lb",
        "item": "ground beef"
      },
      {
        "qty": "1 tbsp",
        "item": "tomato paste"
      },
      {
        "qty": "1 tbsp",
        "item": "Worcestershire sauce"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "tomato sauce"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground mustard (or Dijon)"
      },
      {
        "qty": "1 tbsp",
        "item": "molasses (or brown sugar)"
      },
      {
        "qty": "1 tbsp",
        "item": "apple cider vinegar"
      },
      {
        "qty": "1 tsp",
        "item": "chili powder"
      },
      {
        "qty": "1/2 tsp",
        "item": "paprika"
      },
      {
        "qty": "1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "pepper"
      },
      {
        "qty": "6",
        "item": "hamburger buns"
      }
    ],
    "steps": [
      "Heat the oil in a large skillet over medium-high and soften the bell pepper and onion 2–3 minutes.",
      "Add the beef and cook over medium, breaking it up, about 5 minutes until browned.",
      "Add the garlic for 30 seconds.",
      "Stir in the tomato paste, Worcestershire, tomato sauce, mustard, molasses, vinegar, chili powder, paprika, salt and pepper.",
      "Simmer uncovered 5–10 minutes until thick.",
      "Meanwhile butter the insides of the buns and toast them in a skillet. Serve the sloppy joes warm on the buns."
    ],
    "fodmapNote": "High-FODMAP as written: onion and garlic, wheat hamburger buns, and chili powder blends often contain garlic; some tomato sauces add onion or garlic. Beef, bell pepper, tomato paste, mustard, vinegar and paprika are fine. For low-FODMAP: cook the pepper in garlic-infused oil without the onion and garlic, use pure ground chile and brown sugar instead of molasses, check the tomato sauce label, and serve on gluten-free buns. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-homemade-chili-mac",
    "name": "Homemade Chili Mac",
    "emoji": "🍝",
    "category": "dinner",
    "time": "1 hr",
    "serves": 4,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/homemade-chili-mac/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "ground beef"
      },
      {
        "qty": "1/2",
        "item": "yellow onion, diced"
      },
      {
        "qty": "3 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "1",
        "item": "bell pepper, diced"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "fire-roasted tomatoes"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "tomato sauce"
      },
      {
        "qty": "1 (15 oz) can",
        "item": "pinto beans, drained and rinsed"
      },
      {
        "qty": "1 1/2 tsp",
        "item": "salt"
      },
      {
        "qty": "1/2 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "2 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tsp",
        "item": "chili powder"
      },
      {
        "qty": "1 tsp",
        "item": "garlic powder"
      },
      {
        "qty": "1 tsp",
        "item": "light brown sugar"
      },
      {
        "qty": "1/4 tsp",
        "item": "paprika"
      },
      {
        "qty": "1/2 tsp",
        "item": "dried oregano"
      },
      {
        "qty": "1",
        "item": "dried bay leaf"
      },
      {
        "qty": "1 cup",
        "item": "low- or no-sodium beef broth"
      },
      {
        "qty": "8 oz",
        "item": "elbow or shell pasta"
      },
      {
        "qty": "1 cup",
        "item": "cheddar cheese, grated"
      },
      {
        "qty": "",
        "item": "extra cheddar (topping)"
      },
      {
        "qty": "",
        "item": "sour cream (topping)"
      },
      {
        "qty": "",
        "item": "fresh cilantro or green onion (topping)"
      }
    ],
    "steps": [
      "Brown the beef in a large skillet or braiser over medium, breaking it up, and add the onion and bell pepper as it cooks.",
      "When the beef is browned and the vegetables are soft, add the garlic for 30 seconds.",
      "Stir in the tomato sauce, tomatoes, pinto beans and all the seasonings, then the broth.",
      "Add the uncooked pasta, press it down into the liquid, and tuck in the bay leaf.",
      "Bring to a simmer, cover, and cook 20 minutes on medium-low.",
      "Uncover and cook 5–10 minutes more, until the sauce thickens and the pasta is tender.",
      "Take off the heat and stir in the cheddar. Serve with your toppings."
    ],
    "fodmapNote": "High-FODMAP as written: onion, garlic and garlic powder, pinto beans (GOS), wheat pasta, most beef broth, and chili powder blends often contain garlic. Beef, bell pepper, tomatoes, cheddar and the other spices are fine. For low-FODMAP: cook in garlic-infused oil without the onion and garlic, use gluten-free pasta and onion- and garlic-free broth, use pure ground chile, and leave out the beans or keep them to a small amount. Check the Monash FODMAP app for exact serving sizes."
  },
  {
    "id": "fam-hoy-mexican-picadillo",
    "name": "Mexican Picadillo",
    "emoji": "🥘",
    "category": "dinner",
    "time": "40 min",
    "serves": 6,
    "difficulty": "easy",
    "tags": [
      "house of yumm",
      "popular"
    ],
    "source": "https://houseofyumm.com/mexican-picadillo/",
    "added": "2026-12-19",
    "ingredients": [
      {
        "qty": "1 lb",
        "item": "ground beef"
      },
      {
        "qty": "1/2 cup",
        "item": "onion, diced"
      },
      {
        "qty": "1",
        "item": "green bell pepper, diced"
      },
      {
        "qty": "2 cups",
        "item": "potato, peeled and diced"
      },
      {
        "qty": "4 cloves",
        "item": "garlic, minced"
      },
      {
        "qty": "8 oz",
        "item": "tomato sauce"
      },
      {
        "qty": "1 1/2 cups",
        "item": "beef broth"
      },
      {
        "qty": "1 tsp",
        "item": "salt"
      },
      {
        "qty": "1/4 tsp",
        "item": "ground black pepper"
      },
      {
        "qty": "1 tsp",
        "item": "ground cumin"
      },
      {
        "qty": "1 tsp",
        "item": "ground coriander"
      },
      {
        "qty": "1",
        "item": "bay leaf"
      }
    ],
    "steps": [
      "Brown the beef in a large skillet over medium, breaking it up, then drain the grease.",
      "Add the onion, bell pepper and potatoes and cook until the onion and pepper soften. Add the garlic for 30 seconds.",
      "Stir in the tomato sauce, broth, salt, pepper, cumin and coriander and add the bay leaf.",
      "Bring to a simmer, cover, and cook 10 minutes.",
      "Uncover and cook about 10 minutes more, until the potatoes are soft and most of the liquid is gone.",
      "Serve warm with flour tortillas and rice."
    ],
    "fodmapNote": "High-FODMAP as written: onion and 4 garlic cloves, most beef broth, and flour tortillas (wheat). Some tomato sauces add onion or garlic. Beef, potatoes, a modest amount of green bell pepper, cumin and coriander are fine. For low-FODMAP: cook the vegetables in garlic-infused oil without the onion and garlic, add green onion tops, use onion- and garlic-free broth, check the tomato sauce label, and serve with rice and corn tortillas. Check the Monash FODMAP app for exact serving sizes."
  }
];

// Add to the family collection, skipping any id already present.
if (typeof FAMILY_RECIPES !== 'undefined') {
  const seen = new Set(FAMILY_RECIPES.map(r => r.id));
  HOUSE_OF_YUMM_RECIPES.forEach(r => { if (!seen.has(r.id)) { FAMILY_RECIPES.push(r); seen.add(r.id); } });
}
