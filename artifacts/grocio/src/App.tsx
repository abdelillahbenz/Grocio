import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Check, ChevronDown, CircleHelp, ClipboardList, Clock3, Coins, Crown, Leaf, ListChecks, Loader2, Menu, Minus, Plus, RotateCcw, Salad, Search, ShoppingBasket, Sparkles, Store, Utensils, X } from 'lucide-react';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { useGenerateMealPlan, useGetPlannerCatalog, getGetPlannerCatalogQueryKey, type MealPlan, type MealPlanInput, type PlanMeal, type ShoppingItem } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const PLAN_KEY = 'grocio-latest-plan-en';
type Language = 'en';
const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({ language: 'en', setLanguage: () => undefined });

const copy = {
  en: {
    newPlan: 'New plan', shoppingList: 'Shopping list', recipes: 'Recipes', guide: 'How it works',
    yourKitchen: 'Your kitchen', tip: 'tip', tipText: 'The cheapest ingredient is the one that appears in several meals.',
    planningInPolish: 'Planning in English', planning: 'Plan without overspending', lastPlan: 'Last plan',
    today: 'Your plan for today', smartFood: 'Good food.', smartBudget: 'A smarter budget.',
    intro: 'Tell us how much you want to spend and how many people you cook for. We will build a plan that uses your groceries to the last sprig of parsley.',
    everyZloty: 'every złoty counts', lessWaste: 'less food waste', smallRitual: 'small ritual', startsWith: 'Every plan starts with one number.',
    settings: 'Settings', planShopping: 'Plan your groceries', twoMin: '~ 2 min', budget: 'Grocery budget', wholePlan: 'For the whole plan, not per day',
    days: 'How many days?', day: 'day', daysPlural: 'days', max: 'Maximum', shop: 'Store', people: 'People', person: 'person', peoplePlural: 'people',
    eatingStyle: 'Eating style', exclude: 'What should we leave out?', add: 'Add', exclusionPlaceholder: 'e.g. mushrooms, celery...',
    generate: 'Generate my plan', generating: 'Building your plan...', catalogError: 'We could not load the planning options.',
    retry: 'Try again', generateError: 'The plan could not be created. Check your settings and try again.',
    yourPlan: 'Your plan', goodThings: 'Something good will happen here.', emptyPlan: 'Fill in the settings on the left. Your days will combine smart shopping with food you actually want to eat.',
    tailored: 'Every plan is tailored to your table.', basket: 'Basket total', remaining: 'Remaining', meals: 'Meals', products: 'Products',
    shopping: 'Shopping list', recipesLibrary: 'Recipe library', shoppingSummary: 'Summary', toBuy: 'To buy', checked: 'Checked',
    editPlan: 'Make a new plan', createPlan: 'Create a plan', searchRecipe: 'Search recipes...', noCategory: 'No products in this category.',
    recipeEmptyTitle: 'Recipes are waiting for a plan.', recipeEmptyText: 'Generate your first plan and all your meals will appear here in one friendly place.',
    shoppingEmptyTitle: 'Your basket is still empty.', shoppingEmptyText: 'Generate a plan first and Grocio will turn your groceries into a simple list by category.',
    noRecipe: 'We could not find that meal.', shared: 'uses shared ingredients', all: 'All', mealsCount: 'meals',
    adjust: 'Tune your plan', adjustText: 'In the mood for another version? Explore alternatives for the same budget.',
    guideTitle: 'How to use Grocio', guideKicker: 'Guide / start here', guideIntro: 'Grocio helps you plan meals and groceries so your budget works smarter.',
    step1: 'Set your budget', step1Text: 'Enter your budget in złoty, choose the number of days, and tell us how many people you are cooking for.',
    step2: 'Add preferences', step2Text: 'Choose a store and eating style. You can also add ingredients you do not want in the plan.',
    step3: 'Generate a plan', step3Text: 'Grocio chooses meals that share ingredients, keeping your shopping simpler and reducing waste.',
    step4: 'Go shopping', step4Text: 'Check off products as you shop. The Recipes tab contains every meal in your plan.',
    priceNote: 'Prices are estimates and may change. Grocio currently uses its own catalog of sample prices.',
  },
} as const;

function useLanguage() {
  const { language, setLanguage } = useContext(LanguageContext);
  return { language, setLanguage, t: copy[language] };
}

const fallbackCatalog = {
  shops: ['Biedronka', 'Lidl', 'Auchan', 'Carrefour'],
  preferences: ['normal', 'vegetarian', 'high-protein', 'family'],
  maxDays: 14,
};

function readPlan(): MealPlan | null {
  try {
    const value = window.localStorage.getItem(PLAN_KEY);
    return value ? JSON.parse(value) as MealPlan : null;
  } catch {
    return null;
  }
}

function savePlan(plan: MealPlan) {
  window.localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
}

function money(value: number) {
  return `${value.toFixed(2)} PLN`;
}

function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [plan, setPlan] = useState<MealPlan | null>(() => readPlan());
  const [mobileMenu, setMobileMenu] = useState(false);
  const { language, setLanguage, t } = useLanguage();

  useEffect(() => {
    const sync = () => setPlan(readPlan());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const nav = [
    { href: '/', label: t.newPlan, icon: Sparkles },
    { href: '/shopping-list', label: t.shoppingList, icon: ListChecks },
    { href: '/recipes', label: t.recipes, icon: BookOpen },
    { href: '/guide', label: t.guide, icon: CircleHelp },
  ];

  return (
    <div className="app-grain min-h-[100dvh] bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col bg-sidebar px-5 py-6 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3 px-2">
          <div className="grid size-10 place-items-center rounded-[13px] bg-sidebar-primary text-sidebar-primary-foreground">
            <ShoppingBasket size={21} strokeWidth={2.6} />
          </div>
          <div>
            <p className="font-display text-[23px] leading-none tracking-tight">grocio</p>
            <p className="mt-1 font-mono-custom text-[9px] uppercase tracking-[.18em] text-sidebar-foreground/55">eat smarter</p>
          </div>
        </div>

        <div className="mt-12 px-2">
          <p className="font-mono-custom text-[10px] uppercase tracking-[.18em] text-sidebar-foreground/40">{t.yourKitchen}</p>
          <nav className="mt-4 space-y-1">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} data-testid={`link-nav-${label.toLowerCase().replaceAll(' ', '-')}`} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold transition-all duration-200 ${location === href ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-sidebar-foreground/60 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground'}`}>
                <Icon size={17} strokeWidth={location === href ? 2.4 : 1.8} />
                <span>{label}</span>
                {href !== '/' && plan && <span className="ml-auto size-1.5 rounded-full bg-sidebar-primary" />}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-auto rounded-2xl border border-sidebar-border bg-sidebar-accent/70 p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono-custom text-[10px] uppercase tracking-[.13em] text-sidebar-foreground/45">{t.tip}</span>
            <CircleHelp size={14} className="text-sidebar-primary" />
          </div>
          <p className="mt-3 text-[12px] leading-5 text-sidebar-foreground/72">{t.tipText}</p>
        </div>
        <div className="mt-5 flex items-center gap-2 px-2 text-[11px] text-sidebar-foreground/35"><div className="size-2 rounded-full bg-sidebar-primary" /> {t.planningInPolish}</div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-border/70 bg-background/92 px-5 backdrop-blur-md sm:px-8 lg:px-12">
          <button onClick={() => setMobileMenu(!mobileMenu)} data-testid="button-mobile-menu" className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"><Menu size={20} /></button>
          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex"><span className="size-1.5 rounded-full bg-primary" /> <span>{t.planning}</span></div>
          <div className="ml-auto flex items-center gap-3">
            {plan && <div className="hidden items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground sm:flex"><span className="size-1.5 rounded-full bg-accent" /> {t.lastPlan}: {plan.summary.label}</div>}
            <div className="grid size-8 place-items-center rounded-full bg-secondary text-[11px] font-bold text-secondary-foreground">TY</div>
          </div>
        </header>

        {mobileMenu && <div className="fixed inset-0 z-40 bg-sidebar/30 lg:hidden" onClick={() => setMobileMenu(false)}>
          <div className="w-[286px] min-h-full bg-sidebar p-5 text-sidebar-foreground shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground"><ShoppingBasket size={19} /></div><span className="font-display text-2xl">grocio</span></div><button onClick={() => setMobileMenu(false)} data-testid="button-close-mobile-menu"><X size={18} /></button></div>
            <nav className="mt-12 space-y-2">{nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setMobileMenu(false)} data-testid={`link-mobile-${label.toLowerCase().replaceAll(' ', '-')}`} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${location === href ? 'bg-sidebar-accent' : 'text-sidebar-foreground/65'}`}><Icon size={17} />{label}</Link>)}</nav>
          </div>
        </div>}

        <main className="mx-auto max-w-[1320px] px-5 py-8 pb-28 sm:px-8 lg:px-12 lg:py-11">{children}</main>
      </div>

      <nav className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-around rounded-2xl border border-border bg-card/95 p-2 shadow-xl backdrop-blur lg:hidden">
        {nav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} data-testid={`link-bottom-${label.toLowerCase().replaceAll(' ', '-')}`} className={`flex min-w-[82px] flex-col items-center gap-1 rounded-xl px-3 py-2 text-[10px] font-semibold ${location === href ? 'bg-secondary text-primary' : 'text-muted-foreground'}`}><Icon size={17} />{label}</Link>)}
      </nav>
    </div>
  );
}

function SectionKicker({ children }: { children: ReactNode }) {
  return <p className="font-mono-custom text-[10px] font-medium uppercase tracking-[.2em] text-primary">{children}</p>;
}

function preferenceLabel(preference: string, language: Language) {
  return preference === 'normal' ? 'Balanced' : preference === 'vegetarian' ? 'Vegetarian' : preference === 'high-protein' ? 'High-protein' : 'Family';
}

function PlannerPage() {
  const { language, t } = useLanguage();
  const catalogQuery = useGetPlannerCatalog({ query: { queryKey: getGetPlannerCatalogQueryKey() } });
  const generatePlan = useGenerateMealPlan();
  const [, setLocation] = useLocation();
  const [plan, setPlan] = useState<MealPlan | null>(() => readPlan());
  const catalog = catalogQuery.data ?? fallbackCatalog;
  const [form, setForm] = useState<MealPlanInput>({ budget: 240, days: 5, shop: '', people: 2, preference: '', exclusions: [] });
  const [exclusionText, setExclusionText] = useState('');

  useEffect(() => {
    if (catalogQuery.data) {
      setForm((current) => ({ ...current, shop: current.shop || catalogQuery.data.shops[0] || '', preference: current.preference || catalogQuery.data.preferences[0] || '' }));
    }
  }, [catalogQuery.data]);

  const exclusions = form.exclusions;
  const addExclusion = () => {
    const value = exclusionText.trim();
    if (value && !exclusions.includes(value)) setForm({ ...form, exclusions: [...exclusions, value] });
    setExclusionText('');
  };
  const removeExclusion = (value: string) => setForm({ ...form, exclusions: exclusions.filter((item) => item !== value) });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form.shop || !form.preference || form.budget < 1) return;
    generatePlan.mutate({ data: form }, {
      onSuccess: (result) => {
        setPlan(result);
        savePlan(result);
      },
    });
  };

  const updateField = <K extends keyof MealPlanInput>(key: K, value: MealPlanInput[K]) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="space-y-14">
      <section className="grid gap-9 lg:grid-cols-[1.05fr_.95fr] lg:items-end">
        <div className="animate-rise-in max-w-[670px]">
          <SectionKicker>{t.today}</SectionKicker>
          <h1 className="mt-4 font-display text-[clamp(3.1rem,7vw,6.2rem)] leading-[.94] tracking-[-.055em] text-foreground">{t.smartFood}<br /><em className="text-primary">{t.smartBudget}</em></h1>
          <p className="mt-6 max-w-[510px] text-[15px] leading-7 text-muted-foreground">{t.intro}</p>
          <div className="mt-7 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-muted-foreground"><span className="flex items-center gap-2"><Coins size={15} className="text-accent" /> {t.everyZloty}</span><span className="flex items-center gap-2"><Leaf size={15} className="text-primary" /> {t.lessWaste}</span></div>
        </div>
        <div className="relative hidden min-h-[184px] overflow-hidden rounded-[28px] bg-[#e7b762] p-7 lg:block">
          <div className="absolute -right-9 -top-14 size-52 rounded-full border-[22px] border-[#f5d99d]/65" /><div className="absolute -bottom-20 right-16 size-52 rounded-full border-[32px] border-[#d98a4e]/55" />
           <div className="relative z-10 max-w-[280px]"><p className="font-mono-custom text-[10px] uppercase tracking-[.2em] text-[#634a25]">{t.smallRitual}</p><p className="mt-4 font-display text-3xl leading-tight text-[#3e331f]">{t.startsWith}</p></div>
          <div className="absolute bottom-5 right-8 flex size-16 rotate-12 items-center justify-center rounded-[20px] bg-[#3e775c] text-[#f8e6b5] shadow-lg"><span className="font-display text-xl">PLN</span></div>
        </div>
      </section>

      <section className="grid gap-9 xl:grid-cols-[minmax(0,1.04fr)_minmax(390px,.96fr)]">
        <form onSubmit={submit} className="animate-rise-in rounded-[24px] border border-border bg-card p-5 paper-shadow sm:p-8" style={{ animationDelay: '80ms' }}>
           <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-6"><div><SectionKicker>01 / {t.settings}</SectionKicker><h2 className="mt-2 font-display text-2xl">{t.planShopping}</h2></div><div className="rounded-full bg-secondary px-3 py-1 font-mono-custom text-[10px] text-primary">{t.twoMin}</div></div>
          {catalogQuery.isLoading && <div className="mt-6 space-y-4 animate-pulse-soft"><div className="h-12 rounded-xl bg-muted" /><div className="h-12 rounded-xl bg-muted" /></div>}
           {catalogQuery.isError && <div className="mt-6 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"><p className="font-semibold">{t.catalogError}</p><button type="button" onClick={() => catalogQuery.refetch()} data-testid="button-retry-catalog" className="mt-2 flex items-center gap-2 text-xs font-bold underline"><RotateCcw size={13} /> {t.retry}</button></div>}
          <div className="mt-7 space-y-7">
            <div className="grid gap-7 sm:grid-cols-2">
               <label className="block"><span className="flex items-center gap-2 text-xs font-bold text-foreground"><Coins size={15} className="text-accent" /> {t.budget}</span><div className="mt-2 flex items-center border-b-2 border-border focus-within:border-primary"><input type="number" min="1" value={form.budget} onChange={(e) => updateField('budget', Number(e.target.value))} data-testid="input-budget" className="w-full bg-transparent py-2 text-2xl font-bold outline-none" /><span className="font-mono-custom text-sm text-muted-foreground">PLN</span></div><span className="mt-2 block text-[11px] text-muted-foreground">{t.wholePlan}</span></label>
               <label className="block"><span className="flex items-center gap-2 text-xs font-bold text-foreground"><Clock3 size={15} className="text-accent" /> {t.days}</span><div className="mt-2 flex items-center gap-2"><button type="button" onClick={() => updateField('days', Math.max(1, form.days - 1))} data-testid="button-days-minus" className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted"><Minus size={15} /></button><div className="grid h-11 flex-1 place-items-center rounded-xl bg-secondary font-mono-custom text-sm font-medium">{form.days} {form.days === 1 ? t.day : t.daysPlural}</div><button type="button" onClick={() => updateField('days', Math.min(catalog.maxDays, form.days + 1))} data-testid="button-days-plus" className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted"><Plus size={15} /></button></div><span className="mt-2 block text-[11px] text-muted-foreground">{t.max} {catalog.maxDays} {t.daysPlural}</span></label>
            </div>
            <div className="grid gap-7 sm:grid-cols-2">
             <label className="block"><span className="flex items-center gap-2 text-xs font-bold text-foreground"><Store size={15} className="text-primary" /> {t.shop}</span><div className="relative mt-2"><select value={form.shop} onChange={(e) => updateField('shop', e.target.value)} data-testid="select-shop" className="w-full appearance-none rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15">{catalog.shops.map((shop) => <option key={shop} value={shop}>{shop}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3 top-3.5 text-muted-foreground" /></div></label>
             <label className="block"><span className="flex items-center gap-2 text-xs font-bold text-foreground"><Utensils size={15} className="text-primary" /> {t.people}</span><div className="mt-2 flex items-center gap-2"><button type="button" onClick={() => updateField('people', Math.max(1, form.people - 1))} data-testid="button-people-minus" className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted"><Minus size={15} /></button><div className="grid h-11 flex-1 place-items-center rounded-xl bg-secondary font-mono-custom text-sm font-medium">{form.people} {form.people === 1 ? t.person : t.peoplePlural}</div><button type="button" onClick={() => updateField('people', Math.min(12, form.people + 1))} data-testid="button-people-plus" className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-muted"><Plus size={15} /></button></div></label>
            </div>
           <div><span className="flex items-center gap-2 text-xs font-bold text-foreground"><Salad size={15} className="text-primary" /> {t.eatingStyle}</span><div className="mt-3 flex flex-wrap gap-2">{catalog.preferences.map((preference) => <button type="button" key={preference} onClick={() => updateField('preference', preference)} data-testid={`button-preference-${preference.toLowerCase()}`} className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${form.preference === preference ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-muted-foreground hover:border-primary/50'}`}>{preferenceLabel(preference, language)}</button>)}</div></div>
           <div><span className="flex items-center gap-2 text-xs font-bold text-foreground"><X size={15} className="text-accent" /> {t.exclude}</span><div className="mt-2 flex gap-2"><input value={exclusionText} onChange={(e) => setExclusionText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExclusion(); } }} data-testid="input-exclusion" placeholder={t.exclusionPlaceholder} className="min-w-0 flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/15" /><button type="button" onClick={addExclusion} data-testid="button-add-exclusion" className="rounded-xl border border-border px-4 text-xs font-bold text-primary hover:bg-secondary">{t.add}</button></div>{exclusions.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{exclusions.map((item) => <span key={item} className="flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1.5 text-[11px] font-semibold text-accent">{item}<button type="button" onClick={() => removeExclusion(item)} data-testid={`button-remove-exclusion-${item}`}><X size={12} /></button></span>)}</div>}</div>
          </div>
         <button type="submit" disabled={generatePlan.isPending || catalogQuery.isLoading} data-testid="button-generate-plan" className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground shadow-[0_8px_18px_hsl(151_43%_35%_/_0.18)] transition hover:-translate-y-0.5 hover:bg-primary/90 disabled:cursor-wait disabled:opacity-65">{generatePlan.isPending ? <><Loader2 size={18} className="animate-spin" /> {t.generating}</> : <><Sparkles size={18} /> {t.generate} <ArrowRight size={17} /></>}</button>
         {generatePlan.isError && <p data-testid="status-generate-error" className="mt-3 text-center text-xs font-semibold text-destructive">{t.generateError}</p>}
        </form>

        <div className="min-w-0">
          {plan ? <PlanWorkspace plan={plan} onPlanUpdate={(updated) => { setPlan(updated); savePlan(updated); }} /> : <EmptyPlanCard />}
        </div>
      </section>
    </div>
  );
}

function EmptyPlanCard() {
   return <div className="relative flex min-h-[500px] flex-col justify-between overflow-hidden rounded-[24px] border border-dashed border-primary/35 bg-secondary/45 p-7 sm:p-9"><div><SectionKicker>02 / Your plan</SectionKicker><h2 className="mt-3 max-w-[360px] font-display text-4xl leading-[1.03] tracking-tight">Something good will happen here.</h2><p className="mt-4 max-w-[390px] text-sm leading-6 text-muted-foreground">Fill in the settings on the left. Your days will combine smart shopping with food you actually want to eat.</p></div><div className="relative mt-12 flex items-center justify-center"><div className="absolute size-56 rounded-full border border-primary/20" /><div className="absolute size-40 rounded-full border border-primary/15" /><div className="relative grid size-24 place-items-center rounded-[30px] bg-card text-primary shadow-lg"><Salad size={37} strokeWidth={1.4} /></div></div><div className="flex items-center gap-3 border-t border-primary/15 pt-5 text-xs text-muted-foreground"><Sparkles size={15} className="text-accent" /><span>Every plan is tailored to your table.</span></div></div>;
}

function SummaryStrip({ plan }: { plan: MealPlan }) {
  const { t } = useLanguage();
  const summary = plan.summary;
  return <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[
    { label: t.basket, value: money(summary.total), icon: Coins, color: 'text-primary' },
    { label: t.remaining, value: money(summary.remaining), icon: Crown, color: 'text-accent' },
    { label: t.meals, value: String(summary.meals), icon: Utensils, color: 'text-primary' },
    { label: t.products, value: String(summary.products), icon: Store, color: 'text-accent' },
  ].map(({ label, value, icon: Icon, color }) => <div key={label} className="rounded-2xl border border-border bg-card p-4 paper-shadow"><Icon size={15} className={color} /><p className="mt-3 font-mono-custom text-xl font-medium tracking-tight">{value}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-[.08em] text-muted-foreground">{label}</p></div>)}</div>;
}

function MealBlock({ meal }: { meal: PlanMeal }) {
  return <div className="group rounded-xl border border-border/70 bg-background p-4 transition hover:border-primary/35 hover:bg-secondary/30"><div className="flex items-start justify-between gap-3"><div><span className="font-mono-custom text-[9px] uppercase tracking-[.15em] text-accent">{meal.type}</span><h4 className="mt-1 text-sm font-bold">{meal.name}</h4></div><div className="mt-1 size-2 rounded-full bg-primary/50 transition group-hover:scale-125 group-hover:bg-primary" /></div><p className="mt-3 text-[11px] leading-5 text-muted-foreground">{meal.ingredients.join(' · ')}</p></div>;
}

function PlanWorkspace({ plan, onPlanUpdate }: { plan: MealPlan; onPlanUpdate: (plan: MealPlan) => void }) {
  const [, setLocation] = useLocation();
  return <div className="animate-rise-in space-y-5"><div className="flex items-end justify-between gap-4"><div><SectionKicker>02 / Your plan</SectionKicker><h2 data-testid="text-plan-label" className="mt-2 font-display text-4xl leading-none tracking-tight">{plan.summary.label}</h2></div><button onClick={() => setLocation('/shopping-list')} data-testid="button-open-shopping-list" className="hidden items-center gap-2 text-xs font-bold text-primary sm:flex">Shopping list <ArrowRight size={15} /></button></div><SummaryStrip plan={plan} /><div className="space-y-3">{plan.days.slice(0, 4).map((day, index) => <div key={day.day} className="rounded-2xl border border-border bg-card p-5 paper-shadow" style={{ animationDelay: `${index * 60}ms` }}><div className="mb-4 flex items-center justify-between"><h3 className="font-display text-xl">{day.day}</h3><span className="font-mono-custom text-[10px] uppercase tracking-[.12em] text-muted-foreground">{day.meals.length} meals</span></div><div className="grid gap-2 sm:grid-cols-2">{day.meals.map((meal) => <MealBlock key={`${day.day}-${meal.type}-${meal.name}`} meal={meal} />)}</div></div>)}</div>{plan.days.length > 4 && <p className="text-center text-xs text-muted-foreground">+ {plan.days.length - 4} more days in your plan</p>}<div className="rounded-2xl bg-sidebar p-5 text-sidebar-foreground sm:p-6"><div className="flex items-center gap-2"><Sparkles size={16} className="text-sidebar-primary" /><span className="font-mono-custom text-[10px] uppercase tracking-[.15em] text-sidebar-primary">Tune your plan</span></div><p className="mt-3 text-sm leading-6 text-sidebar-foreground/75">In the mood for another version? Explore alternatives for the same budget.</p><div className="mt-4 space-y-2">{plan.alternatives.slice(0, 2).map((alternative) => <div key={alternative.label} className="flex items-center justify-between rounded-xl bg-sidebar-accent px-3 py-3 text-xs"><span className="font-semibold">{alternative.label}</span><span className="font-mono-custom text-sidebar-primary">{money(alternative.total)}</span></div>)}</div></div></div>;
}

function ShoppingListPage() {
  const { t } = useLanguage();
  const [plan, setPlan] = useState<MealPlan | null>(() => readPlan());
  const [filter, setFilter] = useState<string>(t.all);
  const categories = useMemo(() => [t.all, ...new Set((plan?.shoppingList ?? []).map((item) => item.category))], [plan, t.all]);
  const items = (plan?.shoppingList ?? []).filter((item) => filter === t.all || item.category === filter);
  const checkedCount = plan?.shoppingList.filter((item) => item.checked).length ?? 0;
  const toggle = (product: string) => {
    if (!plan) return;
    const updated = { ...plan, shoppingList: plan.shoppingList.map((item) => item.product === product ? { ...item, checked: !item.checked } : item) };
    setPlan(updated);
    savePlan(updated);
  };
  if (!plan) return <EmptyRoute icon={ClipboardList} kicker={t.shoppingList} title={t.shoppingEmptyTitle} description={t.shoppingEmptyText} />;
  return <div className="animate-rise-in space-y-9"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><SectionKicker>Your basket / {plan.request.shop}</SectionKicker><h1 className="mt-3 font-display text-5xl tracking-tight">Shopping list</h1><p className="mt-3 text-sm text-muted-foreground">Checked: <strong className="text-foreground">{checkedCount} of {plan.shoppingList.length}</strong> products</p></div><div className="rounded-2xl bg-primary px-5 py-4 text-primary-foreground"><p className="font-mono-custom text-[10px] uppercase tracking-[.14em] text-primary-foreground/70">total</p><p data-testid="text-shopping-total" className="mt-1 font-display text-3xl">{money(plan.summary.total)}</p></div></div><div className="flex gap-2 overflow-x-auto pb-1">{categories.map((category) => <button key={category} onClick={() => setFilter(category)} data-testid={`button-filter-${category}`} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${filter === category ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:border-primary/50'}`}>{category}</button>)}</div><div className="grid gap-8 lg:grid-cols-[1fr_290px]"><div className="space-y-3">{items.map((item, index) => <ShoppingRow key={item.product} item={item} index={index} onToggle={() => toggle(item.product)} />)}{items.length === 0 && <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No products in this category.</div>}</div><aside className="h-fit rounded-2xl border border-border bg-card p-5 paper-shadow"><SectionKicker>Summary</SectionKicker><div className="mt-5 space-y-4">{[['To buy', `${plan.shoppingList.length - checkedCount} products`], ['Checked', `${checkedCount} products`], ['Plan days', `${plan.request.days} days`]].map(([label, value]) => <div key={label} className="flex items-center justify-between border-b border-border/70 pb-3 text-xs"><span className="text-muted-foreground">{label}</span><strong>{value}</strong></div>)}</div><Link href="/" data-testid="link-edit-plan" className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-bold text-primary transition hover:bg-secondary">Make a new plan <ArrowRight size={14} /></Link></aside></div></div>;
}

function ShoppingRow({ item, index, onToggle }: { item: ShoppingItem; index: number; onToggle: () => void }) {
  return <button onClick={onToggle} data-testid={`button-check-${item.product}`} className={`flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 ${item.checked ? 'border-primary/30 bg-primary/[.035]' : 'border-border'}`}><span className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 transition ${item.checked ? 'border-primary bg-primary text-primary-foreground animate-check-pop' : 'border-border text-transparent'}`}><Check size={15} strokeWidth={3} /></span><span className={`min-w-0 flex-1 ${item.checked ? 'text-muted-foreground line-through' : ''}`}><span className="block text-sm font-bold">{item.product}</span><span className="mt-1 block text-[11px] text-muted-foreground">{item.quantity} · {item.category}</span></span><span className={`font-mono-custom text-xs ${item.checked ? 'text-muted-foreground' : 'text-foreground'}`}>{money(item.price)}</span></button>;
}

function RecipesPage() {
  const { t } = useLanguage();
  const plan = readPlan();
  const [query, setQuery] = useState('');
  const recipes = (plan?.days ?? []).flatMap((day) => day.meals.map((meal) => ({ ...meal, day: day.day })));
  const filtered = recipes.filter((meal) => `${meal.name} ${meal.ingredients.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  if (!plan) return <EmptyRoute icon={BookOpen} kicker={t.recipesLibrary} title={t.recipeEmptyTitle} description={t.recipeEmptyText} />;
  return <div className="animate-rise-in space-y-9"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><SectionKicker>Library / {recipes.length} meals</SectionKicker><h1 className="mt-3 font-display text-5xl tracking-tight">Recipes</h1><p className="mt-3 text-sm text-muted-foreground">Everything in your plan, without searching through scraps of paper.</p></div><div className="relative w-full sm:w-64"><Search size={16} className="absolute left-3 top-3.5 text-muted-foreground" /><input value={query} onChange={(e) => setQuery(e.target.value)} data-testid="input-search-recipes" placeholder="Search recipes..." className="w-full rounded-xl border border-input bg-card py-3 pl-9 pr-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" /></div></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((meal, index) => <RecipeCard key={`${meal.day}-${meal.type}-${meal.name}`} meal={meal} index={index} />)}</div>{filtered.length === 0 && <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">We could not find that meal.</div>}</div>;
}

function GuidePage() {
  const { t } = useLanguage();
  const steps = [
    { number: '01', title: t.step1, text: t.step1Text, icon: Coins },
    { number: '02', title: t.step2, text: t.step2Text, icon: Salad },
    { number: '03', title: t.step3, text: t.step3Text, icon: Sparkles },
    { number: '04', title: t.step4, text: t.step4Text, icon: ShoppingBasket },
  ];
  return <div className="animate-rise-in mx-auto max-w-[920px] space-y-10">
    <div className="max-w-[640px]"><SectionKicker>{t.guideKicker}</SectionKicker><h1 className="mt-3 font-display text-5xl leading-none tracking-tight">{t.guideTitle}</h1><p className="mt-5 text-base leading-7 text-muted-foreground">{t.guideIntro}</p></div>
    <div className="grid gap-4 sm:grid-cols-2">{steps.map(({ number, title, text, icon: Icon }) => <article key={number} className="rounded-2xl border border-border bg-card p-6 paper-shadow"><div className="flex items-center justify-between"><span className="font-mono-custom text-[10px] tracking-[.18em] text-primary">{number}</span><Icon size={20} className="text-accent" /></div><h2 className="mt-8 font-display text-2xl">{title}</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p></article>)}</div>
    <div className="rounded-2xl bg-secondary p-6"><div className="flex items-center gap-2 text-primary"><CircleHelp size={16} /><span className="font-mono-custom text-[10px] font-bold uppercase tracking-[.16em]">{t.priceNote}</span></div></div>
  </div>;
}

function RecipeCard({ meal, index }: { meal: PlanMeal & { day: string }; index: number }) {
  const tones = ['bg-[#e8c276]', 'bg-[#9cb99a]', 'bg-[#df9872]', 'bg-[#bdc8dd]'];
  return <article className="group overflow-hidden rounded-2xl border border-border bg-card paper-shadow transition duration-300 hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${index * 40}ms` }}><div className={`relative flex h-28 items-end overflow-hidden p-4 ${tones[index % tones.length]}`}><div className="absolute -right-4 -top-10 size-32 rounded-full border-[16px] border-white/20 transition duration-500 group-hover:scale-110" /><span className="relative rounded-full bg-card/75 px-2.5 py-1 font-mono-custom text-[9px] uppercase tracking-[.12em] text-foreground">{meal.day}</span></div><div className="p-5"><span className="font-mono-custom text-[9px] uppercase tracking-[.15em] text-accent">{meal.type}</span><h2 data-testid={`text-recipe-${index}`} className="mt-1 font-display text-2xl leading-tight">{meal.name}</h2><p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{meal.ingredients.join(' · ')}</p><div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4 text-[11px] font-semibold text-primary"><Leaf size={13} /> uses shared ingredients</div></div></article>;
}

function EmptyRoute({ icon: Icon, kicker, title, description }: { icon: typeof ClipboardList; kicker: string; title: string; description: string }) {
  return <div className="mx-auto flex max-w-[560px] flex-col items-center py-16 text-center"><div className="grid size-20 place-items-center rounded-[26px] bg-secondary text-primary"><Icon size={32} strokeWidth={1.4} /></div><SectionKicker>{kicker}</SectionKicker><h1 className="mt-4 font-display text-5xl leading-none tracking-tight">{title}</h1><p className="mt-5 max-w-[410px] text-sm leading-6 text-muted-foreground">{description}</p><Link href="/" data-testid="link-empty-create-plan" className="mt-8 flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-xs font-bold text-primary-foreground transition hover:-translate-y-0.5">Create a plan <ArrowRight size={15} /></Link></div>;
}

function Router() {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}><AppShell><Switch><Route path="/" component={PlannerPage} /><Route path="/shopping-list" component={ShoppingListPage} /><Route path="/recipes" component={RecipesPage} /><Route path="/guide" component={GuidePage} /><Route component={NotFound} /></Switch></AppShell></ErrorBoundary>;
}

function App() {
  const [language, setLanguage] = useState<Language>('en');
  const changeLanguage = (next: Language) => {
    setLanguage(next);
    window.localStorage.setItem('grocio-language', next);
  };
  return <QueryClientProvider client={queryClient}><TooltipProvider><LanguageContext.Provider value={{ language, setLanguage: changeLanguage }}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><Router /></WouterRouter><Toaster /></LanguageContext.Provider></TooltipProvider></QueryClientProvider>;
}

export default App;