import { Router, type IRouter } from "express";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  GenerateMealPlanBody,
  GenerateMealPlanResponse,
  GetPlannerCatalogResponse,
} from "@workspace/api-zod";

type Ingredient = {
  product: string;
  quantity: string;
  price: number;
  category: string;
};

type Recipe = {
  name: string;
  type: string;
  ingredients: Ingredient[];
  preferences: string[];
  exclusions: string[];
};

type CatalogDocument = {
  shops: string[];
  preferences: string[];
  recipes: Recipe[];
};

// --- Data store -----------------------------------------------------------
// Grocio's product/recipe catalog is stored as a JSON document rather than
// in a relational database. This is a simple NoSQL-style document store:
// the whole catalog is one document, loaded into memory on startup.
// process.cwd() is the api-server package folder both in dev and in the
// built dist/ bundle (pnpm always runs scripts from the package directory),
// so this stays correct whether esbuild has bundled the routes or not.
const dataFilePath = path.resolve(process.cwd(), "src/data/recipes.json");

const catalog: CatalogDocument = JSON.parse(
  readFileSync(dataFilePath, "utf-8"),
);

const { shops, preferences, recipes } = catalog;

function isExcluded(recipe: Recipe, exclusions: string[]) {
  const normalized = exclusions.map((value) => value.toLowerCase());
  return recipe.exclusions.some((tag) =>
    normalized.some((value) => value.includes(tag) || tag.includes(value)),
  );
}

function pickRecipes(preference: string, exclusions: string[]) {
  const matching = recipes.filter(
    (recipe) =>
      recipe.preferences.includes(preference) && !isExcluded(recipe, exclusions),
  );
  return matching.length ? matching : recipes.filter((recipe) => !isExcluded(recipe, exclusions));
}

function makePlan(input: {
  budget: number;
  days: number;
  shop: string;
  people: number;
  preference: string;
  exclusions: string[];
}) {
  const available = pickRecipes(input.preference, input.exclusions);
  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const planDays = Array.from({ length: input.days }, (_, index) => {
    const breakfast = available.find((recipe) => recipe.type === "Breakfast") ?? available[0];
    const lunches = available.filter((recipe) => recipe.type === "Lunch");
    const dinners = available.filter((recipe) => recipe.type === "Dinner");
    return {
      day: daysOfWeek[index % daysOfWeek.length],
      meals: [
        { type: "Breakfast", name: breakfast.name, ingredients: breakfast.ingredients.map((item) => item.product) },
        { type: "Lunch", name: lunches[index % lunches.length]?.name ?? available[0].name, ingredients: (lunches[index % lunches.length] ?? available[0]).ingredients.map((item) => item.product) },
        { type: "Dinner", name: dinners[index % dinners.length]?.name ?? available[0].name, ingredients: (dinners[index % dinners.length] ?? available[0]).ingredients.map((item) => item.product) },
      ],
    };
  });

  const aggregated = new Map<string, Ingredient & { count: number; baseQuantity: string }>();
  planDays.forEach((day) =>
    day.meals.forEach((meal) => {
      const recipe = available.find((candidate) => candidate.name === meal.name) ?? available[0];
      recipe.ingredients.forEach((ingredient) => {
        const current = aggregated.get(ingredient.product);
        if (current) current.count += 1;
        else aggregated.set(ingredient.product, { ...ingredient, count: 1, baseQuantity: ingredient.quantity });
      });
    }),
  );

  const multiplier = Math.max(1, input.people / 2);
  const shoppingList = Array.from(aggregated.values()).map((item) => ({
    product: item.product,
    quantity: `${item.count} × ${item.baseQuantity}`,
    price: Number((item.price * item.count * multiplier).toFixed(2)),
    category: item.category,
    checked: false,
  }));
  const total = Number(shoppingList.reduce((sum, item) => sum + item.price, 0).toFixed(2));
  const remaining = Number((input.budget - total).toFixed(2));
  return {
    request: input,
    summary: {
      total,
      remaining,
      meals: input.days * 3,
      products: shoppingList.length,
      label: remaining >= 0 ? "Most economical plan" : "Plan needs a larger budget",
    },
    days: planDays,
    shoppingList,
    alternatives: [
      { label: "Lowest cost", total: Number(Math.max(0, total - 8.4).toFixed(2)), description: "Less variety and maximum reuse of the same ingredients." },
      { label: "Balanced", total, description: "A good balance of price, repetition, and variety." },
      { label: "More variety", total: Number((total + 11.5).toFixed(2)), description: "More different meals and sides within your budget." },
    ],
  };
}

const router: IRouter = Router();

router.get("/planner/catalog", (_req, res) => {
  res.json(GetPlannerCatalogResponse.parse({ shops, preferences, maxDays: 14 }));
});

router.post("/planner/generate", (req, res) => {
  const parsed = GenerateMealPlanBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Check your planning details and try again." });
  }
  return res.json(GenerateMealPlanResponse.parse(makePlan(parsed.data)));
});

export default router;