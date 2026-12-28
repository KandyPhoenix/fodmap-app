(() => {















  // ══════════════════════════════════════════







  //  USER RECIPE STORAGE







  // ══════════════════════════════════════════







  function getUserRecipes() {







    try { return JSON.parse(localStorage.getItem('fodmap-user-recipes') || '[]'); }







    catch(e) { return []; }







  }







  function saveUserRecipes(list) {







    try { localStorage.setItem('fodmap-user-recipes', JSON.stringify(list)); }







    catch(e) {}







    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();







  }







  // Mediterranean recipes: anything from The Mediterranean Dish, or whose name
  // signals it (Greek, gyro, falafel, hummus, shawarma, orzo, feta, etc.).
  const MED_RE = /\b(mediterranean|greek|gyro|souvlaki|spanakopita|falafel|hummus|tzatziki|shawarma|shirazi|balela|gemista|za.?atar|harissa|tabbouleh|tabouli|shakshuka|kofta|baba ?ganoush|fattoush|moussaka|freekeh|dolma|halloumi|orzo|pita|feta)\b/i;
  function isMediterranean(r) {
    if ((r.source || '').toLowerCase().includes('themediterraneandish.com')) return true;
    return MED_RE.test(r.name || '');
  }

  // Cajun/Creole recipes: by name signal, or from Emeril / Camellia (Louisiana).
  const CAJUN_RE = /\b(cajun|creole|gumbo|jambalaya|etouffee|étouffée|remoulade|andouille|boudin|blackened|dirty rice|po.?boy|muffuletta|maque choux|sauce piquante|crawfish|bayou|new orleans|beignet|red beans)\b/i;
  function isCajun(r) {
    const src = (r.source || '').toLowerCase();
    if (src.includes('emerils.com') || src.includes('camelliabrand.com')) return true;
    return CAJUN_RE.test(r.name || '');
  }

  // Other cuisines, matched on the recipe name.
  const ITALIAN_RE = /\b(italian|tuscan|pasta|spaghetti|lasagna|lasagne|gnocchi|risotto|marinara|alfredo|carbonara|pesto|bolognese|ziti|tortellini|ravioli|minestrone|piccata|scampi|caprese|bruschetta|focaccia|calzone|pizza|fettuccine|penne|linguine|parmigiana|cacio e pepe)\b/i;
  const INDIAN_RE  = /\b(indian|curry|tikka|masala|tandoori|naan|biryani|korma|vindaloo|paneer|dal|daal|samosa|chana|saag|garam|chutney|raita|butter chicken)\b/i;
  const MEXICAN_RE = /\b(mexican|tex.?mex|taco|burrito|enchilada|quesadilla|fajita|nachos|salsa|guacamole|tostada|carnitas|tamale|elote|queso|chimichanga|fideo)\b/i;
  const ASIAN_RE   = /\b(asian|chinese|thai|korean|japanese|vietnamese|stir.?fry|fried rice|lo mein|chow mein|teriyaki|pad thai|ramen|pho|kung pao|general tso|dumpling|spring roll|satay|hoisin|sesame chicken|bibimbap|bulgogi|gochujang|katsu|tempura|sushi)\b/i;

  // Cuisine tags for a recipe, with precedence so a more specific ethnic
  // cuisine wins over the broad "pasta = Italian" rule (and desserts/fusion
  // pasta dishes don't get mistagged).
  function cuisineTagsFor(r) {
    const name = r.name || '';
    const tags = [];
    if (isMediterranean(r)) tags.push('mediterranean');
    if (isCajun(r)) tags.push('cajun');
    const mex = MEXICAN_RE.test(name);
    const asian = ASIAN_RE.test(name);
    if (ITALIAN_RE.test(name) && !mex && !asian && !isCajun(r) && !/chocolate/i.test(name)) tags.push('italian');
    if (INDIAN_RE.test(name) && !asian && !/\b(pasta|linguine|spaghetti|alfredo|fettuccine|penne)\b/i.test(name)) tags.push('indian');
    if (mex) tags.push('mexican');
    if (asian) tags.push('asian');
    return tags;
  }

  // ── 📷 Photos saved on this device ─────────────────────────
  // Everything synced lives in ONE cloud document (about 1 MB at most), so a
  // photo taken or chosen in the recipe form is kept in this device's
  // IndexedDB instead and shows only here. A pasted photo link is stored on
  // the recipe itself and syncs everywhere.
  const devicePhotos = new Map();   // recipe id -> object URL
  function photoDb() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB unavailable'));
      const req = indexedDB.open('fodmap-recipe-photos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('photos');
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }
  function loadDevicePhotos() {
    return photoDb().then(db => new Promise(res => {
      const cur = db.transaction('photos', 'readonly').objectStore('photos').openCursor();
      cur.onsuccess = () => {
        const c = cur.result;
        if (!c) return res(devicePhotos.size);
        if (c.value instanceof Blob) devicePhotos.set(c.key, URL.createObjectURL(c.value));
        c.continue();
      };
      cur.onerror = () => res(devicePhotos.size);
    })).catch(() => 0);
  }
  function setDevicePhoto(id, blob) {
    const old = devicePhotos.get(id);
    if (old) URL.revokeObjectURL(old);
    if (blob) devicePhotos.set(id, URL.createObjectURL(blob)); else devicePhotos.delete(id);
    photoDb().then(db => {
      const st = db.transaction('photos', 'readwrite').objectStore('photos');
      if (blob) st.put(blob, id); else st.delete(id);
    }).catch(() => {});
  }
  // The photo to show for a recipe: this device's photo, else its photo link.
  function recipeImage(r) {
    return (r && (devicePhotos.get(r.id) || r.image)) || '';
  }
  // Phone photos are several MB; keep a 1000px JPEG (typically 100–250 KB).
  async function shrinkPhoto(file, maxSide = 1000, quality = 0.82) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) {
      src = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im); im.onerror = rej;
        im.src = URL.createObjectURL(file);
      });
    }
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * scale)); c.height = Math.max(1, Math.round(h * scale));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('Could not encode photo')), 'image/jpeg', quality));
  }
  loadDevicePhotos().then(n => { if (n) renderRecipeGrid(); });

  // ── Recipes view memory ────────────────────────────────────
  // Category, filter, section, search and how far down the list Recipes was,
  // so a full restart of the app opens it the same way. Stored under
  // fodmapRecipesView, with no "fodmap-" prefix, so each device keeps its
  // own (only "fodmap-" keys sync).
  const RECIPE_VIEW_KEY = 'fodmapRecipesView';
  function recipeGridSig() {
    return JSON.stringify([recipeCategory, recipeFilter, recipeSection, showClips, searchQuery, excludeFoods]);
  }
  function loadRecipeView() {
    try { const v = JSON.parse(localStorage.getItem(RECIPE_VIEW_KEY) || 'null'); return v && typeof v === 'object' ? v : null; }
    catch (e) { return null; }
  }
  function saveRecipeView() {
    if (currentView === 'recipes') recipeViewSearch = searchInput.value;
    const y = currentView === 'recipes' ? window.scrollY : (viewScroll.recipes || 0);
    try {
      localStorage.setItem(RECIPE_VIEW_KEY, JSON.stringify({
        cat: recipeCategory, filter: recipeFilter, section: recipeSection,
        search: recipeViewSearch, y: Math.round(y), rendered: recipeGridState.rendered,
      }));
    } catch (e) {}
  }
  let recipeViewSaveTimer = null;
  function scheduleRecipeViewSave() {
    clearTimeout(recipeViewSaveTimer);
    recipeViewSaveTimer = setTimeout(saveRecipeView, 400);
  }
  window.addEventListener('scroll', () => { if (currentView === 'recipes') scheduleRecipeViewSave(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveRecipeView(); });
  window.addEventListener('pagehide', saveRecipeView);

  // Photos looked up later for older recipes that link to a recipe site
  // (js/recipe-photos.js). A recipe's own image always wins.
  function recipePhoto(id) {
    return (typeof RECIPE_PHOTOS !== 'undefined' && RECIPE_PHOTOS[id]) || null;
  }
  function getBuiltinRecipes() {







    // The low-FODMAP originals get the 'fodmap' tag (searchable, shown as a
    // chip). Everything else (the imported cookbook) is a "family" recipe
    // simply by NOT being FODMAP — no separate tag needed.
    // Only the original low-FODMAP recipe set is auto-tagged 'fodmap'. Kandy's
    // own recipes (KANDY_RECIPES and everything pushed into it) are regular
    // unless she marks them low-FODMAP (the 🍀 checkbox, or a 'fodmap' tag).
    const fodmapSrc = [...RECIPES];
    const ownSrc = (typeof KANDY_RECIPES !== 'undefined') ? KANDY_RECIPES : [];
    const familySrc = (typeof FAMILY_RECIPES !== 'undefined') ? FAMILY_RECIPES : [];

    const fodmap = fodmapSrc.map(r =>
      (r.tags || []).includes('fodmap') ? r : { ...r, tags: [...(r.tags || []), 'fodmap'] }
    );

    // Tag cuisine families (Mediterranean, Cajun, Italian, Indian, Mexican,
    // Asian) so they're searchable and chip-labelled.
    return [...ownSrc, ...fodmap, ...familySrc].map(r => {
      const existing = r.tags || [];
      const add = cuisineTagsFor(r).filter(t => !existing.includes(t));
      const photo = !r.image && recipePhoto(r.id);
      if (!add.length && !photo) return r;
      return { ...r, ...(add.length ? { tags: [...existing, ...add] } : {}), ...(photo ? { image: photo } : {}) };
    });







  }







  function isBuiltinId(id) {







    return getBuiltinRecipes().some(b => b.id === id);







  }







  function hasUserOverride(id) {







    return getUserRecipes().some(r => r.id === id);







  }







  // Every recipe reads the American way: US ingredient names, cups / oz / lb,
  // °F and inches (usRecipe in js/recipe-import.js). The data files keep what
  // each source wrote. Start-up only checks which recipes need it and converts
  // their names; a recipe's ingredients and steps are converted the first time
  // something reads them, and kept until that recipe's text changes.
  const usRecipeCache = new Map();
  function toUSRecipe(r) {
    if (!r || typeof RecipeImport === 'undefined' || !RecipeImport.usMaybe) return r;
    let c = usRecipeCache.get(r.id);
    const sameRefs = c && c.ing === r.ingredients && c.steps === r.steps && c.name === r.name && c.note === r.fodmapNote && c.notes === r.notes;
    // A user's recipe is re-read from storage on every call (new arrays), so
    // compare its text; built-ins keep the same arrays and match by reference.
    const sigOf = x => JSON.stringify([x.name, x.ingredients, x.steps, x.fodmapNote, x.notes]);
    if (c && !sameRefs) {
      if (c.sig === undefined) c.sig = sigOf({ name: c.name, ingredients: c.ing, steps: c.steps, fodmapNote: c.note, notes: c.notes });
      if (sigOf(r) !== c.sig) c = null;
    }
    if (!c) {
      c = { ing: r.ingredients, steps: r.steps, name: r.name, note: r.fodmapNote, notes: r.notes, src: r,
            maybe: RecipeImport.usMaybe(r), usName: RecipeImport.usName(r.name), patch: undefined };
      usRecipeCache.set(r.id, c);
    }
    if (!c.maybe) return r;
    // Already converted: plain copy, no deferred look-ups.
    if (c.patch !== undefined) {
      if (!c.patch) return c.usName === r.name ? r : Object.assign({}, r, { name: c.usName });
      const o = Object.assign({}, r, { name: c.usName });
      ['ingredients', 'steps', 'fodmapNote', 'notes'].forEach(k => { if (r[k] !== undefined) o[k] = c.patch[k]; });
      return o;
    }
    const entry = c;
    const full = () => {
      if (entry.patch === undefined) {
        const u = RecipeImport.usRecipe(entry.src);
        entry.patch = u === entry.src ? null : { ingredients: u.ingredients, steps: u.steps, fodmapNote: u.fodmapNote, notes: u.notes };
      }
      return entry.patch;
    };
    const o = Object.assign({}, r, { name: c.usName });
    ['ingredients', 'steps', 'fodmapNote', 'notes'].forEach(k => {
      if (r[k] === undefined) return;
      Object.defineProperty(o, k, { get() { const p = full(); return p ? p[k] : r[k]; }, enumerable: true, configurable: true });
    });
    return o;
  }
  function getAllRecipes() {
    const builtins   = getBuiltinRecipes();







    const builtinIds = new Set(builtins.map(b => b.id));







    const userList   = getUserRecipes();







    const overrides  = new Map(userList.map(r => [r.id, r]));







    const merged = [];







    // User-created recipes (those that aren't edits of a built-in) stay at the top







    userList.forEach(r => { if (!builtinIds.has(r.id)) merged.push(r); });







    // Built-ins, swapped for the user's edited copy when one exists







    builtins.forEach(b => {
      let ov = overrides.get(b.id);
      if (!ov) { merged.push(b); return; }
      if (ov.image === undefined && b.image) ov = { ...ov, image: b.image };
      // Keep the user's edited copy, but re-apply the original recipe's
      // fodmap/family classification tag. Saved/synced copies were captured
      // before the tag existed, so without this they'd lose it and drop out
      // of the FODMAP (or Family) filter.
      const ovTags = ov.tags || [];
      // Preserve the original's 'fodmap' classification on the edited copy.
      if ((b.tags || []).includes('fodmap') && !ovTags.includes('fodmap') && !ov.fodmapChosen) {
        merged.push({ ...ov, tags: [...ovTags, 'fodmap'] });
      } else {
        merged.push(ov);
      }
    });







    // Drop recipes the user has deleted/hidden (built-ins can't be removed from
    // the data files, so we filter them out here).
    const hidden = getHiddenRecipes();
    return (hidden.length ? merged.filter(r => !hidden.includes(r.id)) : merged).map(toUSRecipe);
  }

  // IDs of recipes the user has deleted (built-in/family recipes are hidden
  // rather than removed). User-created recipes are deleted outright instead.
  function getHiddenRecipes() {
    try { return JSON.parse(localStorage.getItem('fodmap-hidden-recipes') || '[]'); } catch (e) { return []; }
  }
  function hideRecipe(id) {
    const h = getHiddenRecipes();
    if (!h.includes(id)) h.push(id);
    try { localStorage.setItem('fodmap-hidden-recipes', JSON.stringify(h)); } catch (e) {}







  }















  // ══════════════════════════════════════════







  //  STATE







  // ══════════════════════════════════════════







  let currentView = 'planner';

  // Guides-tab state lives up here: restoreLastView() can call
  // renderGuidesView() during boot, before the guides module below runs.
  let guidesTab = 'protein';
  let editingGuideId = null;

  const GUIDE_TYPE_META = {
    article: { emoji: '📄', label: 'Article' },
    note:    { emoji: '📝', label: 'Note' },
    list:    { emoji: '📋', label: 'List' },
    tip:     { emoji: '💡', label: 'Tip' },
  };

  const GUIDE_FODMAP_DOT = { green: '🟢', yellow: '🟡', red: '🔴' };







  let foodCategory = 'all', foodRating = 'all', searchQuery = '';







  let recipeCategory = 'all';







  let recipeFilter = 'all';

  // Ingredients/foods the user wants recipes to be WITHOUT (lowercase terms).
  // Persisted so the list survives page reloads.
  function loadExcludeFoods() {
    try {
      const arr = JSON.parse(localStorage.getItem('fodmap-exclude-foods') || '[]');
      return Array.isArray(arr) ? arr.filter(t => typeof t === 'string') : [];
    } catch (e) { return []; }
  }

  function saveExcludeFoods() {
    try { localStorage.setItem('fodmap-exclude-foods', JSON.stringify(excludeFoods)); } catch (e) {}
  }

  let excludeFoods = loadExcludeFoods();







  let lastRecipeList = [];

  // Observer that drives incremental rendering of the recipe grid (recreated
  // per render so it closes over the current list/sentinel).
  let recipeGridObserver = null;

  // OneNote section the Family view is filtered to ('all' = no section filter),
  // and whether to show the bulk-imported cookbook clips.
  let recipeSection = 'all';
  // OneNote sections in display order. Section tags on recipes get normalized to
  // these via sectionTag() so the dropdown options and the filter always agree
  // (e.g. "holidays/thanksgiving" and "thanksgiving" are one section, stray
  // double-spaces collapse). Anything not listed here is treated as a non-section
  // tag (cuisine, feature) and stays out of the section dropdown.
  const SECTION_TAGS = ['main dishes', 'full meal recipes', 'make agains', 'this week', 'sides', 'breakfast', 'desserts', 'snacks', 'drinks extras', 'thanksgiving', 'christmas', 'quick notes', 'to be filed', 'seasoning msmt tips addons'];
  const SECTION_ALIASES = { 'holidays/thanksgiving': 'thanksgiving', 'holidays/christmas': 'christmas', 'snacks / healthy bites': 'snacks', 'snacks healthy bites': 'snacks', 'drinks / extras': 'drinks extras' };
  const sectionTag = t => { t = (t || '').replace(/\s+/g, ' ').trim(); return SECTION_ALIASES[t] || t; };
  // Pretty label for a section key, e.g. "main dishes" -> "Main Dishes".
  const displaySection = k => (k || '').replace(/\b\w/g, c => c.toUpperCase());
  // The section a recipe belongs to: an explicit .section field wins, otherwise
  // the first of its tags that is a (normalized) section.
  function recipeSectionKey(r) {
    if (r && r.section) return sectionTag(String(r.section).toLowerCase());
    const t = ((r && r.tags) || []).map(sectionTag).find(x => SECTION_TAGS.includes(x));
    return t || '';
  }
  // Every section currently in use — known ones first (in display order), then
  // any custom sections the user has added, alphabetically. Used to build both
  // the filter dropdown and the recipe-form section picker.
  function allSectionsPresent() {
    const present = new Set();
    getAllRecipes().forEach(r => {
      (r.tags || []).forEach(t => { const s = sectionTag(t); if (SECTION_TAGS.includes(s)) present.add(s); });
      const s = recipeSectionKey(r); if (s) present.add(s);
    });
    const known  = SECTION_TAGS.filter(s => present.has(s));
    const custom = [...present].filter(s => !SECTION_TAGS.includes(s)).sort();
    return known.concat(custom);
  }
  // (Re)build the section filter dropdown from the sections in use, keeping the
  // current selection. Called on load and again whenever a recipe is saved so a
  // newly-created section shows up immediately.
  function populateSectionFilter() {
    const sel = document.getElementById('recipe-section');
    if (!sel) return;
    const current = sel.value || 'all';
    sel.innerHTML = '<option value="all">All sections</option>';
    allSectionsPresent().forEach(s => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = displaySection(s);
      sel.appendChild(opt);
    });
    sel.value = [...sel.options].some(o => o.value === current) ? current : 'all';
    recipeSection = sel.value;
  }
  // Re-file a recipe into another section straight from its card. Persists as a
  // user recipe / override (same mechanism as an edit) so it syncs and sticks.
  function moveRecipeToSection(r, sectionKey) {
    sectionKey = (sectionKey || '').trim().toLowerCase();
    const base = getAllRecipes().find(x => x.id === r.id) || r;
    const cur = recipeSectionKey(base);
    const nonSection = (base.tags || []).filter(t => { const s = sectionTag(t); return !SECTION_TAGS.includes(s) && s !== cur; });
    const tags = (sectionKey ? [sectionKey] : []).concat(nonSection);
    const updated = Object.assign({}, base, { tags, section: sectionKey });
    const list = getUserRecipes();
    const idx = list.findIndex(x => x.id === r.id);
    if (idx >= 0) list[idx] = updated; else list.push(updated);
    saveUserRecipes(list);
    populateSectionFilter();
    renderRecipeGrid();
    if (typeof toast === 'function') toast(`Moved to ${sectionKey ? displaySection(sectionKey) : 'no section'}`);
  }

  // Quick section chooser shown from the card's 📁 button.
  function openMoveMenu(r) {
    const cur = recipeSectionKey(r);
    const overlay = document.createElement('div');
    overlay.className = 'move-menu-overlay';
    overlay.innerHTML =
      '<div class="move-menu">' +
        '<div class="move-menu-title">Move “' + (r.name || 'recipe') + '” to…</div>' +
        '<div class="move-menu-list">' +
          allSectionsPresent().map(s => '<button class="move-menu-item' + (s === cur ? ' current' : '') + '" data-sec="' + s + '">' + displaySection(s) + (s === cur ? ' ✓' : '') + '</button>').join('') +
          '<button class="move-menu-item new" data-new="1">➕ New section…</button>' +
        '</div>' +
        '<button class="move-menu-cancel">Cancel</button>' +
      '</div>';
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    overlay.querySelector('.move-menu-cancel').addEventListener('click', close);
    overlay.querySelectorAll('[data-sec]').forEach(b => b.addEventListener('click', () => { moveRecipeToSection(r, b.getAttribute('data-sec')); close(); }));
    overlay.querySelector('[data-new]').addEventListener('click', () => {
      const name = prompt('New section name:');
      close();
      if (name && name.trim()) moveRecipeToSection(r, name.trim().toLowerCase());
    });
  }

  // Default to showing the whole cookbook (clips included) so nothing looks
  // "missing"; only hide them if the user has explicitly turned the toggle off.
  let showClips = (() => { try { const v = localStorage.getItem('fodmap-show-clips'); return v === null ? true : v === '1'; } catch (e) { return true; } })();







  let pickerCategory = 'all', pickerSearch = '';







  let weekOffset = 0;







  // Duplicate recipes that were merged into one copy (Sept 2026). Saved meals and
  // favorites may still hold an old id, so both loaders map it to the copy that stayed.
  const RECIPE_ALIASES = {
    'fam-c-greek-salad-dressing': 'fam-greek-salad-dressing',
    'fam-c-one-skillet-cheesy-chili-mac': 'fam-chili-mac',
    'fam-c-best-white-chicken-chili-recipe---how-to': 'fam-delish-white-chicken-chili',
    'fam-c-air-fryer-greek-chicken-and-veggies': 'fam-air-fryer-greek-chicken',
    'fam-x-goat-cheese-pasta': 'fam-goat-cheese-pasta',
    'fam-c-tuscan-tortellini-recipe-easy-skillet-pr': 'fam-tuscan-tortellini',
    'fam-x-idea-salmon-fillets-garlic-orzo-recipe': 'fam-salmon-garlic-orzo',
    'fam-x-cod-provencal-recipe-the-mediterranean-dish': 'fam-cod-provencal',
    'fam-c-sous-vide-teriyaki-salmon-easy-freezer-m': 'fam-sous-vide-teriyaki-salmon',
    'fam-x-easy-balsamic-chicken-recipe-best-marinade-the-med': 'fam-c-easy-balsamic-chicken-recipe',
    'fam-x-cranberry-orange-cream-scones-step-by-step-photos-': 'fam-c-cranberry-orange-cream-scones---step-by',
    'fam-c-chocolate-chip-pumpkin-pound-cake-with-c': 'fam-c-carlsbad-cravings',
    'fam-x-chocolate-chip-pumpkin-pound-cake-with-cinnamon-pu': 'fam-c-carlsbad-cravings',
    'fam-x-the-ultimate-healthy-blueberry-scones-step-by-step': 'fam-c-the-ultimate-healthy-blueberry-scones',
    'fam-c-crawfish-etouffee---louisianas-best-phot': 'fam-c-print-crawfish-etouffee---louisianas-bes',
    'fam-x-italian-style-chicken-peppers-recipe-taste-of-home': 'fam-c-italian-style-chicken-peppers',
    'fam-x-mediterranean-baked-fish-recipe-with-tomatoes-and-': 'fam-c-mediterranean-baked-fish-recipe-with-tom',
    'fam-x-pumpkin-pie': 'fam-x-easy-pumpkin-pie',
    'fam-mob-aldi-chicken-quinoa-salad': 'fam-mob-chicken-quinoa-salad-lunch',
    'fam-x-chaufa': 'fam-x-chaufa-chicken-fried-rice',
    'fam-x-shrimp-and-sausage-stew-2': 'fam-x-cajun-shrimp-sausage-stew',
    'fam-x-animal-style-smashburger-there-were-good': 'fam-animal-style-smashburger',
    'fam-x-five-stars-chef-john-s-chicken-lazone-recipe': 'fam-chicken-lazone',
    'fam-x-cheeseburger-macaroni-30-minute-thursday-a-video-': 'fam-c-cheeseburger-macaroni-30-minute-thursday',
    'fam-x-sheet-pan-gnocchi-the-mediterranean-dish': 'fam-sheet-pan-gnocchi',
    'fam-x-hard-cooked-eggs-in-the-oven': 'fam-c-hard-cooked-eggs-in-the-oven',
  };
  function resolveRecipeId(id) { return RECIPE_ALIASES[id] || id; }
  let meals = loadMeals();
  // A planner slot holds one main meal and, optionally, side dishes planned with
  // it: meal.sides = [recipe ids]. Swapping the main keeps the sides.
  function slotSides(meal) { return (meal && Array.isArray(meal.sides)) ? meal.sides : []; }
  function setSlotMain(key, main) {
    const sides = slotSides(meals[key]).filter(id => !(main.type === 'recipe' && id === main.id));
    meals[key] = sides.length ? Object.assign({}, main, { sides }) : main;
  }
  function addSlotSide(key, recipeId) {
    const meal = meals[key];
    if (!meal) { meals[key] = { type: 'recipe', id: recipeId }; return; }
    if (meal.type === 'recipe' && meal.id === recipeId) return;
    const sides = slotSides(meal);
    if (!sides.includes(recipeId)) meal.sides = [...sides, recipeId];
  }







  let pendingCell = null;
  // What the recipe list last drew: its filters and how many cards were showing.
  // Declared up here because the list first draws during start-up.
  let recipeGridState = { sig: null, rendered: 0 };
  // Recipes view kept across restarts (see saveRecipeView): the spot to scroll
  // back to on the first draw, and the search typed while on Recipes.
  let pendingRecipeScroll = null;
  let recipeViewSearch = '';
  // Recipe form photo: undefined = this device's photo unchanged, a Blob = new
  // photo to keep on this device, null = remove this device's photo.
  let rfPhotoPending;
  let rfPhotoObjectUrl = null;
  // Set while a recipe opened from Recipes is being added to the planner:
  // { id, name, emoji, isSide, inLibrary, nut }. See startPlacingRecipe.
  let placingRecipe = null;







  let editingRecipeId = null;
  // Set while the Add My Recipe form holds a recipe pulled in from a link or
  // the clipper queue: { source, added, queueRaw } — saved with the recipe,
  // and queueRaw lets the save take that one item back off the queue.
  let importedMeta = null;







  let progressMonthOffset = 0;        // 0 = latest visible month is the current month







  let progress = loadProgress();      // { 'YYYY-MM-DD': true } map of days the plan was followed















  // ══════════════════════════════════════════







  //  DOM







  // ══════════════════════════════════════════







  const searchInput      = document.getElementById('search-input');







  const searchWrap       = document.getElementById('search-wrap');







  const clearBtn         = document.getElementById('clear-btn');







  const modalOverlay     = document.getElementById('modal-overlay');







  const pickerOverlay    = document.getElementById('picker-overlay');







  const shoppingOverlay  = document.getElementById('shopping-overlay');







  const recipeFormOverlay = document.getElementById('recipe-form-overlay');







  const scrollTop        = document.getElementById('scroll-top');















  // ══════════════════════════════════════════







  //  NAVIGATION







  // ══════════════════════════════════════════







  // Each tab keeps its own scroll position: leaving Recipes halfway down and
  // coming back lands in the same spot instead of wherever the last tab was.
  const viewScroll = {};
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {







      const prevView = currentView;
      viewScroll[prevView] = window.scrollY;
      currentView = btn.dataset.view;
      if (placingRecipe && currentView !== 'planner') { placingRecipe = null; renderPlanner(); }

      // Remember the open tab so a page refresh returns here, not the home tab.
      try { localStorage.setItem('fodmap-view', currentView); } catch (e) {}







      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));







      btn.classList.add('active');







      document.getElementById('view-foods').classList.toggle('hidden',   currentView !== 'foods');







      document.getElementById('view-recipes').classList.toggle('hidden', currentView !== 'recipes');







      document.getElementById('view-planner').classList.toggle('hidden', currentView !== 'planner');







      document.getElementById('view-subs').classList.toggle('hidden',    currentView !== 'subs');







      document.getElementById('view-checker').classList.toggle('hidden', currentView !== 'checker');







      document.getElementById('view-snacks').classList.toggle('hidden',  currentView !== 'snacks');







      document.getElementById('view-reminders').classList.toggle('hidden', currentView !== 'reminders');







      document.getElementById('view-diary').classList.toggle('hidden',   currentView !== 'diary');







      document.getElementById('view-reintro').classList.toggle('hidden', currentView !== 'reintro');







      document.getElementById('view-dining').classList.toggle('hidden',  currentView !== 'dining');







      document.getElementById('view-finds').classList.toggle('hidden',   currentView !== 'finds');

      document.getElementById('view-guides').classList.toggle('hidden',  currentView !== 'guides');







      if (currentView === 'subs') renderSubsView();







      if (currentView === 'finds') renderFindsView();







      if (currentView === 'snacks') renderSnacksView();







      if (currentView === 'reminders') renderRemindersView();







      if (currentView === 'diary') renderDiaryView();







      if (currentView === 'reintro') renderReintroView();







      if (currentView === 'dining') renderDiningView();

      if (currentView === 'guides') renderGuidesView();







      if (currentView !== prevView) window.scrollTo(0, viewScroll[currentView] || 0);
      searchInput.placeholder = currentView === 'recipes' ? 'Search recipes…' : currentView === 'subs' ? 'Search substitutions…' : currentView === 'checker' ? 'Search recipes…' : currentView === 'finds' ? 'Search finds…' : currentView === 'snacks' ? 'Search snacks…' : currentView === 'guides' ? 'Search guides, nutrients, my library…' :currentView === 'planner' ? 'Search recipes…' : 'Search foods…';







    });







  });


  // Restore the last-open tab on load so a refresh stays put (not the home tab).
  (function restoreLastView() {
    let saved = null;
    try { saved = localStorage.getItem('fodmap-view'); } catch (e) {}
    // An older sync saved this with quotes ("recipes"); strip them, and never let a bad
    // value stop the rest of the app from loading.
    if (saved) saved = saved.replace(/^"+|"+$/g, '');
    if (saved && saved !== currentView) {
      try {
        const btn = [...document.querySelectorAll('.nav-btn[data-view]')].find(b => b.dataset.view === saved);
        if (btn) btn.click();
      } catch (e) { console.warn('Could not restore the last tab:', e); }
    }
  })();

  // ── Grouped-nav dropdown behaviour (Tools / My Journey) ──
  (function initNavDropdowns() {
    const mainNav = document.getElementById('main-nav');
    if (!mainNav) return;

    function closeDropdowns() {
      mainNav.querySelectorAll('.nav-dropdown.open').forEach(dd => {
        dd.classList.remove('open');
        const t = dd.querySelector('.nav-trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      });
    }

    // Highlight a dropdown's trigger when one of its items is the active view.
    function syncTriggers() {
      mainNav.querySelectorAll('.nav-dropdown').forEach(dd => {
        const t = dd.querySelector('.nav-trigger');
        if (t) t.classList.toggle('active', !!dd.querySelector('.nav-btn.active'));
      });
    }

    mainNav.querySelectorAll('.nav-trigger').forEach(trigger => {
      trigger.addEventListener('click', e => {
        e.stopPropagation();
        const dd = trigger.closest('.nav-dropdown');
        const willOpen = !dd.classList.contains('open');
        closeDropdowns();
        if (willOpen) {
          dd.classList.add('open');
          trigger.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // After any view button is chosen (its own handler runs first), close the
    // menus and refresh which trigger looks active.
    mainNav.addEventListener('click', e => {
      if (e.target.closest('.nav-btn[data-view]')) {
        closeDropdowns();
        syncTriggers();
      }
    });

    // Click outside or Escape closes any open menu.
    document.addEventListener('click', e => {
      if (!e.target.closest('.nav-dropdown')) closeDropdowns();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDropdowns(); });

    syncTriggers();
  })();















  // ══════════════════════════════════════════







  //  SEARCH







  // ══════════════════════════════════════════







  searchInput.addEventListener('input', () => {







    searchQuery = searchInput.value.trim().toLowerCase();

    // Keep the in-tab recipe search box in sync with the header search.
    (function(){ const _rs = document.getElementById('recipe-search'); if (_rs) { _rs.value = searchInput.value; const _rsc = document.getElementById('recipe-search-clear'); if (_rsc) _rsc.classList.toggle('hidden', searchInput.value.length === 0); } })();







    searchWrap.classList.toggle('has-value', searchQuery.length > 0);
    // The planner and the recipe checker have no search list of their own, so
    // typing there opens Recipes with the search applied (the header box keeps
    // focus and keeps typing).
    if ((currentView === 'planner' || currentView === 'checker') && searchQuery) {
      const recipesBtn = document.querySelector('.nav-btn[data-view="recipes"]');
      if (recipesBtn) { recipesBtn.click(); searchInput.focus(); }
    }
    if (currentView === 'foods') renderFoodGrid();







    else if (currentView === 'recipes') renderRecipeGrid();







    else if (currentView === 'subs') renderSubsView();







    else if (currentView === 'finds') renderFindsView();







    else if (currentView === 'snacks') renderSnacksView();

    else if (currentView === 'guides') renderGuidesView();







  });







  clearBtn.addEventListener('click', () => {







    searchInput.value = ''; searchQuery = '';

    (function(){ const _rs = document.getElementById('recipe-search'); if (_rs) { _rs.value = ''; const _rsc = document.getElementById('recipe-search-clear'); if (_rsc) _rsc.classList.add('hidden'); } })();







    searchWrap.classList.remove('has-value');







    searchInput.focus();







    if (currentView === 'foods') renderFoodGrid();







    else if (currentView === 'recipes') renderRecipeGrid();







    else if (currentView === 'subs') renderSubsView();







    else if (currentView === 'finds') renderFindsView();







    else if (currentView === 'snacks') renderSnacksView();

    else if (currentView === 'guides') renderGuidesView();







  });















  // ══════════════════════════════════════════







  //  SCROLL TOP







  // ══════════════════════════════════════════







  window.addEventListener('scroll', () => scrollTop.classList.toggle('visible', window.scrollY > 300));







  scrollTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));















  // ══════════════════════════════════════════







  //  MODAL HELPERS







  // ══════════════════════════════════════════







  function closeAll() {







    [modalOverlay, pickerOverlay, shoppingOverlay, recipeFormOverlay].forEach(el => el.classList.add('hidden'));







    document.body.style.overflow = '';







  }







  function openOverlay(el) {







    el.classList.remove('hidden');







    document.body.style.overflow = 'hidden';







  }







  [modalOverlay, pickerOverlay, shoppingOverlay, recipeFormOverlay].forEach(ov => {





  // ── Sourdough starter reminder ─────────────────────────

  (function checkStarterReminder() {

    const lastFed = localStorage.getItem('starter-last-fed');

    if (!lastFed) return;

    const daysSince = (Date.now() - parseInt(lastFed)) / (1000 * 60 * 60 * 24);

    if (daysSince >= 7) {

      const banner = document.createElement('div');

      banner.id = 'starter-banner';

      banner.style.cssText = 'position:fixed;bottom:80px;left:50%;transform:translateX(-50%);background:#ff7043;color:white;padding:12px 20px;border-radius:12px;font-size:14px;font-weight:600;z-index:9999;display:flex;gap:12px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,0.2);max-width:90vw;';

      banner.innerHTML = '<span>🍞 Time to feed your sourdough starter!</span><button onclick="localStorage.setItem(\'starter-last-fed\', Date.now()); document.getElementById(\'starter-banner\').remove();" style="background:white;color:#ff7043;border:none;border-radius:8px;padding:4px 10px;font-weight:700;cursor:pointer;white-space:nowrap;">Fed it!</button><button onclick="document.getElementById(\'starter-banner\').remove();" style="background:none;border:none;color:white;font-size:18px;cursor:pointer;padding:0 4px;">×</button>';

      document.body.appendChild(banner);

    }

  })();







    ov.addEventListener('click', e => { if (e.target === ov) closeAll(); });







  });







  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });















  // ══════════════════════════════════════════







  //  ①  FOOD GUIDE







  // ══════════════════════════════════════════







  (function initFoodGuide() {







    const catBar = document.getElementById('food-categories');







    CATEGORIES.forEach(cat => {







      const btn = document.createElement('button');







      btn.className = 'cat-btn' + (cat.id === 'all' ? ' active' : '');







      btn.dataset.cat = cat.id;







      btn.innerHTML = `<span class="cat-emoji">${cat.emoji}</span>${cat.label}`;







      btn.addEventListener('click', () => {







        document.querySelectorAll('#food-categories .cat-btn').forEach(b => b.classList.remove('active'));







        btn.classList.add('active');







        foodCategory = cat.id;







        renderFoodGrid();







      });







      catBar.appendChild(btn);







    });







    document.querySelectorAll('.rating-filter').forEach(btn => {







      btn.addEventListener('click', () => {







        document.querySelectorAll('.rating-filter').forEach(b => b.classList.remove('active'));







        btn.classList.add('active');







        foodRating = btn.dataset.rating;







        renderFoodGrid();







      });







    });







    renderFoodGrid();







  })();















  function renderFoodGrid() {







    const grid  = document.getElementById('food-grid');







    const noRes = document.getElementById('food-no-results');







    const count = document.getElementById('food-count');







    const foods = FOODS.filter(f => {







      if (foodCategory !== 'all' && f.category !== foodCategory) return false;







      if (foodRating   !== 'all' && f.rating   !== foodRating)   return false;







      if (searchQuery) return (f.name + ' ' + f.category).toLowerCase().includes(searchQuery);







      return true;







    });







    grid.innerHTML = '';







    if (!foods.length) { noRes.classList.remove('hidden'); count.textContent = ''; return; }







    noRes.classList.add('hidden');







    count.textContent = `${foods.length} food${foods.length !== 1 ? 's' : ''}`;







    foods.forEach(food => {







      const card = document.createElement('div');







      card.className = `food-card rating-${food.rating}`;







      const dots = food.servings.map(s => `<span class="dot ${s.rating}" title="${s.label}: ${s.amount}"></span>`).join('');







      const safe = food.servings.find(s => s.rating === 'green');







      const hint = safe







        ? `<div class="card-serving">✓ ${safe.amount}</div>`







        : food.rating === 'red' ? `<div class="card-serving" style="color:var(--red)">Avoid</div>` : '';







      card.innerHTML = `<div class="card-emoji">${food.emoji}</div><div class="card-name">${food.name}</div><div class="traffic-lights">${dots}</div>${hint}`;







      card.addEventListener('click', () => openFoodModal(food));







      grid.appendChild(card);







    });







  }















  function openFoodModal(food) {







    const cat = CATEGORIES.find(c => c.id === food.category) || {};







    const rows = food.servings.map(s => `<div class="serving-row ${s.rating}"><span class="dot lg ${s.rating}"></span><div class="serving-info"><div class="serving-amount">${s.amount}</div><div class="serving-label">${s.label}</div></div></div>`).join('');







    const fodmapSection = (food.fodmaps && food.fodmaps.length)







      ? `<div class="fodmap-tags">${food.fodmaps.map(k => { const t = FODMAP_TYPES[k]; return t ? `<span class="fodmap-tag" style="background:${t.color}">${t.label}</span>` : ''; }).join('')}</div>`







      : `<div class="no-fodmap">✅ No significant FODMAPs detected</div>`;







    modalOverlay.innerHTML = `







      <div class="modal" role="dialog">







        <button class="modal-close" id="mc1">✕</button>







        <div class="modal-header"><div class="modal-emoji">${food.emoji}</div><div><div class="modal-title">${food.name}</div><div class="cat-badge">${cat.emoji || ''} ${cat.label || ''}</div></div></div>







        <div class="modal-section"><div class="section-title">Serving Sizes</div><div class="serving-rows">${rows}</div></div>







        <div class="modal-section"><div class="section-title">FODMAPs Present</div>${fodmapSection}</div>







        <div class="tip-section"><div class="tip-box"><div class="tip-heading">💡 Tip</div><div class="tip-text">${food.tip}</div></div></div>







        <div class="legend"><div class="legend-item"><span class="dot green"></span> Low FODMAP</div><div class="legend-item"><span class="dot yellow"></span> Moderate</div><div class="legend-item"><span class="dot red"></span> High FODMAP</div></div>







      </div>`;







    document.getElementById('mc1').addEventListener('click', closeAll);



    // Sourdough starter tracker button

    const existingStarterBtn = document.getElementById('starter-fed-btn');

    if (existingStarterBtn) existingStarterBtn.remove();

    if (food.starterReminder) {

      const btn = document.createElement('button');

      btn.id = 'starter-fed-btn';

      const lastFed = localStorage.getItem('starter-last-fed');

      const daysAgo = lastFed ? Math.floor((Date.now() - parseInt(lastFed)) / (1000*60*60*24)) : null;

      btn.textContent = daysAgo === null ? '🌱 Tap here each time you feed your starter' : daysAgo === 0 ? '🌱 Starter fed today!' : `🌱 Last fed ${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago — tap to mark as fed`;

      btn.style.cssText = 'display:block;width:calc(100% - 48px);margin:0 24px 16px;padding:13px;background:#fff3e0;border:2px solid #ff7043;border-radius:10px;color:#e64a19;font-weight:700;font-size:14px;cursor:pointer;text-align:center;';

      btn.onclick = () => {

        localStorage.setItem('starter-last-fed', Date.now());

        btn.textContent = '🌱 Starter fed today!';

        const b = document.getElementById('starter-banner');

        if (b) b.remove();

      };

      const modalBody = document.querySelector('.rmodal-body') || modalOverlay.querySelector('.rmodal');

      if (modalBody) modalBody.appendChild(btn);

    }



    openOverlay(modalOverlay);







  }















  // ══════════════════════════════════════════







  //  ②  RECIPES







  // ══════════════════════════════════════════







  (function initRecipes() {







    const catBar = document.getElementById('recipe-categories');







    RECIPE_CATEGORIES.forEach(cat => {







      const btn = document.createElement('button');







      btn.className = 'cat-btn' + (cat.id === 'all' ? ' active' : '');







      btn.dataset.cat = cat.id;







      btn.innerHTML = `<span class="cat-emoji">${cat.emoji}</span>${cat.label}`;







      btn.addEventListener('click', () => {







        document.querySelectorAll('#recipe-categories .cat-btn').forEach(b => b.classList.remove('active'));







        btn.classList.add('active');







        recipeCategory = cat.id;







        renderRecipeGrid();







      });







      catBar.appendChild(btn);







    });















    document.getElementById('add-recipe-btn').addEventListener('click', () => openRecipeForm(null));







    document.querySelectorAll('#recipe-filters .rfilter').forEach(btn => {



      btn.addEventListener('click', () => {



        document.querySelectorAll('#recipe-filters .rfilter').forEach(b => b.classList.remove('active'));



        btn.classList.add('active');



        recipeFilter = btn.dataset.filter;



        renderRecipeGrid();



      });



    });







    // ── "Without" exclude-foods controls ───────────────────
    const excludeInput = document.getElementById('exclude-input');
    const excludeClear = document.getElementById('exclude-clear');

    function renderExcludeChips() {
      const wrap = document.getElementById('exclude-chips');
      if (!wrap) return;
      wrap.innerHTML = '';
      excludeFoods.forEach(term => {
        const chip = document.createElement('span');
        chip.className = 'exclude-chip';
        const label = document.createElement('span');
        label.textContent = term;
        const x = document.createElement('button');
        x.type = 'button';
        x.setAttribute('aria-label', 'Remove ' + term);
        x.textContent = '✕';
        x.addEventListener('click', () => removeExcludeFood(term));
        chip.appendChild(label);
        chip.appendChild(x);
        wrap.appendChild(chip);
      });
      if (excludeClear) excludeClear.classList.toggle('hidden', excludeFoods.length === 0);
    }

    function addExcludeFoods(raw) {
      // Accept comma-separated entries; ignore blanks and duplicates.
      String(raw).split(',').forEach(part => {
        const term = part.trim().toLowerCase();
        if (term && !excludeFoods.includes(term)) excludeFoods.push(term);
      });
      saveExcludeFoods();
      renderExcludeChips();
      renderRecipeGrid();
    }

    function removeExcludeFood(term) {
      excludeFoods = excludeFoods.filter(t => t !== term);
      saveExcludeFoods();
      renderExcludeChips();
      renderRecipeGrid();
    }

    if (excludeInput) {
      excludeInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          addExcludeFoods(excludeInput.value);
          excludeInput.value = '';
        } else if (e.key === 'Backspace' && excludeInput.value === '' && excludeFoods.length) {
          removeExcludeFood(excludeFoods[excludeFoods.length - 1]);
        }
      });
      // Commit whatever is typed when focus leaves the field.
      excludeInput.addEventListener('blur', () => {
        if (excludeInput.value.trim()) {
          addExcludeFoods(excludeInput.value);
          excludeInput.value = '';
        }
      });
    }

    if (excludeClear) {
      excludeClear.addEventListener('click', () => {
        excludeFoods = [];
        saveExcludeFoods();
        renderExcludeChips();
        renderRecipeGrid();
        if (excludeInput) excludeInput.focus();
      });
    }

    // Restore any persisted exclusions on load.
    renderExcludeChips();

    // ── Section filter + cookbook-clips toggle ─────────────
    const sectionSelect = document.getElementById('recipe-section');
    if (sectionSelect) {
      populateSectionFilter();
      sectionSelect.addEventListener('change', () => {
        recipeSection = sectionSelect.value;
        renderRecipeGrid();
      });
    }

    const clipsToggle = document.getElementById('clips-toggle');
    if (clipsToggle) {
      clipsToggle.checked = showClips;
      clipsToggle.addEventListener('change', () => {
        showClips = clipsToggle.checked;
        try { localStorage.setItem('fodmap-show-clips', showClips ? '1' : '0'); } catch (e) {}
        renderRecipeGrid();
      });
    }

    // ── In-tab recipe search (mirrors the header search box) ──
    // "Search all recipes" in the no-results box: clear the category and filter,
    // keep the search.
    const widerBtn = document.getElementById('recipe-no-results-wider');
    if (widerBtn) {
      widerBtn.addEventListener('click', () => {
        const allCat = document.querySelector('#recipe-categories .cat-btn');
        if (allCat && recipeCategory !== 'all') allCat.click();
        const allFilter = document.querySelector('.rfilter[data-filter="all"]');
        if (allFilter && recipeFilter !== 'all') allFilter.click();
        renderRecipeGrid();
      });
    }
    const recipeSearchInput = document.getElementById('recipe-search');
    const recipeSearchClear = document.getElementById('recipe-search-clear');
    if (recipeSearchInput) {
      recipeSearchInput.addEventListener('input', () => {
        searchQuery = recipeSearchInput.value.trim().toLowerCase();
        if (searchInput) searchInput.value = recipeSearchInput.value;       // keep header in sync
        if (recipeSearchClear) recipeSearchClear.classList.toggle('hidden', recipeSearchInput.value.length === 0);
        renderRecipeGrid();
      });
    }
    if (recipeSearchClear) {
      recipeSearchClear.addEventListener('click', () => {
        recipeSearchInput.value = ''; searchQuery = '';
        if (searchInput) searchInput.value = '';
        recipeSearchClear.classList.add('hidden');
        recipeSearchInput.focus();
        renderRecipeGrid();
      });
    }


    const surpriseBtn = document.getElementById('surprise-recipe-btn');



    if (surpriseBtn) surpriseBtn.addEventListener('click', () => {



      const pool = lastRecipeList.length ? lastRecipeList



        : getAllRecipes().filter(r => r.category === 'lunch' || r.category === 'dinner');



      if (!pool.length) return;



      const pick = pool[Math.floor(Math.random() * pool.length)];



      openRecipeModal(pick);
    });
    // Put Recipes back the way it was left the last time the app was open.
    // Deferred until start-up has finished: searching and some filters (e.g.
    // iron-rich) use data set up further down this file, and touching it
    // during start-up throws and stops the rest of the app from loading.
    const savedRecipeView = loadRecipeView();
    if (savedRecipeView) setTimeout(function restoreRecipeView() {
      const v = savedRecipeView;
      const catBtns = [...document.querySelectorAll('#recipe-categories .cat-btn')];
      const catBtn = catBtns.find(b => b.dataset.cat === v.cat);
      if (catBtn) { catBtns.forEach(b => b.classList.toggle('active', b === catBtn)); recipeCategory = v.cat; }
      const fBtns = [...document.querySelectorAll('#recipe-filters .rfilter')];
      const fBtn = fBtns.find(b => b.dataset.filter === v.filter);
      if (fBtn) { fBtns.forEach(b => b.classList.toggle('active', b === fBtn)); recipeFilter = v.filter; }
      if (sectionSelect && typeof v.section === 'string' && [...sectionSelect.options].some(o => o.value === v.section)) {
        sectionSelect.value = v.section; recipeSection = v.section;
      }
      recipeViewSearch = typeof v.search === 'string' ? v.search : '';
      const onRecipes = currentView === 'recipes';
      if (onRecipes && recipeViewSearch) {
        searchQuery = recipeViewSearch.trim().toLowerCase();
        if (searchInput) searchInput.value = recipeViewSearch;
        if (recipeSearchInput) recipeSearchInput.value = recipeViewSearch;
        if (recipeSearchClear) recipeSearchClear.classList.remove('hidden');
        searchWrap.classList.add('has-value');
      }
      // The saved spot only fits the same list, so skip it when the saved
      // search can't be put back (the app opened on another tab).
      if (!onRecipes && recipeViewSearch) { renderRecipeGrid(); return; }
      recipeGridState = { sig: recipeGridSig(), rendered: Math.max(0, v.rendered | 0) };
      if (onRecipes) pendingRecipeScroll = Math.max(0, v.y | 0);
      else viewScroll.recipes = Math.max(0, v.y | 0);
      renderRecipeGrid();
    }, 0);
    renderRecipeGrid();
  })();







  // ── Recipe favorites + smart filters ──────────────────────



  function getFavorites() {
    let list;
    try { list = JSON.parse(localStorage.getItem('fodmap-favorites') || '[]'); } catch(e) { return []; }
    if (!Array.isArray(list)) return [];
    return [...new Set(list.map(resolveRecipeId))];
  }



  function isFavorite(id) { return getFavorites().includes(id); }



  function toggleFavorite(id) {



    let favs = getFavorites();



    favs = favs.includes(id) ? favs.filter(x => x !== id) : favs.concat(id);



    try { localStorage.setItem('fodmap-favorites', JSON.stringify(favs)); } catch(e) {}



    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();



  }







  // Total minutes from a time like "45 min", "2 hr 15 min" or "1 hour".
  // Hours count — "2 hr 15 min" is 135, not 2. Unknown times sort last.
  function recipeMinutes(r) {
    const s = String(r.time || '').toLowerCase();
    const h = s.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    const m = s.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
    if (h || m) return Math.round((h ? parseFloat(h[1]) * 60 : 0) + (m ? parseInt(m[1], 10) : 0));
    const n = s.match(/\d+/);
    return n ? parseInt(n[0], 10) : 999;
  }



  function recipeMatchesFilter(r, filter) {

    // Side dishes (mashed potatoes, pasta salads, gravy, etc. — tagged by
    // side-dishes.js) appear ONLY under the "Sides" filter, never in meal views.
    const _isSide = (window.SIDE_DISH_IDS && window.SIDE_DISH_IDS.has(r.id)) || (r.tags || []).some(t => String(t).toLowerCase() === 'side');
    if (filter === 'sides') return _isSide;
    // Sides stay out of the meal lists, but a search finds them under any filter,
    // and collections you pick from directly — your favorites, the newest
    // additions and air-fryer recipes — include them.
    if (_isSide && !searchQuery && filter !== 'favorites' && filter !== 'newest' && filter !== 'airfryer') return false;

    if (filter === 'all') return true;



    // "Newest" = recipes with a known added-time: batches we ship with an
    // `added` date, plus anything you create in the app (its id carries the
    // timestamp). renderRecipeGrid() sorts these newest-first.
    if (filter === 'newest') return recipeAddedTime(r) > 0;



    if (filter === 'favorites') return isFavorite(r.id);



    if (filter === 'airfryer') return (typeof AIRFRYER !== 'undefined' && !!AIRFRYER[r.id]);

    if (filter === 'superage') return (r.tags || []).map(t => t.toLowerCase()).includes('super-age');
    if (filter === 'mind') return (r.tags || []).map(t => String(t).toLowerCase()).includes('mind-diet');
    if (filter === 'iron') return isIronRich(r);

    if (filter === 'leanprotein') return (r.tags || []).map(t => t.toLowerCase()).includes('lean-protein');

    // 😌 Easy Meals = dinners everyone in the house will eat (easy-meals.js).
    if (filter === 'easymeals') return (r.tags || []).map(t => String(t).toLowerCase()).includes('easy-meals');



    if (filter === 'quick') return recipeMinutes(r) <= 20;



    const tags = (r.tags || []).map(t => t.toLowerCase());



    // 'fodmap' = the low-FODMAP originals (carry the 'fodmap' tag). 'family' =
    // everything else (the imported cookbook). A recipe is a family recipe
    // simply by not being FODMAP; there is no separate 'family' tag.
    if (filter === 'fodmap') return tags.includes('fodmap');

    if (filter === 'family') return !tags.includes('fodmap');

    if (filter === 'veggie') return tags.includes('vegetarian') || tags.includes('vegan');



    const text = (r.name + ' ' + (r.ingredients || []).map(i => i.item).join(' ')).toLowerCase();



    if (filter === 'chicken') return /\b(chicken|turkey|poultry)\b/.test(text);



    if (filter === 'seafood') return /\b(salmon|tuna|cod|tilapia|shrimp|prawn|fish|seafood|scampi|haddock|crab)\b/.test(text);



    if (filter === 'redmeat') return /\b(beef|steak|pork|lamb|sausage|meatball|meatloaf|carnitas|bolognese|mince)\b/.test(text);



    return true;



  }



  // When a recipe was added, as a timestamp (ms since epoch), or 0 if unknown.
  // Built-in recipes we ship over time carry an `added: 'YYYY-MM-DD'` field;
  // recipes you create in the app get a `user-<ms>` id we can read the time
  // from. Everything older (the original catalogue) returns 0 — it simply
  // doesn't show under the "Newest" filter.
  function recipeAddedTime(r) {
    if (r.added) {
      const t = Date.parse(r.added);
      if (!isNaN(t)) return t;
    }
    if (typeof r.id === 'string') {
      const m = r.id.match(/^user-(\d+)$/);
      if (m) return parseInt(m[1], 10);
    }
    return 0;
  }

  // Searchable text for a recipe: its name plus every ingredient.
  function recipeIngredientText(r) {
    return (r.name + ' ' + (r.ingredients || []).map(i => i.item).join(' ')).toLowerCase();
  }

  // ── Search synonyms ──────────────────────────────────────────────
  // A generic/ambiguous word (e.g. "fish") should surface every recipe
  // that uses a specific member of that group (cod, salmon, tuna…),
  // even when the generic word never appears in the recipe itself.
  // Each key maps to the extra terms that word should also match.
  const SEARCH_SYNONYMS = {
    fish: ['cod', 'salmon', 'tuna', 'sole', 'haddock', 'halibut', 'tilapia',
           'trout', 'snapper', 'bass', 'mackerel', 'sardine', 'anchovy',
           'anchovies', 'plaice', 'pollock', 'pollack', 'flounder', 'herring',
           'whiting', 'barramundi', 'mahi', 'swordfish', 'catfish', 'fishstick',
           'fish stick', 'fish finger', 'fishfinger', 'fish cake', 'fishcake',
           'fillet', 'kingfish', 'perch', 'basa', 'hoki', 'ling', 'roe',
           'smoked salmon', 'lox'],
    seafood: ['fish', 'cod', 'salmon', 'tuna', 'sole', 'haddock', 'halibut',
              'tilapia', 'trout', 'snapper', 'bass', 'mackerel', 'sardine',
              'anchovy', 'anchovies', 'shrimp', 'prawn', 'prawns', 'crab',
              'lobster', 'scallop', 'scallops', 'oyster', 'oysters', 'mussel',
              'mussels', 'clam', 'clams', 'squid', 'calamari', 'octopus',
              'crayfish', 'crawfish', 'fillet'],
    shellfish: ['shrimp', 'prawn', 'prawns', 'crab', 'lobster', 'scallop',
                'scallops', 'oyster', 'oysters', 'mussel', 'mussels', 'clam',
                'clams', 'squid', 'calamari', 'crayfish', 'crawfish'],
    shrimp: ['prawn', 'prawns'],
    prawn: ['shrimp', 'prawns'],
    poultry: ['chicken', 'turkey', 'duck', 'hen'],
    chicken: ['poultry', 'drumstick', 'thigh', 'breast', 'wing'],
    beef: ['steak', 'mince', 'ground beef', 'brisket', 'sirloin', 'rump',
           'chuck', 'ribeye', 'meatball', 'burger', 'patty'],
    pork: ['bacon', 'ham', 'sausage', 'chop', 'prosciutto', 'pancetta',
           'gammon', 'loin'],
    meat: ['beef', 'pork', 'lamb', 'chicken', 'turkey', 'steak', 'mince',
           'bacon', 'ham', 'sausage', 'burger', 'meatball', 'veal', 'venison'],
    cheese: ['cheddar', 'parmesan', 'mozzarella', 'feta', 'brie', 'gouda',
             'halloumi', 'ricotta', 'camembert', 'gruyere', 'swiss', 'colby',
             'pecorino', 'provolone', 'manchego', 'havarti'],
    pasta: ['spaghetti', 'penne', 'macaroni', 'lasagne', 'lasagna', 'fettuccine',
            'linguine', 'noodle', 'noodles', 'rigatoni', 'fusilli', 'ravioli',
            'tagliatelle', 'gnocchi', 'vermicelli', 'ziti', 'orzo'],
    rice: ['basmati', 'jasmine', 'risotto', 'pilaf', 'paella'],
    greens: ['spinach', 'kale', 'lettuce', 'rocket', 'arugula', 'chard',
             'bok choy', 'silverbeet', 'collard'],
    berry: ['strawberry', 'blueberry', 'raspberry', 'blackberry', 'cranberry',
            'strawberries', 'blueberries', 'raspberries', 'blackberries'],
    berries: ['strawberry', 'blueberry', 'raspberry', 'blackberry', 'cranberry',
              'strawberries', 'blueberries', 'raspberries', 'blackberries'],
    nuts: ['almond', 'walnut', 'pecan', 'cashew', 'peanut', 'hazelnut',
           'macadamia', 'pistachio', 'brazil nut', 'pine nut'],
    herb: ['basil', 'parsley', 'coriander', 'cilantro', 'thyme', 'rosemary',
           'oregano', 'sage', 'mint', 'dill', 'chive', 'tarragon'],
    herbs: ['basil', 'parsley', 'coriander', 'cilantro', 'thyme', 'rosemary',
            'oregano', 'sage', 'mint', 'dill', 'chive', 'tarragon']
  };

  // Lowercase, strip accents (crème → creme), "&" → "and", drop apostrophes
  // (shepherd's → shepherds) and turn other punctuation into spaces.
  function normalizeSearchText(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/&/g, ' and ').replace(/['’‘`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // A search word plus its singular forms, so "potatoes" also finds "potato",
  // "berries" finds "berry" and "dishes" finds "dish".
  function searchWordForms(w) {
    const forms = [w];
    if (w.length > 4 && w.endsWith('ies')) forms.push(w.slice(0, -3) + 'y');
    if (w.length > 3 && w.endsWith('es')) forms.push(w.slice(0, -2));
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) forms.push(w.slice(0, -1));
    return forms;
  }
  const SEARCH_FILLER = new Set(['and', 'with', 'the', 'a', 'an', 'of', 'in', 'on', 'or', 'for', 'to']);
  // Searchable text for a recipe: its title, category, tags and every ingredient
  // (amount and name).
  // 🩸 Iron-rich: tagged iron-boost, or built around a strong iron food
  // (red meat, liver, shellfish, sardines, legumes, soy, dark greens, quinoa,
  // pumpkin/hemp seeds). Powers the Iron-rich filter and searching "iron".
  const IRON_RICH_RE = /\b(beef(?! (broth|stock|bouillon))|steak|sirloin|flank|brisket|liver|lamb|venison|bison|mussels?|clams?|oysters?|sardines?|lentils?|tofu|tempeh|chickpeas?|garbanzo|edamame|(black|kidney|pinto|white|navy|cannellini|great northern|lima|refried) beans|spinach|swiss chard|chard|quinoa|pumpkin seeds?|pepitas|hemp seeds?|blackstrap molasses)\b/i;
  const ironRichCache = new Map();
  function isIronRich(r) {
    if (!r) return false;
    if ((r.tags || []).some(t => String(t).toLowerCase() === 'iron-boost')) return true;
    const key = r.id + '|' + (r.ingredients || []).length;
    if (!ironRichCache.has(key)) {
      ironRichCache.set(key, (r.ingredients || []).some(i => IRON_RICH_RE.test(String(i.item || '')) && !/\bbroth\b|\bstock\b/i.test(String(i.item || ''))));
    }
    return ironRichCache.get(key);
  }
  function recipeSearchHaystack(r) {
    return ' ' + normalizeSearchText([r.name, r.category, (r.tags || []).join(' '), isIronRich(r) ? 'iron iron-rich high-iron' : '',
      (r.ingredients || []).map(i => (i.qty || '') + ' ' + (i.item || '')).join(' ')].join(' ')) + ' ';
  }
  // True if a recipe matches a search query. Matches the whole phrase, a synonym
  // ("fish" finds salmon), or — for several words — every word somewhere in the
  // title or ingredients, in any order ("chicken rice" finds "Chicken and Rice"
  // and any recipe with both). Accents, "&" and apostrophes don't matter.
  function recipeMatchesSearch(r, query) {
    const q = normalizeSearchText(query);
    if (!q) return true;
    const haystack = recipeSearchHaystack(r);
    if (haystack.includes(q)) return true;
    const words = q.split(' ').filter(w => w && !SEARCH_FILLER.has(w));
    if (!words.length) return false;
    return words.every(w => {
      const opts = searchWordForms(w);
      (SEARCH_SYNONYMS[w] || []).forEach(s => opts.push(normalizeSearchText(s)));
      return opts.some(o => o && haystack.includes(o));
    });
  }
  // How well a search matches a recipe's title, for ordering results:
  //   0 the exact title
  //   1 titles that START with what you typed ("Rosemary Lamb Chops")
  //   2 titles with a word that starts with it ("Angel's-Style Rosemary Bread")
  //   3 titles containing it anywhere
  //   4 titles holding every word you typed, in any order
  //   5 recipes that only match on ingredients or tags
  // Ties keep their usual order.
  function recipeSearchRank(r, query) {
    const q = normalizeSearchText(query);
    if (!q) return 5;
    const t = normalizeSearchText(r.name);
    if (t === q) return 0;
    if (t.startsWith(q)) return 1;
    if ((' ' + t).includes(' ' + q)) return 2;
    if (t.includes(q)) return 3;
    const words = q.split(' ').filter(w => w && !SEARCH_FILLER.has(w));
    if (words.length && words.every(w => searchWordForms(w).some(o => t.includes(o)))) return 4;
    return 5;
  }

  // True if the recipe contains ANY of the foods the user wants to avoid.
  function recipeHasExcludedFood(r) {
    if (!excludeFoods.length) return false;
    const text = recipeIngredientText(r);
    return excludeFoods.some(term => term && text.includes(term));
  }















  function getRecipeNutrition(id, recipe) {







    const n = (typeof RECIPE_NUTRITION !== 'undefined' && RECIPE_NUTRITION[id]) ? RECIPE_NUTRITION[id] : null;







    const own = (recipe && recipe.nutrition && typeof recipe.nutrition === 'object') ? recipe.nutrition : null;

    const cal = n ? n.cal : (own && own.cal != null ? own.cal : ((typeof RECIPE_CALORIES !== 'undefined' && RECIPE_CALORIES[id]) ? RECIPE_CALORIES[id] : null));







    return {







      cal,







      protein: n ? n.protein : (own && own.protein != null ? own.protein : null),







      fiber:   n ? n.fiber   : (own && own.fiber   != null ? own.fiber   : null),







    };







  }















  // One recipe card, exactly as the Recipes grid shows it (also used on the Diets pages).
  function buildRecipeCard(r) {

    const isUser = r.isCustom === true;







    const card = document.createElement('div');







    // Recipes imported from your OneNote/OneDrive cookbook are the non-FODMAP
    // ones you didn't hand-create in the app — give them their own colour.
    const isFodmap   = (r.tags || []).some(t => (t || '').toLowerCase() === 'fodmap');
    const isCookbook = !isUser && !isFodmap;
    card.className = 'recipe-card' + (isUser ? ' user-recipe' : (isCookbook ? ' cookbook-recipe' : ''));







    const tags = (r.tags || []).map(t => `<span class="recipe-tag">${t}</span>`).join('');







    const nut = getRecipeNutrition(r.id, r);







    const calHtml     = nut.cal     != null ? `<span class="recipe-cal">🔥 ${nut.cal} cal</span>` : '';







    const proteinHtml = nut.protein != null ? `<span class="recipe-nut recipe-protein">💪 ${nut.protein}g protein</span>` : '';







    const fiberHtml   = nut.fiber   != null ? `<span class="recipe-nut recipe-fiber">🌾 ${nut.fiber}g fiber</span>` : '';







    card.innerHTML = `







      <div class="recipe-card-banner${recipeImage(r) ? ' has-img' : ''}">
        ${recipeImage(r) ? `<img class="recipe-card-img" src="${escHtml(recipeImage(r))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('has-img'); this.remove()">` : ''}














        <button class="move-btn" data-move="${r.id}" title="Move to a section" aria-label="Move to a section">📁</button>

        <button class="fav-heart${isFavorite(r.id) ? ' active' : ''}" data-fav="${r.id}" title="Save to favorites" aria-label="Save to favorites">${isFavorite(r.id) ? '❤️' : '🤍'}</button>







        <span class="recipe-card-emoji">${r.emoji || '🍽️'}</span>







        <span class="recipe-difficulty ${r.difficulty || 'easy'}">${r.difficulty || 'easy'}</span>







      </div>







      <div class="recipe-card-body">







        <div class="recipe-name">${r.name}</div>







        <div class="recipe-meta"><span>⏱ ${r.time || '—'}</span><span>👥 Serves ${r.serves || '—'}</span></div>







        <div class="recipe-nutrition">${calHtml}${proteinHtml}${fiberHtml}</div>







        <div class="recipe-tags">${tags}</div>







      </div>`;







    card.addEventListener('click', () => openRecipeModal(r));







    const moveBtn = card.querySelector('.move-btn');



    if (moveBtn) moveBtn.addEventListener('click', e => { e.stopPropagation(); openMoveMenu(r); });



    const heart = card.querySelector('.fav-heart');







    if (heart) heart.addEventListener('click', e => {



      e.stopPropagation();



      toggleFavorite(r.id);



      const on = isFavorite(r.id);



      heart.classList.toggle('active', on);



      heart.textContent = on ? '❤️' : '🤍';



      if (recipeFilter === 'favorites' && !on) renderRecipeGrid();



    });







    return card;
  }
  // Redraws with the same search and filters (coming back to the app, a sync,
  // a favorite) keep as many cards as were showing and the scroll position, so
  // the list doesn't jump back to the top. A new search or filter starts fresh.
  function renderRecipeGrid() {
    const grid  = document.getElementById('recipe-grid');







    const noRes = document.getElementById('recipe-no-results');







    const count = document.getElementById('recipe-count');







    const all = getAllRecipes();







    const list = all.filter(r => {







      if (recipeCategory !== 'all' && r.category !== recipeCategory) return false;














      if (!recipeMatchesFilter(r, recipeFilter)) return false;



      if (!showClips && r.isClip === true && !searchQuery) return false;

      if (recipeSection !== 'all' && recipeSectionKey(r) !== recipeSection && !(r.tags || []).map(sectionTag).includes(recipeSection)) return false;



      if (recipeHasExcludedFood(r)) return false;






      if (searchQuery) return recipeMatchesSearch(r, searchQuery);







      return true;







    });



    // The "Newest" filter shows the most recently added recipes first.
    if (recipeFilter === 'newest') {
      list.sort((a, b) => recipeAddedTime(b) - recipeAddedTime(a));
    }
    // While searching, recipes whose title matches come before ingredient-only matches.
    if (searchQuery) {
      const rank = new Map(list.map(r => [r, recipeSearchRank(r, searchQuery)]));
      list.sort((a, b) => rank.get(a) - rank.get(b));
    }



    lastRecipeList = list;
    const sig = recipeGridSig();
    const sameList = sig === recipeGridState.sig;
    const keepCount = sameList ? recipeGridState.rendered : 0;
    let keepY = (sameList && currentView === 'recipes') ? window.scrollY : null;
    // First draw after a restart: back to where Recipes was left last time.
    if (pendingRecipeScroll != null && currentView === 'recipes') {
      if (sameList) keepY = pendingRecipeScroll;
      pendingRecipeScroll = null;
    }
    scheduleRecipeViewSave();
    recipeGridState = { sig, rendered: 0 };
    grid.innerHTML = '';







    if (!list.length) {
      noRes.classList.remove('hidden'); count.textContent = '';
      // Searching inside a category or filter that hides the match? Offer to widen it.
      const hint = document.getElementById('recipe-no-results-wider');
      if (hint) {
        const narrowed = recipeCategory !== 'all' || recipeFilter !== 'all';
        const elsewhere = (searchQuery && narrowed) ? getAllRecipes().filter(r => recipeMatchesSearch(r, searchQuery)).length : 0;
        hint.classList.toggle('hidden', !elsewhere);
        if (elsewhere) hint.textContent = `Search all recipes (${elsewhere} ${elsewhere === 1 ? 'match' : 'matches'})`;
      }
      return;
    }







    noRes.classList.add('hidden');







    const userCount = getUserRecipes().length;







    count.textContent = `${list.length} recipe${list.length !== 1 ? 's' : ''}${userCount > 0 ? ` (${userCount} mine)` : ''}`;















    // Render cards in batches so a 500+ recipe list doesn't block the page
    // (keeps scrolling and the search box responsive on phones).
    const RENDER_BATCH = 48;
    let rendered = 0;

    if (recipeGridObserver) { recipeGridObserver.disconnect(); recipeGridObserver = null; }

    const sentinel = document.createElement('div');
    sentinel.className = 'recipe-grid-sentinel';
    sentinel.style.cssText = 'grid-column:1/-1;height:1px;';

    function renderCard(r) {
      const card = buildRecipeCard(r);
      grid.appendChild(card);







    }

    function renderMore(atLeast = 0) {
      const end = Math.min(Math.max(rendered + RENDER_BATCH, atLeast), list.length);
      for (let i = rendered; i < end; i++) renderCard(list[i]);
      rendered = end;
      recipeGridState.rendered = rendered;
      if (rendered < list.length) {
        grid.appendChild(sentinel); // keep the sentinel at the end
      } else if (sentinel.parentNode) {
        sentinel.remove();
      }
    }

    renderMore(keepCount);
    if (keepY != null) window.scrollTo(0, keepY);
    if (rendered < list.length) {
      recipeGridObserver = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) renderMore();
      }, { rootMargin: '600px' });
      recipeGridObserver.observe(sentinel);
    }







  }















  function getPortionAlerts(recipe) {







    const allText = (recipe.ingredients || []).map(i => (i.qty + ' ' + i.item).toLowerCase()).join(' ');







    const seen = new Set();







    const found = [];







    for (const watch of (typeof FODMAP_PORTION_WATCH !== 'undefined' ? FODMAP_PORTION_WATCH : [])) {







      if (seen.has(watch.label)) continue;







      if (watch.triggers.some(t => allText.includes(t.toLowerCase()))) {







        seen.add(watch.label);







        found.push(watch);







      }







    }







    return found;







  }















  function getHealthySwaps(recipe) {







    const allText = (recipe.ingredients || []).map(i => (i.qty + ' ' + i.item).toLowerCase()).join(' ');







    const seen = new Set();







    const found = [];







    for (const swap of (typeof HEALTHY_SWAPS !== 'undefined' ? HEALTHY_SWAPS : [])) {







      if (found.length >= 3) break;







      const key = swap.from;







      if (seen.has(key)) continue;







      if (swap.triggers.some(t => allText.includes(t.toLowerCase()))) {







        seen.add(key);







        found.push(swap);







      }







    }







    return found;







  }















  function openRecipeModal(recipe, plannerMealKey) {







    const isUser = recipe.isCustom === true;







    const isUserCreated  = !isBuiltinId(recipe.id);          // a recipe the user made from scratch







    const isEditedBuiltin = !isUserCreated && hasUserOverride(recipe.id); // a built-in the user has edited







    const baseServes = recipe.serves || 2;







    const recipeNut = getRecipeNutrition(recipe.id, recipe);







    const recipeCal = recipeNut.cal;















    function buildIngList(multiplier) {







      return (recipe.ingredients || []).map((ing, i) => {







        if (ing.item === '—') return `<li style="padding:4px 12px;font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">${ing.qty}</li>`;







        // Some imported recipes keep the amount inside the ingredient text ("1 pound chicken") with an
        // empty qty; split it out so the amount shows in its column and scales with servings.
        // The recipe form stores a blank amount as '—', so treat that like empty too — otherwise a
        // home-typed "1 lb crawfish tails" with no amount in its own box never scales.
        const rawQty = String(ing.qty || '').trim();
        const sp = (rawQty && rawQty !== '—' && rawQty !== '-') ? null : splitEmbeddedQty(ing.qty, ing.item);
        const qtyText = sp && sp.qty ? sp.qty : ing.qty;
        const itemText = sp && sp.qty ? sp.item : ing.item;
        let qtyDisplay = convertGrams(qtyText);







        if (multiplier !== 1) {







          qtyDisplay = `<span class="scaled-qty" title="Recipe says ${qtyText}">${convertGrams(scaleQtyText(qtyText, multiplier))}</span>`;







        }







        return `<li class="ingredient-item" data-idx="${i}"><div class="ingredient-check"></div><div class="ingredient-qty">${qtyDisplay}</div><div class="ingredient-name">${itemText}</div></li>`;







      }).join('');







    }















    const ingList = buildIngList(1);







    const stepsList = (recipe.steps || []).map((step, i) => `<li class="step-item" data-step="${i}"><div class="step-num">${i + 1}</div><div class="step-text">${step}</div></li>`).join('');







    const userControls = `







      <div style="padding:0 24px 8px;display:flex;gap:10px">







        <button class="action-btn" style="background:#fff3e0;color:#ff7043;flex:1" id="edit-recipe-btn">✏️ Edit Recipe</button>







        <button class="action-btn danger" id="delete-recipe-btn">🗑 Delete</button>
        ${isEditedBuiltin







          ? '<button class="action-btn" id="reset-recipe-btn" style="background:var(--bg);color:var(--text)">↩️ Reset</button>'







          : ''}







      </div>`;







    const addPlannerBtn = `<div style="padding:0 24px 24px"><button class="action-btn primary" id="add-to-planner-btn" style="width:100%;padding:12px">📅 Add to Meal Planner</button></div>`;







    const bannerClass = isUser ? 'rmodal-banner user-recipe-banner' : 'rmodal-banner';







    const badgeHtml   = isUser ? `<div style="display:inline-block;background:#ff7043;color:white;padding:4px 12px;border-radius:12px;font-size:11px;font-weight:800;letter-spacing:0.5px;margin-bottom:8px">⭐ MY RECIPE</div>` : '';







    // 🍀 Low-FODMAP option: recipes that carry fodmapOption can flip between the
    // standard version and a swapped low-FODMAP one (re-opens the modal).
    const fodmapBase = recipe._fodmapBase || null;
    const fodmapOpt = (fodmapBase || recipe).fodmapOption;
    const fodmapOptionHtml = (fodmapOpt && fodmapOpt.ingredients && fodmapOpt.ingredients.length)
      ? (fodmapBase
          ? `<div class="rmodal-section fodmap-option on"><div class="fodmap-option-row"><div><strong>🍀 Showing the low-FODMAP version</strong><div class="fodmap-option-sub">Ingredients and steps below are swapped.</div></div><button class="action-btn" id="rmodal-fodmap-toggle">↩ Standard recipe</button></div></div>`
          : `<div class="rmodal-section fodmap-option"><div class="fodmap-option-row"><div><strong>🍀 Low-FODMAP option</strong><div class="fodmap-option-sub">${(fodmapOpt.swaps || []).map(s => escHtml(s)).join(' · ')}</div></div><button class="action-btn" id="rmodal-fodmap-toggle">🍀 Low-FODMAP version</button></div></div>`)
      : '';
    const mindNoteHtml = recipe.mindNote
      ? `<div class="rmodal-section"><div class="rmodal-section-title">🧠 MIND Diet Note</div><div class="fodmap-note-box"><div class="fodmap-note-text">${escHtml(recipe.mindNote)}</div></div></div>`
      : '';
    const nordicNoteHtml = recipe.nordicNote
      ? `<div class="rmodal-section"><div class="rmodal-section-title">🌲 Nordic Diet Note</div><div class="fodmap-note-box"><div class="fodmap-note-text">${escHtml(recipe.nordicNote)}</div></div></div>`
      : '';
    const superAgeNoteHtml = recipe.superAgeNote
      ? `<div class="rmodal-section"><div class="rmodal-section-title">✨ Super Age Note</div><div class="fodmap-note-box"><div class="fodmap-note-text">${recipe.superAgeNote}</div></div></div>`
      : '';

    const fodmapNoteHtml = (recipe.fodmapNote || recipe.fodmapnote)







      ? `<div class="rmodal-section"><div class="rmodal-section-title">💡 FODMAP Notes</div><div class="fodmap-note-box"><div class="fodmap-note-text">${recipe.fodmapNote || recipe.fodmapnote}</div></div></div>`







      : '';







    const notesHtml = recipe.notes







      ? `<div class="rmodal-section"><div class="rmodal-section-title">📝 My Notes</div><div class="my-notes-box">${escHtml(recipe.notes).replace(/\n/g, '<br>')}</div></div>`







      : '';







    const afSteps = (typeof AIRFRYER !== 'undefined' && AIRFRYER[recipe.id]) ? AIRFRYER[recipe.id] : null;







    const airfryerHtml = afSteps ? `







      <div class="rmodal-section airfryer-section">







        <div class="rmodal-section-title">🌬️ Air Fryer Method</div>







        <ul class="steps-list">${afSteps.map((s, i) => `<li class="step-item"><div class="step-num">${i + 1}</div><div class="step-text">${escHtml(s)}</div></li>`).join('')}</ul>







        <div class="airfryer-tip">Times vary by model and basket size — check a few minutes early the first time. Cook in batches if the basket is crowded.</div>







      </div>` : '';















    const alerts = getPortionAlerts(recipe);







    const alertsHtml = alerts.length ? `







      <div class="rmodal-section">







        <div class="rmodal-section-title">⚠️ Portion Watch</div>







        <div class="portion-alert-box">







          <div class="portion-alert-intro">This recipe contains moderate-FODMAP ingredients. Stick to these limits per person:</div>







          ${alerts.map(a => `







            <div class="portion-alert-row">







              <span class="portion-alert-label">${escHtml(a.label)}</span>







              <span class="portion-alert-safe">${escHtml(a.safe)}</span>







            </div>`).join('')}







        </div>







      </div>` : '';















    const swaps = getHealthySwaps(recipe);







    const swapsHtml = swaps.length ? `







      <div class="rmodal-section">







        <div class="rmodal-section-title">💚 Healthier Swaps</div>







        <div class="swap-cards">







          ${swaps.map(s => `







            <div class="swap-card">







              <div class="swap-row">







                <span class="swap-from">${escHtml(s.from)}</span>







                <span class="swap-arrow">→</span>







                <span class="swap-to">${s.emoji} ${escHtml(s.to)}</span>







              </div>







              <div class="swap-benefit">${escHtml(s.benefit)}</div>







            </div>`).join('')}







        </div>







      </div>` : '';















    modalOverlay.innerHTML = `







      <div class="recipe-modal" role="dialog">







        <button class="modal-close" id="mc2" style="background:rgba(255,255,255,0.85)">✕</button>







        <div class="${bannerClass}">







          ${badgeHtml}







          <button class="rmodal-fav${isFavorite(recipe.id) ? ' active' : ''}" id="rmodal-fav">${isFavorite(recipe.id) ? '❤️ Favorited' : '🤍 Add to favorites'}</button>







          ${recipeImage(recipe) ? `<img class="rmodal-img" src="${escHtml(recipeImage(recipe))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
          <span class="rmodal-emoji">${recipe.emoji || '🍽️'}</span>







          <div class="rmodal-title">${recipe.name}</div>







          <div class="rmodal-meta">







            <div class="rmodal-meta-item">⏱ ${recipe.time || '—'}</div>







            <div class="rmodal-meta-item">👥 Serves ${recipe.serves || '—'}</div>







            <div class="rmodal-meta-item" style="text-transform:capitalize">📊 ${recipe.difficulty || 'easy'}</div>







          </div>







          ${(recipeNut.cal != null || recipeNut.protein != null || recipeNut.fiber != null) ? `







          <div class="rmodal-nutrition">







            ${recipeNut.cal != null     ? `<div class="rmodal-nut-item"><div class="rmodal-nut-val">${recipeNut.cal}</div><div class="rmodal-nut-label">🔥 calories</div></div>` : ''}







            ${recipeNut.protein != null ? `<div class="rmodal-nut-item"><div class="rmodal-nut-val">${recipeNut.protein}g</div><div class="rmodal-nut-label">💪 protein</div></div>` : ''}







            ${recipeNut.fiber != null   ? `<div class="rmodal-nut-item"><div class="rmodal-nut-val">${recipeNut.fiber}g</div><div class="rmodal-nut-label">🌾 fiber</div></div>` : ''}







          </div>







          <div class="rmodal-nut-note">Per serving · estimated</div>` : `
          <div class="rmodal-nut-missing">
            <button type="button" class="action-btn primary" id="rmodal-estimate-btn">✨ Estimate nutrition from ingredients</button>
            <div class="rmodal-nut-note">No nutrition data yet — the app can calculate it from the recipe</div>
          </div>`}







          <div class="rmodal-tags">${(recipe.tags || []).map(t => `<span class="rmodal-tag">${t}</span>`).join('')}</div>







        </div>







        ${userControls}
        ${fodmapOptionHtml}







        <div class="rmodal-section">







          <div class="rmodal-section-header">







            <div class="rmodal-section-title">🛒 Ingredients</div>







            <div class="serves-scaler">







              <span class="serves-label">Serves:</span>







              <button class="serves-btn" id="serves-down">−</button>







              <span class="serves-count" id="serves-count">${baseServes}</span>







              <button class="serves-btn" id="serves-up">+</button>







            </div>







          </div>







          <div class="serves-note" id="serves-note"></div>







          <ul class="ingredient-list" id="ing-list">${ingList}</ul>







        </div>







        <div class="rmodal-section"><div class="rmodal-section-title">👩‍🍳 Instructions</div><ul class="steps-list">${stepsList}</ul></div>







        ${airfryerHtml}







        ${superAgeNoteHtml}
        ${mindNoteHtml}
        ${nordicNoteHtml}
        ${fodmapNoteHtml}

        ${recipe.source ? `<div class="rmodal-section"><a class="rmodal-source-link" href="${recipe.source}" target="_blank" rel="noopener noreferrer">🔗 View original recipe</a></div>` : ''}







        ${notesHtml}







        ${alertsHtml}







        ${swapsHtml}







        ${addPlannerBtn}







      </div>`;















    document.getElementById('mc2').addEventListener('click', closeAll);
    const fodmapToggle = document.getElementById('rmodal-fodmap-toggle');
    if (fodmapToggle) fodmapToggle.addEventListener('click', () => {
      if (fodmapBase) { openRecipeModal(fodmapBase, plannerMealKey); return; }
      openRecipeModal(Object.assign({}, recipe, {
        ingredients: fodmapOpt.ingredients,
        steps: fodmapOpt.steps && fodmapOpt.steps.length ? fodmapOpt.steps : recipe.steps,
        fodmapNote: 'Low-FODMAP version. Swaps: ' + (fodmapOpt.swaps || []).join('; ') + '.',
        _fodmapBase: recipe,
      }), plannerMealKey);
    });







    const rmodalFav = document.getElementById('rmodal-fav');







    if (rmodalFav) rmodalFav.addEventListener('click', () => {



      toggleFavorite(recipe.id);



      const on = isFavorite(recipe.id);



      rmodalFav.classList.toggle('active', on);



      rmodalFav.textContent = on ? '❤️ Favorited' : '🤍 Add to favorites';



      renderRecipeGrid();



    });







    document.querySelectorAll('.ingredient-item').forEach(li => li.addEventListener('click', () => li.classList.toggle('checked')));







    document.querySelectorAll('.step-item').forEach(li => li.addEventListener('click', () => li.classList.toggle('done')));















    // Serves scaler







    // Opened from a planner slot: start at the servings saved for that meal and save changes back,
    // so the count sticks and the shopping list buys for it.
    const plannedMeal = plannerMealKey ? meals[plannerMealKey] : null;
    let currentServes = baseServes;







    function updateServes(newServes, persist = true) {







      if (newServes < 1 || newServes > 50) return;







      currentServes = newServes;
      if (persist && plannedMeal && meals[plannerMealKey] === plannedMeal) {
        if (currentServes === baseServes) delete plannedMeal.serves; else plannedMeal.serves = currentServes;
        saveMeals(); renderPlanner();
      }







      const multiplier = currentServes / baseServes;







      document.getElementById('serves-count').textContent = currentServes;







      const ingListEl = document.getElementById('ing-list');







      ingListEl.innerHTML = buildIngList(multiplier);







      ingListEl.querySelectorAll('.ingredient-item').forEach(li => li.addEventListener('click', () => li.classList.toggle('checked')));







      const noteEl = document.getElementById('serves-note');







      if (currentServes !== baseServes) {







        noteEl.textContent = `Amounts adjusted for ${currentServes} servings (the original recipe serves ${baseServes}).`;







        noteEl.style.display = 'block';







      } else {







        noteEl.style.display = 'none';







      }







    }







    document.getElementById('serves-down').addEventListener('click', () => updateServes(currentServes - 1));







    document.getElementById('serves-up').addEventListener('click', () => updateServes(currentServes + 1));
    if (plannedMeal && plannedMeal.serves && plannedMeal.serves !== baseServes) updateServes(plannedMeal.serves, false);















    const rmEst = document.getElementById('rmodal-estimate-btn');
    if (rmEst) rmEst.addEventListener('click', () => {
      const res = (typeof estimateRecipeNutrition === 'function') ? estimateRecipeNutrition(recipe) : null;
      if (!res) { alert("Couldn't read enough of this ingredient list to estimate — open ✏️ Edit Recipe and type the numbers instead."); return; }
      const nut = { cal: res.cal, protein: res.protein, fiber: res.fiber };
      const list = getUserRecipes();
      const idx = list.findIndex(r2 => r2.id === recipe.id);
      if (idx >= 0) list[idx] = Object.assign({}, list[idx], { nutrition: nut });
      else list.push(Object.assign({}, recipe, { nutrition: nut }));
      saveUserRecipes(list);
      renderRecipeGrid(); renderPlanner();
      const fresh = getAllRecipes().find(r2 => r2.id === recipe.id);
      if (fresh) openRecipeModal(fresh);
      if (res.unmatched.length) setTimeout(() => alert(`Estimated from ${res.handled} of ${res.total} ingredients. Couldn't read: ${res.unmatched.join(', ')} — tap ✏️ Edit Recipe to fine-tune.`), 80);
    });

    // Carries this recipe to the planner, where every slot's + drops it straight in.
    document.getElementById('add-to-planner-btn').addEventListener('click', () => {
      closeAll();
      startPlacingRecipe(recipe);
    });







    document.getElementById('edit-recipe-btn').addEventListener('click', () => { closeAll(); openRecipeForm(recipe); });







    const _delBtn = document.getElementById('delete-recipe-btn');
    if (_delBtn) {
      _delBtn.addEventListener('click', () => {
        if (isUserCreated) { deleteUserRecipe(recipe.id, recipe.name); return; }
        // Built-in / cookbook recipes can't be removed from the data files, so
        // hide them for this user instead.
        if (confirm(`Remove "${recipe.name}" from your recipes?`)) {
          hideRecipe(recipe.id);
          renderRecipeGrid();
          closeAll();
        }
      });
    }

    if (isEditedBuiltin) {
      const _resetBtn = document.getElementById('reset-recipe-btn');
      if (_resetBtn) _resetBtn.addEventListener('click', () => resetBuiltinRecipe(recipe.id, recipe.name));
    }







    openOverlay(modalOverlay);







  }















  // ══════════════════════════════════════════







  //  ②a  RECIPE FORM (Add / Edit)







  // ══════════════════════════════════════════







  let ingredientRows = [];







  let stepRows = [];















  function openRecipeForm(existing) {







    editingRecipeId = existing ? existing.id : null;
    importedMeta = null;
    const importSection = document.getElementById('rf-import-section');
    if (importSection) importSection.classList.toggle('hidden', !!existing);
    const importUrl = document.getElementById('rf-import-url');
    if (importUrl) importUrl.value = '';
    setImportStatus('');
    const importBtn = document.getElementById('rf-import-btn');
    if (importBtn) importBtn.onclick = () => importRecipeFromLink(importUrl ? importUrl.value : '');
    if (importUrl) importUrl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); importRecipeFromLink(importUrl.value); } };
    showPasteBox(false);
    const pasteText = document.getElementById('rf-paste-text');
    if (pasteText) pasteText.value = '';
    const pasteToggle = document.getElementById('rf-paste-toggle');
    if (pasteToggle) pasteToggle.onclick = () => showPasteBox(true, true);
    const pasteBtn = document.getElementById('rf-paste-btn');
    if (pasteBtn) pasteBtn.onclick = () => importRecipeFromText(pasteText ? pasteText.value : '', importUrl ? importUrl.value : '',
      importedMeta && importedMeta.queueRaw ? { queueRaw: importedMeta.queueRaw } : null);







    const isEdit = !!existing;







    document.getElementById('form-modal-title').textContent = isEdit ? '✏️ Edit Recipe' : '✏️ Add My Recipe';















    // Populate fields







    document.getElementById('rf-emoji').value      = existing ? (existing.emoji || '') : '';







    document.getElementById('rf-name').value       = existing ? existing.name : '';
    rfPhotoPending = undefined;
    document.getElementById('rf-image').value = existing ? (existing.image || '') : '';
    showRfPhotoPreview(existing ? recipeImage(existing) : '');
    document.getElementById('rf-category').value   = existing ? (existing.category || 'dinner') : 'dinner';







    document.getElementById('rf-time').value       = existing ? (existing.time || '') : '';







    document.getElementById('rf-serves').value     = existing ? (existing.serves || 2) : 2;







    document.getElementById('rf-difficulty').value = existing ? (existing.difficulty || 'easy') : 'easy';







    // Section: shown in its own picker (with existing sections as suggestions),
    // and kept out of the free-text Tags box so it isn't duplicated there.
    const curSection = existing ? recipeSectionKey(existing) : '';
    const sectionInput = document.getElementById('rf-section');
    if (sectionInput) sectionInput.value = curSection ? displaySection(curSection) : '';
    const dl = document.getElementById('rf-section-list');
    if (dl) dl.innerHTML = allSectionsPresent().map(s => `<option value="${displaySection(s)}"></option>`).join('');
    const otherTags = existing ? (existing.tags || []).filter(t => sectionTag(t) !== curSection && !SECTION_TAGS.includes(sectionTag(t))) : [];
    const lowFodmapBox = document.getElementById('rf-lowfodmap');
    if (lowFodmapBox) lowFodmapBox.checked = otherTags.some(t => String(t).toLowerCase() === 'fodmap');
    document.getElementById('rf-tags').value       = otherTags.filter(t => String(t).toLowerCase() !== 'fodmap').join(', ');







    document.getElementById('rf-fodmap-note').value = existing ? (existing.fodmapNote || '') : '';

    const exNut = existing ? getRecipeNutrition(existing.id, existing) : { cal: null, protein: null, fiber: null };
    document.getElementById('rf-cal').value     = exNut.cal != null ? exNut.cal : '';
    document.getElementById('rf-protein').value = exNut.protein != null ? exNut.protein : '';
    document.getElementById('rf-fiber').value   = exNut.fiber != null ? exNut.fiber : '';
    document.getElementById('rf-est-note').textContent = '';







    document.getElementById('rf-notes').value      = existing ? (existing.notes || '') : '';







    document.getElementById('rf-name').classList.remove('error');















    // Ingredients







    ingredientRows = existing







      ? (existing.ingredients || []).filter(i => i.item !== '—').map(i => ({ qty: i.qty, item: i.item }))







      : [{ qty: '', item: '' }];







    renderIngredientRows();















    // Steps







    stepRows = existing







      ? (existing.steps || []).slice()







      : [''];







    renderStepRows();















    // Buttons







    document.getElementById('recipe-form-close').onclick = closeAll;







    document.getElementById('rf-cancel-btn').onclick     = closeAll;







    document.getElementById('rf-save-btn').onclick       = saveRecipeFromForm;

    document.getElementById('rf-estimate-btn').onclick    = () => {
      const temp = {
        ingredients: ingredientRows.filter(r2 => r2.item && r2.item.trim()),
        serves: parseInt(document.getElementById('rf-serves').value, 10) || 2,
      };
      const res = (typeof estimateRecipeNutrition === 'function') ? estimateRecipeNutrition(temp) : null;
      const note = document.getElementById('rf-est-note');
      if (!res) { note.textContent = "Couldn't read enough of the ingredient list to estimate — type the numbers in by hand."; return; }
      document.getElementById('rf-cal').value = res.cal;
      document.getElementById('rf-protein').value = res.protein;
      document.getElementById('rf-fiber').value = res.fiber;
      note.textContent = `Estimated from ${res.handled} of ${res.total} ingredients, per serving (serves ${temp.serves}).` +
        (res.unmatched.length ? ` Couldn't read: ${res.unmatched.join(', ')} — nudge the numbers up if those matter.` : '');
    };















    // Delete (own recipes) vs. Reset to original (edited built-ins) vs. nothing yet







    const delBtn = document.getElementById('rf-delete-btn');







    if (isEdit && !isBuiltinId(existing.id)) {







      delBtn.classList.remove('hidden');







      delBtn.textContent = '🗑 Delete Recipe';







      delBtn.onclick = () => deleteUserRecipe(existing.id, existing.name);







    } else if (isEdit && hasUserOverride(existing.id)) {







      delBtn.classList.remove('hidden');







      delBtn.textContent = '↩️ Reset to Original';







      delBtn.onclick = () => resetBuiltinRecipe(existing.id, existing.name);







    } else {







      delBtn.classList.add('hidden');







    }







    document.getElementById('add-ingredient-btn').onclick = () => {







      ingredientRows.push({ qty: '', item: '' });







      renderIngredientRows();







    };







    document.getElementById('add-step-btn').onclick = () => {







      stepRows.push('');







      renderStepRows();







    };















    openOverlay(recipeFormOverlay);







    document.getElementById('rf-name').focus();







  }















  // ── Import a recipe from a link / the clipper queue ─────────
  //
  // Recipe sites won't let a web page read them directly, so the link goes
  // through the Planner Worker's /recipe route, which returns only the page's
  // structured recipe data. js/recipe-import.js turns that into our shape —
  // the same code the add-recipe skill uses, FODMAP flags included.
  // Items clipped with the 🍳 bookmarklet already carry that data from the
  // page, so they don't need the Worker at all (and work on sites that block it).
  const RECIPE_READER = 'https://planner.phoenixmethod.workers.dev/recipe';
  const CLIP_QUEUE_DOC = 'projects/wellness-tracker-127/databases/(default)/documents/fodmap/inbox';
  const CLIP_QUEUE_KEY = 'AIzaSyAxqkJiZL94gR3W5TBPTRNE5AdLyCDwb2g';

  function setImportStatus(msg, kind) {
    const el = document.getElementById('rf-import-status');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'rf-import-status' + (kind ? ' ' + kind : '');
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Put an imported recipe into the open form for review. Nothing is saved
  // until Save Recipe is pressed.
  function fillFormFromImport(r, meta) {
    if (r.image) {
      document.getElementById('rf-image').value = r.image;
      rfPhotoPending = null;
      showRfPhotoPreview(r.image);
    }
    document.getElementById('rf-emoji').value      = r.emoji || '';
    document.getElementById('rf-name').value       = r.name || '';
    document.getElementById('rf-category').value   = r.category || 'dinner';
    document.getElementById('rf-time').value       = r.time || '';
    document.getElementById('rf-serves').value     = r.serves || 4;
    document.getElementById('rf-difficulty').value = r.difficulty || 'easy';
    document.getElementById('rf-fodmap-note').value = r.fodmapNote || '';
    document.getElementById('rf-name').classList.remove('error');
    ingredientRows = (r.ingredients || []).map(i => ({ qty: i.qty || '', item: i.item || '' }));
    if (!ingredientRows.length) ingredientRows = [{ qty: '', item: '' }];
    renderIngredientRows();
    stepRows = (r.steps || []).slice();
    if (!stepRows.length) stepRows = [''];
    renderStepRows();
    importedMeta = Object.assign({ source: r.source, added: r.added || todayStr() }, meta || {});
    const n = (r.ingredients || []).length, s = (r.steps || []).length;
    setImportStatus(`✓ Imported "${r.name}" — ${n} ingredient${n === 1 ? '' : 's'}, ${s} step${s === 1 ? '' : 's'}. ` +
      'Check it over (especially the FODMAP note), then Save Recipe.', 'ok');
  }

  const IMPORT_FAIL = {
    'bad-url':      "That doesn't look like a web address — paste the full link starting with https://.",
    'blocked':      "That site won't let the app read it. Copy the recipe from the post and paste it in the box below — the app will sort out the ingredients and steps.",
    'no-recipe':    "That page doesn't include recipe data the app can read. Copy the recipe text from the page and paste it in the box below.",
    'fetch-failed': "Couldn't load that page. Check the link, or try again in a minute.",
  };

  async function importRecipeFromLink(raw, meta) {
    const url = String(raw || '').trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(url)) { setImportStatus(IMPORT_FAIL['bad-url'], 'err'); return false; }
    if (typeof RecipeImport === 'undefined') { setImportStatus('The importer did not load — refresh the app and try again.', 'err'); return false; }
    setImportStatus('Reading the recipe…');
    const btn = document.getElementById('rf-import-btn');
    if (btn) btn.disabled = true;
    try {
      const res = await fetch(`${RECIPE_READER}?url=${encodeURIComponent(url)}`);
      const data = await res.json().catch(() => ({}));
      if (!data.ok) {
        setImportStatus(IMPORT_FAIL[data.reason] || IMPORT_FAIL['fetch-failed'], 'err');
        // Remember the link (and any queue entry) so the pasted text keeps its source.
        if (data.reason === 'blocked' || data.reason === 'no-recipe') { importedMeta = Object.assign({}, meta || {}); showPasteBox(true, true); }
        return false;
      }
      fillFormFromImport(RecipeImport.toAppRecipe(data.recipe, url, todayStr()), meta);
      return true;
    } catch (e) {
      setImportStatus("Couldn't reach the recipe reader — check your internet connection and try again.", 'err');
      return false;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // "Paste the recipe text" — for posts the app can't read (Facebook, Instagram…).
  function showPasteBox(open, focus) {
    const box = document.getElementById('rf-paste');
    const toggle = document.getElementById('rf-paste-toggle');
    if (box) box.classList.toggle('hidden', !open);
    if (toggle) toggle.classList.toggle('hidden', !!open);
    if (open && focus) { const t = document.getElementById('rf-paste-text'); if (t) setTimeout(() => t.focus(), 0); }
  }

  function importRecipeFromText(text, url, meta) {
    if (typeof RecipeImport === 'undefined' || !RecipeImport.fromText) { setImportStatus('The importer did not load — refresh the app and try again.', 'err'); return false; }
    if (String(text || '').trim().length < 20) { setImportStatus('Paste the recipe text first — the title, ingredients and steps.', 'err'); return false; }
    const ld = RecipeImport.fromText(text);
    const link = /^https?:\/\//i.test(String(url || '').trim()) ? String(url).trim() : '';
    const r = RecipeImport.toAppRecipe(ld, link, todayStr());
    if (!link) r.source = '';
    fillFormFromImport(r, meta);
    if (!r.ingredients.length && !r.steps.length) {
      setImportStatus("Couldn't find ingredients or steps in that text — fill them in below, or paste the full post.", 'err');
      return false;
    }
    showPasteBox(false);
    return true;
  }

  // Firestore REST value → plain JS (only the shapes the queue uses).
  function fsPlain(v) {
    if (!v) return null;
    if ('stringValue' in v) return v.stringValue;
    if ('mapValue' in v) {
      const o = {}, f = v.mapValue.fields || {};
      Object.keys(f).forEach(k => { o[k] = fsPlain(f[k]); });
      return o;
    }
    return null;
  }

  // Once the Firestore rules are locked, the inbox is readable only by Kandy: send her ID token when signed in.
  async function clipAuthHeaders(extra) {
    const h = Object.assign({}, extra || {});
    const tok = window.FBSignIn ? await FBSignIn.idToken() : null;
    if (tok) h.Authorization = 'Bearer ' + tok;
    return h;
  }
  async function readClipQueue() {
    const r = await fetch(`https://firestore.googleapis.com/v1/${CLIP_QUEUE_DOC}?key=${CLIP_QUEUE_KEY}`, { cache: 'no-store', headers: await clipAuthHeaders() });
    if (r.status === 404) return [];
    if (!r.ok) throw new Error('Firestore returned ' + r.status);
    const d = await r.json();
    const vals = (d.fields && d.fields.queue && d.fields.queue.arrayValue && d.fields.queue.arrayValue.values) || [];
    return vals.map(raw => ({ raw, item: fsPlain(raw) || {} }));
  }

  // Take exactly one item off the queue (never the whole thing — anything
  // clipped meanwhile has to survive).
  async function removeFromClipQueue(raw) {
    return fetch(`https://firestore.googleapis.com/v1/projects/wellness-tracker-127/databases/(default)/documents:commit?key=${CLIP_QUEUE_KEY}`, {
      method: 'POST',
      headers: await clipAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ writes: [{ transform: { document: CLIP_QUEUE_DOC,
        fieldTransforms: [{ fieldPath: 'queue', removeAllFromArray: { values: [raw] } }] } }] }),
    }).catch(e => console.warn('Could not remove the item from the clip queue:', e));
  }

  // index.html?import=<addedAt> — opened from the clipper's "Add to my recipes".
  async function openQueuedImport(addedAt) {
    const recipesTab = document.querySelector('.nav-btn[data-view="recipes"]');
    if (recipesTab) recipesTab.click();
    openRecipeForm(null);
    setImportStatus('Loading the clipped recipe…');
    let entry;
    try {
      entry = (await readClipQueue()).find(e => e.item.addedAt === addedAt);
    } catch (e) {
      setImportStatus("Couldn't read the clip queue — check your connection and try again.", 'err');
      return;
    }
    if (!entry) { setImportStatus('That clip is no longer in the queue — it may already have been added.', 'err'); return; }
    const url = entry.item.url || '';
    const urlBox = document.getElementById('rf-import-url');
    if (urlBox) urlBox.value = url;
    const meta = { queueRaw: entry.raw };
    if (entry.item.recipe && typeof RecipeImport !== 'undefined') {
      try {
        const ld = JSON.parse(entry.item.recipe);
        fillFormFromImport(RecipeImport.toAppRecipe(ld, url, todayStr()), meta);
        return;
      } catch (e) { /* fall through to reading the link */ }
    }
    // Text highlighted on the page and sent with the 🍳 bookmark.
    if (entry.item.text && importRecipeFromText(entry.item.text, url, meta)) return;
    await importRecipeFromLink(url, meta);
  }

  function renderIngredientRows() {







    const el = document.getElementById('rf-ingredients-list');







    el.innerHTML = '';







    ingredientRows.forEach((row, i) => {







      const div = document.createElement('div');







      div.className = 'ingredient-form-row';







      div.innerHTML = `







        <input class="ing-qty" type="text" placeholder="Qty (e.g. 2 tbsp)" value="${escHtml(row.qty)}">







        <input class="ing-item" type="text" placeholder="Ingredient (e.g. olive oil)" value="${escHtml(row.item)}">







        <button class="remove-row-btn" title="Remove">−</button>`;







      div.querySelector('.ing-qty').addEventListener('input',  e => { ingredientRows[i].qty  = e.target.value; });







      div.querySelector('.ing-item').addEventListener('input', e => { ingredientRows[i].item = e.target.value; });







      div.querySelector('.remove-row-btn').addEventListener('click', () => {







        ingredientRows.splice(i, 1);







        renderIngredientRows();







      });







      el.appendChild(div);







    });







  }















  function renderStepRows() {







    const el = document.getElementById('rf-steps-list');







    el.innerHTML = '';







    stepRows.forEach((step, i) => {







      const div = document.createElement('div');







      div.className = 'step-form-row';







      div.innerHTML = `







        <div class="step-form-num">${i + 1}</div>







        <textarea placeholder="Describe this step…">${escHtml(step)}</textarea>







        <button class="remove-row-btn" title="Remove">−</button>`;







      div.querySelector('textarea').addEventListener('input', e => { stepRows[i] = e.target.value; });







      div.querySelector('.remove-row-btn').addEventListener('click', () => {







        stepRows.splice(i, 1);







        renderStepRows();







      });







      el.appendChild(div);







    });







  }















  // ── 📷 Photo field on the recipe form ─────────────────────
  const RF_PHOTO_NOTE = 'A photo link shows on all your devices. A photo you take or choose is saved on this device only.';
  function showRfPhotoPreview(src) {
    const img = document.getElementById('rf-photo-preview');
    const rm = document.getElementById('rf-photo-remove');
    const note = document.getElementById('rf-photo-note');
    if (note) note.textContent = RF_PHOTO_NOTE;
    if (!img) return;
    if (src) { img.src = src; img.classList.remove('hidden'); }
    else { img.removeAttribute('src'); img.classList.add('hidden'); }
    if (rm) rm.classList.toggle('hidden', !src);
  }
  (function initRfPhoto() {
    const link = document.getElementById('rf-image');
    const file = document.getElementById('rf-photo-file');
    const rm = document.getElementById('rf-photo-remove');
    const img = document.getElementById('rf-photo-preview');
    const note = document.getElementById('rf-photo-note');
    if (!link || !file) return;
    link.addEventListener('change', () => {
      const v = link.value.trim();
      // A new link replaces a photo kept on this device.
      if (v) rfPhotoPending = null;
      showRfPhotoPreview(v);
    });
    // A link that doesn't load: say so instead of showing a broken image.
    if (img) img.addEventListener('error', () => {
      if (!img.getAttribute('src')) return;
      img.classList.add('hidden');
      if (note) note.textContent = "That photo link didn't load. Check it, or take or choose a photo instead.";
    });
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      if (note) note.textContent = 'Getting the photo ready…';
      try {
        const blob = await shrinkPhoto(f);
        rfPhotoPending = blob;
        if (rfPhotoObjectUrl) URL.revokeObjectURL(rfPhotoObjectUrl);
        rfPhotoObjectUrl = URL.createObjectURL(blob);
        showRfPhotoPreview(rfPhotoObjectUrl);
      } catch (e) {
        if (note) note.textContent = "Couldn't read that photo. Try a different one.";
      }
    });
    if (rm) rm.addEventListener('click', () => { link.value = ''; rfPhotoPending = null; showRfPhotoPreview(''); });
  })();
  function saveRecipeFromForm() {







    const name = document.getElementById('rf-name').value.trim();







    if (!name) {







      document.getElementById('rf-name').classList.add('error');







      document.getElementById('rf-name').focus();







      return;







    }















    const ingredients = ingredientRows







      .filter(r => r.item.trim())







      .map(r => ({ qty: r.qty.trim() || '—', item: r.item.trim() }));















    const steps = stepRows.filter(s => s.trim());















    const tagRaw = document.getElementById('rf-tags').value;

    // Section comes from its own picker. Strip any section-like tags the user may
    // have typed into Tags, then prepend the chosen section so it's the recipe's
    // one canonical section (also stored as .section for the filter/dropdown).
    const sectionKey = ((document.getElementById('rf-section') || {}).value || '').trim().toLowerCase();
    const otherTags  = tagRaw.split(',').map(t => t.trim()).filter(Boolean)
      .filter(t => sectionTag(t) !== sectionKey && !SECTION_TAGS.includes(sectionTag(t)));
    const lowFodmapEl = document.getElementById('rf-lowfodmap');
    const markLowFodmap = lowFodmapEl ? lowFodmapEl.checked : otherTags.some(t => t.toLowerCase() === 'fodmap');
    const tags   = (sectionKey ? [sectionKey] : []).concat(otherTags.filter(t => t.toLowerCase() !== 'fodmap'));
    if (markLowFodmap) tags.push('fodmap');















    // Start from the existing recipe so any fields the form doesn't cover survive an edit







    const existing = editingRecipeId ? getAllRecipes().find(r => r.id === editingRecipeId) : null;







    const recipe = Object.assign({}, existing || {}, {







      id:         editingRecipeId || 'user-' + Date.now(),







      name,







      emoji:      document.getElementById('rf-emoji').value.trim() || '🍽️',







      category:   document.getElementById('rf-category').value,







      time:       document.getElementById('rf-time').value.trim() || '—',







      serves:     parseInt(document.getElementById('rf-serves').value, 10) || 2,







      difficulty: document.getElementById('rf-difficulty').value,







      tags,
      fodmapChosen: true,

      section:    sectionKey,







      ingredients,







      steps,







      fodmapNote: document.getElementById('rf-fodmap-note').value.trim(),







      notes:      document.getElementById('rf-notes').value.trim(),







      // Keep a built-in looking built-in; only scratch-made recipes get the "My Recipe" badge







      isCustom:   existing ? (existing.isCustom === true) : true,







    });

    const nCal = parseFloat(document.getElementById('rf-cal').value);
    const nPro = parseFloat(document.getElementById('rf-protein').value);
    const nFib = parseFloat(document.getElementById('rf-fiber').value);
    if (nCal > 0 || nPro > 0 || nFib > 0) {
      recipe.nutrition = {
        cal:     nCal > 0 ? Math.round(nCal) : null,
        protein: nPro > 0 ? Math.round(nPro) : null,
        fiber:   nFib > 0 ? Math.round(nFib) : null,
      };
    } else {
      delete recipe.nutrition;
    }















    // A recipe pulled in from a link keeps its link and lands under 🆕 Newest.
    const fromImport = !editingRecipeId && importedMeta;
    if (fromImport) {
      if (importedMeta.source) recipe.source = importedMeta.source;
      recipe.added = importedMeta.added;
    }
    // 📷 The photo link travels with the recipe and syncs. A link cleared on a
    // recipe that had a photo is saved as '' so a looked-up photo doesn't return.
    const photoLink = document.getElementById('rf-image').value.trim();
    if (photoLink) recipe.image = photoLink;
    else if (rfPhotoPending === null || (existing && existing.image)) recipe.image = '';
    else delete recipe.image;
    if (rfPhotoPending instanceof Blob) setDevicePhoto(recipe.id, rfPhotoPending);
    else if (rfPhotoPending === null) setDevicePhoto(recipe.id, null);
    rfPhotoPending = undefined;
    const list = getUserRecipes();
    if (editingRecipeId) {







      const idx = list.findIndex(r => r.id === editingRecipeId);







      if (idx >= 0) list[idx] = recipe; else list.push(recipe);







    } else {







      list.unshift(recipe);

    }

    saveUserRecipes(list);
    if (fromImport && importedMeta.queueRaw) removeFromClipQueue(importedMeta.queueRaw);
    importedMeta = null;

    // A move/add can introduce a brand-new section — refresh the filter so it
    // appears, and keep the view on the recipe's (possibly new) section.
    populateSectionFilter();
    if (sectionKey) {
      const sel = document.getElementById('recipe-section');
      if (sel && [...sel.options].some(o => o.value === sectionKey)) { sel.value = sectionKey; recipeSection = sectionKey; }
    }

    renderRecipeGrid();







    renderPlanner();







    closeAll();







  }















  function deleteUserRecipe(id, name) {







    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setDevicePhoto(id, null);
    const list = getUserRecipes().filter(r => r.id !== id);







    saveUserRecipes(list);







    renderRecipeGrid();







    renderPlanner();







    closeAll();







  }















  // Drop a user's edits to a built-in recipe, restoring the original







  function resetBuiltinRecipe(id, name) {







    if (!confirm(`Reset "${name}" back to the original recipe? Your changes will be removed.`)) return;







    const list = getUserRecipes().filter(r => r.id !== id);







    saveUserRecipes(list);







    renderRecipeGrid();







    renderPlanner();







    closeAll();







  }















  function escHtml(str) {







    return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');







  }















  // ══════════════════════════════════════════







  //  SNACKS (on-the-go low-FODMAP ideas)







  // ══════════════════════════════════════════







  function renderSnacksView() {







    const data = typeof SNACKS !== 'undefined' ? SNACKS : [];







    const q = searchQuery.toLowerCase();







    const el = document.getElementById('snacks-content');







    if (!el) return;







    el.innerHTML = '';







    data.forEach(group => {







      const items = group.items.filter(it =>







        !q || it.name.toLowerCase().includes(q) || it.note.toLowerCase().includes(q));







      if (!items.length) return;







      const section = document.createElement('div');







      section.className = 'snack-group' + (group.id === 'avoid' ? ' snack-group-avoid' : '');







      section.innerHTML = `<div class="snack-group-title">${group.label}</div>` +







        items.map(it => `







          <div class="snack-card">







            <div class="snack-name">${escHtml(it.name)}</div>







            <div class="snack-note">${escHtml(it.note)}</div>







          </div>`).join('');







      el.appendChild(section);







    });







    if (!el.children.length) {







      el.innerHTML = '<div class="no-results"><div class="no-results-icon">🥨</div><p>No snacks match your search.</p></div>';







    }







  }















  // ══════════════════════════════════════════







  //  ③  MEAL PLANNER







  // ══════════════════════════════════════════







  document.getElementById('prev-week').addEventListener('click', () => { weekOffset--; renderPlanner(); });







  document.getElementById('next-week').addEventListener('click', () => { weekOffset++; renderPlanner(); });







  document.getElementById('clear-week-btn').addEventListener('click', () => {







    if (!confirm('Clear all meals for this week?')) return;







    getWeekDays().forEach(d => {







      ['breakfast','lunch','dinner','snack'].forEach(m => delete meals[`${d.key}-${m}`]);







    });







    saveMeals(); renderPlanner();







  });







  document.getElementById('shopping-list-btn').addEventListener('click', openShoppingList);















  // YYYY-MM-DD for a date's LOCAL calendar day. toISOString() gives the UTC day,
  // which in the US is already tomorrow by evening (6 PM in Central time), so
  // planner columns, "today" and reminders used to slip a day every night.
  function localDateKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function getWeekDays() {







    const now = new Date();







    const monday = new Date(now);







    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + weekOffset * 7);







    return Array.from({ length: 7 }, (_, i) => {







      const d = new Date(monday);







      d.setDate(monday.getDate() + i);







      const key = localDateKey(d);







      return { key, label: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()], date: d.getDate(), month: d.getMonth() + 1, isToday: key === localDateKey() };







    });







  }















  const MEAL_TYPES = [







    { id: 'breakfast', label: '☀️ Breakfast' },







    { id: 'lunch',     label: '🥗 Lunch' },







    { id: 'dinner',    label: '🍴 Dinner' },







    { id: 'snack',     label: '🍎 Snack' },







  ];















  // ══════════════════════════════════════════
  //  ③b  DAILY NUTRITION — "what do I still need?"
  //  Every planner day has a day type — 🪑 sedentary (default), 🚴 cycling, or
  //  🏋️ progressive load — and each type has its own daily targets. Day types
  //  live in 'fodmap-day-types', targets in 'fodmap-nutrition-targets', so both
  //  ride the existing fodmap-* Firebase sync and export/import. Defaults are
  //  general guidelines (DGA 2020–2025 / NIH DRIs / sports-nutrition position
  //  stands) — the ⚙️ editor is the source of truth.
  // ══════════════════════════════════════════

  const NUTRIENTS = [
    { id: 'cal',     label: 'Calories', emoji: '🔥', unit: ' cal' },
    { id: 'protein', label: 'Protein',  emoji: '💪', unit: 'g' },
    { id: 'fiber',   label: 'Fiber',    emoji: '🌾', unit: 'g' },
  ];

  // One-tap "protein & fiber, tiny calories" picks for the planner picker.
  // Typical portions, USDA-informed estimates; FODMAP portion notes follow
  // Monash-style guidance (check the Monash app when precision matters).
  const PF_BOOSTERS = [
    { emoji: '🥚', name: 'Egg whites (1/2 cup)', cal: 65, protein: 13, fiber: 0, note: '65 cal · 13g protein — cheapest whole-food protein' },
    { emoji: '🥤', name: 'Whey isolate shake (1 scoop)', cal: 110, protein: 24, fiber: 1, note: '110 cal · 24g protein — isolate is nearly lactose-free' },
    { emoji: '🐟', name: 'Tuna in water (1 can)', cal: 100, protein: 22, fiber: 0, note: '100 cal · 22g protein' },
    { emoji: '🍤', name: 'Shrimp (4 oz)', cal: 120, protein: 23, fiber: 0, note: '120 cal · 23g protein' },
    { emoji: '🐠', name: 'White fish (4 oz)', cal: 110, protein: 23, fiber: 0, note: '110 cal · 23g protein — cod, tilapia, halibut' },
    { emoji: '🥛', name: 'Nonfat Greek yogurt (1 cup)', cal: 130, protein: 22, fiber: 0, note: '130 cal · 22g protein — lactose-free if needed' },
    { emoji: '🧀', name: 'Lactose-free cottage cheese (1 cup)', cal: 180, protein: 25, fiber: 0, note: '180 cal · 25g protein' },
    { emoji: '🍗', name: 'Chicken breast (4 oz)', cal: 190, protein: 35, fiber: 0, note: '190 cal · 35g protein' },
    { emoji: '🌾', name: 'Psyllium husk (1 tbsp in water/yogurt)', cal: 20, protein: 0, fiber: 6, note: '20 cal · 6g fiber — start with 1 tsp, plenty of water' },
    { emoji: '🍜', name: 'Shirataki noodles (1 bag)', cal: 15, protein: 0, fiber: 3, note: '15 cal · 3g fiber — konjac rice/noodle swap' },
    { emoji: '🍓', name: 'Raspberries (3/4 cup)', cal: 50, protein: 1, fiber: 6, note: '50 cal · 6g fiber — low-FODMAP portion' },
    { emoji: '🥝', name: 'Kiwi (2)', cal: 90, protein: 2, fiber: 5, note: '90 cal · 5g fiber — FODMAP-friendly classic' },
    { emoji: '🌱', name: 'Green beans (1 cup)', cal: 45, protein: 2, fiber: 4, note: '45 cal · 4g fiber' },
    { emoji: '🥦', name: 'Broccoli heads (3/4 cup)', cal: 40, protein: 3, fiber: 4, note: '40 cal · 4g fiber — heads stay low-FODMAP at this size' },
    { emoji: '🥣', name: 'Oat bran (2 tbsp, stirred in)', cal: 30, protein: 2, fiber: 2, note: '30 cal · 2g fiber — into oats or yogurt' },
    { emoji: '🍿', name: 'Air-popped popcorn (3 cups)', cal: 95, protein: 3, fiber: 4, note: '95 cal · 4g fiber' },
    { emoji: '🫘', name: 'Canned lentils, rinsed (1/4 cup)', cal: 60, protein: 4, fiber: 3, note: '60 cal · 4g protein · 3g fiber — low-FODMAP portion' },
    { emoji: '🍨', name: 'Greek yogurt + chia + raspberries', cal: 270, protein: 25, fiber: 13, note: '270 cal · 25g protein · 13g fiber' },
    { emoji: '🥤', name: 'Protein berry-spinach smoothie', cal: 200, protein: 27, fiber: 8, note: '200 cal · 27g protein · 8g fiber' },
    { emoji: '🍲', name: 'Shrimp & veg over shirataki', cal: 250, protein: 28, fiber: 7, note: '250 cal · 28g protein · 7g fiber' },
    { emoji: '🍳', name: 'Egg-white veggie scramble', cal: 150, protein: 18, fiber: 3, note: '150 cal · 18g protein · 3g fiber' },
  ];

  const DAY_TYPES = [
    { id: 'sedentary', label: 'Sedentary',        emoji: '🪑', hint: 'Desk day — no workout (default)' },
    { id: 'cycling',   label: 'Cycling',          emoji: '🚴', hint: 'Ride day — extra fuel for the work' },
    { id: 'load',      label: 'Progressive Load', emoji: '🏋️', hint: 'Strength/rehab day — extra protein for recovery' },
  ];

  // Personalized for Kandy (140 lb / 5'9" / 45, sessions < 45 min), at a
  // SLOW FAT-LOSS basis: Mifflin-St Jeor BMR ≈ 1,345 kcal; maintenance ≈
  // 1,615 sedentary / 1,915 ride / 1,790 strength. Each day sits ~150–200
  // under its own maintenance (≈0.3 lb/week on a typical week). Sedentary
  // 1,450 is above BMR and at the bottom of the maintenance error band —
  // fed, but no realistic surplus. Protein rises in a deficit to protect
  // muscle (1.65 / 1.73 / 1.9 g/kg); fiber = NASEM AI.
  const DEFAULT_NUTRITION_TARGETS = {
    sedentary: { cal: 1450, protein: 105, fiber: 25, water: 70 },
    cycling:   { cal: 1750, protein: 110, fiber: 25, water: 85 },
    load:      { cal: 1650, protein: 120, fiber: 25, water: 75 },
  };

  // Generic defaults that shipped before Kandy's stats were baked in. A
  // stored set still exactly matching one of these was never customized —
  // the personalized defaults win over it.
  const SUPERSEDED_TARGETS = [
    { cal: 1800, protein: 100, fiber: 25 },
  ];
  const SUPERSEDED_PROFILE_SETS = [
    { sedentary: { cal: 1800, protein: 100, fiber: 25 }, cycling: { cal: 2200, protein: 110, fiber: 25 }, load: { cal: 2000, protein: 120, fiber: 25 } },
    { sedentary: { cal: 1600, protein: 100, fiber: 25 }, cycling: { cal: 1900, protein: 105, fiber: 25 }, load: { cal: 1800, protein: 115, fiber: 25 } },
  ];

  function sameTargets(a, b) {
    return !!(a && b) && NUTRIENTS.every(n => (a[n.id] || 0) === (b[n.id] || 0));
  }

  function loadNutritionTargets() {
    let t = null;
    try { t = JSON.parse(localStorage.getItem('fodmap-nutrition-targets') || 'null'); } catch(e) {}
    const out = {};
    DAY_TYPES.forEach(dt => { out[dt.id] = Object.assign({}, DEFAULT_NUTRITION_TARGETS[dt.id]); });
    if (t && typeof t === 'object' && !Array.isArray(t)) {
      if (typeof t.cal === 'number' || typeof t.protein === 'number' || typeof t.fiber === 'number') {
        // Old defaults saved without edits → adopt the personalized ones.
        if (SUPERSEDED_TARGETS.some(old => sameTargets(t, old))) return out;
        // Legacy single-profile shape: it becomes the sedentary baseline, and
        // the training days keep the default bumps relative to it.
        const sed = Object.assign(out.sedentary, t);
        out.cycling = { cal: sed.cal > 0 ? sed.cal + 300 : sed.cal, protein: sed.protein > 0 ? sed.protein + 5 : sed.protein, fiber: sed.fiber, water: DEFAULT_NUTRITION_TARGETS.cycling.water };
        out.load    = { cal: sed.cal > 0 ? sed.cal + 200 : sed.cal, protein: sed.protein > 0 ? sed.protein + 15 : sed.protein, fiber: sed.fiber, water: DEFAULT_NUTRITION_TARGETS.load.water };
      } else {
        if (SUPERSEDED_PROFILE_SETS.some(old => DAY_TYPES.every(dt => sameTargets(t[dt.id], old[dt.id])))) return out;
        DAY_TYPES.forEach(dt => {
          if (t[dt.id] && typeof t[dt.id] === 'object' && !Array.isArray(t[dt.id])) Object.assign(out[dt.id], t[dt.id]);
        });
      }
    }
    return out;
  }

  function saveNutritionTargets(t) {
    try { localStorage.setItem('fodmap-nutrition-targets', JSON.stringify(t)); } catch(e) {}
    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();
  }

  // ── Day types per planner day ({ 'YYYY-MM-DD': 'cycling' | 'load' };
  //    absent = sedentary, so the map stays small) ──
  function loadDayTypes() {
    try {
      const m = JSON.parse(localStorage.getItem('fodmap-day-types') || 'null');
      if (m && typeof m === 'object' && !Array.isArray(m)) return m;
    } catch(e) {}
    return {};
  }

  function saveDayTypes(m) {
    try { localStorage.setItem('fodmap-day-types', JSON.stringify(m)); } catch(e) {}
    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();
  }

  function getDayType(dateKey) {
    const id = loadDayTypes()[dateKey];
    return DAY_TYPES.some(dt => dt.id === id) ? id : 'sedentary';
  }

  function setDayType(dateKey, typeId) {
    const m = loadDayTypes();
    if (typeId === 'sedentary') delete m[dateKey]; else m[dateKey] = typeId;
    saveDayTypes(m);
  }

  function dayTypeInfo(typeId) {
    return DAY_TYPES.find(dt => dt.id === typeId) || DAY_TYPES[0];
  }

  // ── Water log ({ 'YYYY-MM-DD': ounces drunk }) ──
  function loadWaterLog() {
    try {
      const m = JSON.parse(localStorage.getItem('fodmap-water') || 'null');
      if (m && typeof m === 'object' && !Array.isArray(m)) return m;
    } catch(e) {}
    return {};
  }

  function saveWaterLog(m) {
    try { localStorage.setItem('fodmap-water', JSON.stringify(m)); } catch(e) {}
    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();
  }

  function getWaterOz(dateKey) {
    const v = loadWaterLog()[dateKey];
    return (typeof v === 'number' && v > 0) ? v : 0;
  }

  function addWaterOz(dateKey, delta) {
    const m = loadWaterLog();
    const cur = (typeof m[dateKey] === 'number' && m[dateKey] > 0) ? m[dateKey] : 0;
    const next = Math.max(0, Math.min(300, cur + delta));
    if (next === 0) delete m[dateKey]; else m[dateKey] = next;
    saveWaterLog(m);
  }

  function mealNutrition(meal, r) {
    // A hand-entered estimate saved on the planner entry wins; otherwise the recipe's data.
    if (meal.nut && (meal.nut.cal != null || meal.nut.protein != null || meal.nut.fiber != null)) return { nut: meal.nut, est: true };
    if (r) {
      const nut = getRecipeNutrition(r.id, r);
      if (nut.cal != null || nut.protein != null || nut.fiber != null) return { nut, est: false };
    }
    return null;
  }

  // Totals for one planner day. Counts 1 serving per planned meal; entries with
  // no data (custom text, clips without nutrition) land in `uncounted`.
  function computeDayNutrition(dateKey) {
    const totals = { cal: 0, protein: 0, fiber: 0 };
    const counted = [], uncounted = [];
    const all = getAllRecipes();
    MEAL_TYPES.forEach(mtype => {
      const mealKey = `${dateKey}-${mtype.id}`;
      const meal = meals[mealKey];
      if (!meal) return;
      const r = meal.type === 'recipe' ? all.find(x => x.id === meal.id) : null;
      const name = r ? r.name : (meal.text || 'Meal');
      const found = mealNutrition(meal, r);
      if (found) {
        totals.cal     += found.nut.cal     || 0;
        totals.protein += found.nut.protein || 0;
        totals.fiber   += found.nut.fiber   || 0;
        counted.push({ mealKey, name, est: found.est });
      } else {
        const guessSrc = meal.type === 'recipe' ? name : (meal.text || name);
        uncounted.push({ mealKey, name, guess: (typeof estimateMealNutrition === 'function') ? estimateMealNutrition(guessSrc) : null });
      }
      // Sides planned with this meal: 1 serving each, from the recipe's nutrition.
      slotSides(meal).forEach(sideId => {
        const sr = all.find(x => x.id === sideId);
        const sf = sr ? mealNutrition({ type: 'recipe', id: sideId }, sr) : null;
        if (!sf) { if (sr) uncounted.push({ mealKey: null, name: sr.name, guess: null, side: true }); return; }
        totals.cal     += sf.nut.cal     || 0;
        totals.protein += sf.nut.protein || 0;
        totals.fiber   += sf.nut.fiber   || 0;
        counted.push({ mealKey: null, name: sr.name, est: false });
      });
    });
    return { totals, counted, uncounted, planned: counted.length + uncounted.length };
  }

  let selectedNutritionDay = null;

  function resolveNutritionDay(days) {
    if (selectedNutritionDay && days.some(d => d.key === selectedNutritionDay)) return selectedNutritionDay;
    const today = days.find(d => d.isToday);
    return (today || days[0]).key;
  }

  const fmtNut = v => Math.round(v).toLocaleString('en-US');

  // ── Self-refresh on wake ─────────────────────
  // Opening the app from the taskbar/dock often FOCUSES a window that's been
  // sitting open since yesterday — nothing re-rendered, so "today" was stale
  // until a manual reload. Now any return to the app (focus, tab switch,
  // unlock, bfcache restore) re-reads storage and re-renders; when the date
  // has rolled over, the day card snaps back to the new today.
  let lastSeenDay = localDateKey();

  function refreshOnWake() {
    const today = localDateKey();
    if (today !== lastSeenDay) {
      lastSeenDay = today;
      selectedNutritionDay = null;
    }
    if (typeof window.fodmapRefresh === 'function') window.fodmapRefresh();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshOnWake();
  });
  window.addEventListener('focus', refreshOnWake);
  window.addEventListener('pageshow', e => { if (e.persisted) refreshOnWake(); });
  // Midnight rollover for a window that stays open and visible
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (localDateKey() !== lastSeenDay) refreshOnWake();
  }, 60000);

  // Extra "🎯 Still Need" row along the bottom of the planner grid — one glance
  // per day, with the day-type switch (🪑/🚴/🏋️) right in the cell; tap a day
  // for the full breakdown in the card below the grid.
  function renderNutritionRow(grid, days) {
    const profiles = loadNutritionTargets();
    const label = document.createElement('div');
    label.className = 'planner-row-label nut-row-label';
    label.innerHTML = '<span>🎯 Still Need</span><button type="button" class="nut-row-edit" title="Edit my daily targets">⚙️ targets</button>';
    label.querySelector('.nut-row-edit').addEventListener('click', openTargetsModal);
    grid.appendChild(label);
    const selectedKey = resolveNutritionDay(days);
    days.forEach(d => {
      const typeId = getDayType(d.key);
      const targets = profiles[typeId];
      const active = NUTRIENTS.filter(n => targets[n.id] > 0);
      const cell = document.createElement('div');
      cell.className = 'planner-cell nut-cell' + (d.isToday ? ' today-col' : '') + (d.key === selectedKey ? ' nut-selected' : '');
      cell.title = 'Tap for the full breakdown below';
      const seg = DAY_TYPES.map(dt =>
        `<button type="button" class="day-type-btn${dt.id === typeId ? ' active' : ''}" data-day="${d.key}" data-type="${dt.id}" title="${dt.label} day${dt.id === typeId ? '' : ' — tap to switch'}" aria-label="${dt.label} day">${dt.emoji}</button>`
      ).join('');
      let bodyHtml;
      if (!active.length) {
        bodyHtml = '<div class="nut-cell-line nut-quiet">—</div>';
      } else {
        const info = computeDayNutrition(d.key);
        bodyHtml = active.map(n => {
          const remaining = targets[n.id] - info.totals[n.id];
          if (!info.planned) return `<div class="nut-cell-line nut-quiet">${n.emoji} ${fmtNut(targets[n.id])}${n.unit}</div>`;
          if (remaining > 0) return `<div class="nut-cell-line">${n.emoji} ${fmtNut(remaining)}${n.unit} left</div>`;
          if (n.id === 'cal' && remaining < 0) return `<div class="nut-cell-line nut-over">${n.emoji} ${fmtNut(-remaining)} over</div>`;
          return `<div class="nut-cell-line nut-met">${n.emoji} ✓ met</div>`;
        }).join('');
        if (info.uncounted.length) bodyHtml += `<div class="nut-cell-flag">${info.uncounted.length} not counted</div>`;
      }
      if (targets.water > 0) {
        const oz = getWaterOz(d.key);
        const waterLine = oz <= 0
          ? `<div class="nut-cell-line nut-quiet">💧 ${fmtNut(targets.water)} oz</div>`
          : (oz >= targets.water
            ? `<div class="nut-cell-line nut-met">💧 ✓ met</div>`
            : `<div class="nut-cell-line nut-water-line">💧 ${fmtNut(targets.water - oz)} oz left</div>`);
        bodyHtml = (bodyHtml === '<div class="nut-cell-line nut-quiet">—</div>' ? '' : bodyHtml) + waterLine;
      }
      cell.innerHTML = `<div class="day-type-seg">${seg}</div>` + bodyHtml;
      cell.querySelectorAll('.day-type-btn').forEach(btn => {
        btn.addEventListener('click', e => {
          e.stopPropagation();
          setDayType(btn.dataset.day, btn.dataset.type);
          selectedNutritionDay = btn.dataset.day;
          renderPlanner();
        });
      });
      cell.addEventListener('click', () => { selectedNutritionDay = d.key; renderPlanner(); });
      grid.appendChild(cell);
    });
  }

  // The detail card under the planner: day-type switch plus progress toward
  // that day type's targets, and quick estimates for meals without data.
  function renderDayNutrition(days) {
    const wrap = document.getElementById('nutrition-section');
    if (!wrap) return;
    const dayKey = resolveNutritionDay(days);
    const d = days.find(x => x.key === dayKey) || days[0];
    const typeId = getDayType(dayKey);
    const dtype = dayTypeInfo(typeId);
    const targets = loadNutritionTargets()[typeId];
    const active = NUTRIENTS.filter(n => targets[n.id] > 0);
    const info = computeDayNutrition(dayKey);
    const dayName = d.isToday ? 'Today' : `${d.label} ${d.month}/${d.date}`;

    const daySeg = DAY_TYPES.map(dt =>
      `<button type="button" class="nut-day-type${dt.id === typeId ? ' active' : ''}" data-type="${dt.id}" title="${dt.hint}">${dt.emoji} ${dt.label}</button>`
    ).join('');

    let body;
    if (!active.length) {
      body = '<div class="nut-empty">No targets set for this day type. Tap <strong>⚙️ My Targets</strong> to choose what to track.</div>';
    } else if (!info.planned) {
      body = `<div class="nut-empty">Nothing planned for ${d.isToday ? 'today' : dayName} yet — add meals above and this fills in what you still need.</div>`;
    } else {
      body = active.map(n => {
        const have = info.totals[n.id];
        const target = targets[n.id];
        const remaining = target - have;
        const pct = Math.max(0, Math.min(100, Math.round((have / target) * 100)));
        const met = remaining <= 0;
        const over = n.id === 'cal' && remaining < 0;
        const status = met ? (over ? `⚠️ ${fmtNut(-remaining)}${n.unit} over target` : '✓ target met') : `${fmtNut(remaining)}${n.unit} still needed`;
        return `<div class="nut-detail-row">
          <div class="nut-detail-top">
            <span class="nut-detail-label">${n.emoji} ${n.label}</span>
            <span class="nut-detail-nums">${fmtNut(have)} / ${fmtNut(target)}${n.unit}</span>
          </div>
          <div class="nut-bar"><div class="nut-bar-fill${over ? ' over' : (met ? ' met' : '')}" style="width:${pct}%"></div></div>
          <div class="nut-detail-status${over ? ' over' : (met ? ' met' : '')}">${status}</div>
        </div>`;
      }).join('');
    }

    const waterOz = getWaterOz(dayKey);
    let waterHtml = '';
    if (targets.water > 0) {
      const remaining = targets.water - waterOz;
      const met = remaining <= 0;
      const pct = Math.max(0, Math.min(100, Math.round((waterOz / targets.water) * 100)));
      const status = met ? '✓ target met' : `${fmtNut(remaining)} oz still needed`;
      waterHtml = `
      <div class="nut-water">
        <div class="nut-detail-top">
          <span class="nut-detail-label">💧 Water</span>
          <span class="nut-detail-nums">${fmtNut(waterOz)} / ${fmtNut(targets.water)} oz</span>
        </div>
        <div class="nut-bar"><div class="nut-bar-fill water${met ? ' met' : ''}" style="width:${pct}%"></div></div>
        <div class="nut-water-row">
          <div class="nut-detail-status${met ? ' met' : ''}">${status}</div>
          <div class="nut-water-btns">
            <button type="button" class="nut-water-btn" data-oz="8">＋ 8 oz</button>
            <button type="button" class="nut-water-btn" data-oz="16">＋ 16 oz</button>
            <button type="button" class="nut-water-btn nut-water-minus" data-oz="-8" title="Took one back">− 8</button>
          </div>
        </div>
      </div>`;
    }

    const estMeals = info.counted.filter(c => c.est);
    const estHtml = estMeals.length ? `
      <div class="nut-est-list">
        <div class="nut-est-list-title">Estimated meals — tap ✏️ to adjust:</div>
        ${estMeals.map(c => {
          const n = (meals[c.mealKey] && meals[c.mealKey].nut) || {};
          return `
          <div class="nut-uncounted-item nut-est-target" data-meal-key="${c.mealKey}">
            <span class="nut-uncounted-name">${escHtml(c.name)} <span class="nut-guess-preview">≈ ${fmtNut(n.cal || 0)} cal · ${fmtNut(n.protein || 0)}g · ${fmtNut(n.fiber || 0)}g</span></span>
            <button type="button" class="nut-est-btn" data-meal-key="${c.mealKey}">✏️ adjust</button>
          </div>`; }).join('')}
      </div>` : '';
    const uncHtml = info.uncounted.length ? `
      <div class="nut-uncounted">
        <div class="nut-uncounted-title">Not counted yet — no nutrition data:</div>
        ${info.uncounted.map(u => u.side ? `
          <div class="nut-uncounted-item">
            <span class="nut-uncounted-name">${escHtml(u.name)} <span class="nut-guess-preview">side — open the recipe and tap ✨ Estimate nutrition to count it</span></span>
          </div>` : `
          <div class="nut-uncounted-item nut-est-target" data-meal-key="${u.mealKey}">
            <span class="nut-uncounted-name">${escHtml(u.name)}${u.guess ? ` <span class="nut-guess-preview">app guess ≈ ${fmtNut(u.guess.cal)} cal · ${fmtNut(u.guess.protein)}g protein · ${fmtNut(u.guess.fiber)}g fiber</span>` : ''}</span>
            <span class="nut-item-btns">
              ${u.guess ? `<button type="button" class="nut-use-guess-btn" data-meal-key="${u.mealKey}">✓ Use guess</button>` : ''}
              <button type="button" class="nut-est-btn" data-meal-key="${u.mealKey}">${u.guess ? '✏️ adjust' : '＋ add numbers'}</button>
            </span>
          </div>`).join('')}
      </div>` : '';

    wrap.innerHTML = `
      <div class="nutrition-card">
        <div class="nut-head">
          <div>
            <div class="nut-title">🥗 ${dayName} · ${dtype.emoji} ${dtype.label} — What I Still Need</div>
            <div class="nut-sub">Updates the moment a meal is added or removed · counts 1 serving per planned meal</div>
          </div>
          <button type="button" class="action-btn primary nut-targets-btn" id="nut-targets-btn">⚙️ My Targets</button>
        </div>
        <div class="nut-day-type-row"><span class="nut-day-type-label">Day type</span>${daySeg}</div>
        ${body}
        ${waterHtml}
        ${estHtml}
        ${uncHtml}
        <div class="nut-foot">Recipe nutrition is an estimate per serving · app guesses assume typical portions</div>
      </div>`;

    document.getElementById('nut-targets-btn').addEventListener('click', openTargetsModal);
    wrap.querySelectorAll('.nut-water-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        addWaterOz(dayKey, parseInt(btn.dataset.oz, 10));
        renderPlanner();
      });
    });
    wrap.querySelectorAll('.nut-day-type').forEach(btn => {
      btn.addEventListener('click', () => { setDayType(dayKey, btn.dataset.type); renderPlanner(); });
    });
    wrap.querySelectorAll('.nut-use-guess-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mk = btn.dataset.mealKey;
        const meal = meals[mk];
        if (!meal) return;
        const r2 = meal.type === 'recipe' ? getAllRecipes().find(x => x.id === meal.id) : null;
        const g = (typeof estimateMealNutrition === 'function') ? estimateMealNutrition(meal.type === 'recipe' ? ((r2 && r2.name) || '') : (meal.text || '')) : null;
        if (!g) return;
        meals[mk].nut = { cal: g.cal, protein: g.protein, fiber: g.fiber };
        saveMeals(); renderPlanner();
      });
    });

    wrap.querySelectorAll('.nut-est-btn').forEach(btn => {
      btn.addEventListener('click', () => openEstimateForm(btn.dataset.mealKey));
    });
  }

  // Inline "add numbers" mini-form for a planned meal with no nutrition data.
  function openEstimateForm(mealKey) {
    const item = document.querySelector(`.nut-est-target[data-meal-key="${mealKey}"]`);
    if (!item || !meals[mealKey]) return;
    const meal = meals[mealKey];
    const cur = meal.nut || {};
    const rr = meal.type === 'recipe' ? getAllRecipes().find(x => x.id === meal.id) : null;
    const guess = (typeof estimateMealNutrition === 'function') ? estimateMealNutrition(meal.type === 'recipe' ? ((rr && rr.name) || '') : (meal.text || '')) : null;
    const val = k => cur[k] != null ? cur[k] : (guess && guess[k] != null ? guess[k] : '');
    const guessLine = guess ? `<div class="nut-est-guess">App guess — ${escHtml(guess.parts.map(p => p.label).join(' + '))}. Typical portions; tweak anything before saving.</div>` : '';
    item.innerHTML = `
      <div class="nut-est-form">
        <input type="number" min="0" step="10" class="nut-est-input" data-nut="cal" placeholder="cal" value="${val('cal')}">
        <input type="number" min="0" step="1" class="nut-est-input" data-nut="protein" placeholder="protein g" value="${val('protein')}">
        <input type="number" min="0" step="1" class="nut-est-input" data-nut="fiber" placeholder="fiber g" value="${val('fiber')}">
        <button type="button" class="action-btn primary nut-est-save">Save</button>
        <button type="button" class="action-btn nut-est-cancel">Cancel</button>
      </div>${guessLine}`;
    item.querySelector('.nut-est-input').focus();
    item.querySelector('.nut-est-cancel').addEventListener('click', () => renderPlanner());
    item.querySelector('.nut-est-save').addEventListener('click', () => {
      const nut = {};
      item.querySelectorAll('.nut-est-input').forEach(inp => {
        const v = parseFloat(inp.value);
        nut[inp.dataset.nut] = (isNaN(v) || v < 0) ? null : v;
      });
      if (nut.cal == null && nut.protein == null && nut.fiber == null) delete meals[mealKey].nut;
      else meals[mealKey].nut = nut;
      saveMeals(); renderPlanner();
    });
  }

  // ── Edit a manually-added meal: reopen it to fix the name, add to it,
  //    or tweak its numbers. Numbers follow the app guess while untouched;
  //    touching any number field takes them over. ──
  // ── 📅 Week Menu: preset 7-day plan -> planner ─────────────
  function weekMenuDayTotal(entry, all) {
    let cal = 0, protein = 0, fiber = 0;
    const missing = [];
    ['breakfast', 'lunch', 'dinner'].forEach(slot => {
      const id = entry.meals[slot];
      const r = all.find(x => x.id === id);
      if (!r) { missing.push(id); return; }
      const n = getRecipeNutrition(id, r) || {};
      cal += n.cal || 0; protein += n.protein || 0; fiber += n.fiber || 0;
    });
    (entry.adds || []).forEach(a => { cal += a.cal; protein += a.protein; fiber += a.fiber; });
    return { cal, protein, fiber, missing };
  }
  function renderWeekMenuModal() {
    const wrap = document.getElementById('week-menu-days');
    if (!wrap || typeof WEEK_MENU === 'undefined') return;
    const profiles = loadNutritionTargets();
    const all = getAllRecipes();
    const SLOT_LABEL = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' };
    wrap.innerHTML = WEEK_MENU.map(entry => {
      const dt = DAY_TYPES.find(t => t.id === entry.type);
      const target = profiles[entry.type] || {};
      const rows = ['breakfast', 'lunch', 'dinner'].map(slot => {
        const id = entry.meals[slot];
        const r = all.find(x => x.id === id);
        const n = r ? (getRecipeNutrition(id, r) || {}) : {};
        const nums = n.cal != null
          ? n.cal + ' cal · ' + (n.protein != null ? n.protein : '–') + 'g P · ' + (n.fiber != null ? n.fiber : '–') + 'g F'
          : 'no numbers yet';
        return '<div class="wm-row"><span class="wm-slot">' + SLOT_LABEL[slot] + '</span><span class="wm-name">' + escHtml(r ? r.name : id + ' (missing)') + '</span><span class="wm-nums">' + nums + '</span></div>';
      }).join('');
      const adds = (entry.adds || []).map(a =>
        '<div class="wm-row wm-add"><span class="wm-slot">💪 Add-on</span><span class="wm-name">' + escHtml(a.name) + '</span><span class="wm-nums">' + a.cal + ' cal · ' + a.protein + 'g P · ' + a.fiber + 'g F</span></div>'
      ).join('');
      const t = weekMenuDayTotal(entry, all);
      const under = target.cal != null ? target.cal - t.cal : null;
      const calNote = under == null ? '' : (under >= 0 ? ' (' + under + ' under the ' + target.cal + ' target)' : ' (' + Math.abs(under) + ' OVER the ' + target.cal + ' target)');
      return '<div class="wm-day"><div class="wm-day-head"><strong>' + entry.day + '</strong><span class="wm-type">' + (dt ? dt.emoji + ' ' + dt.label : escHtml(entry.type)) + '</span></div>' + rows + adds + '<div class="wm-total">' + t.cal + ' cal' + calNote + ' · ' + t.protein + 'g protein · ' + t.fiber + 'g fiber</div></div>';
    }).join('');
  }
  function applyWeekMenu() {
    if (typeof WEEK_MENU === 'undefined') return;
    const days = getWeekDays();
    const labelEl = document.getElementById('week-label');
    const label = labelEl && labelEl.textContent ? labelEl.textContent : 'this week';
    if (!confirm('Load the week menu into ' + label + '? This fills breakfast, lunch, dinner and the snack slot for all 7 days and replaces anything already planned there.')) return;
    const all = getAllRecipes();
    WEEK_MENU.forEach((entry, i) => {
      const d = days[i];
      if (!d) return;
      setDayType(d.key, entry.type);
      ['breakfast', 'lunch', 'dinner'].forEach(slot => {
        const id = entry.meals[slot];
        if (all.some(x => x.id === id)) meals[d.key + '-' + slot] = { type: 'recipe', id: id };
        else delete meals[d.key + '-' + slot];
      });
      if (entry.adds && entry.adds.length) {
        meals[d.key + '-snack'] = {
          type: 'custom',
          text: entry.adds.map(a => a.name).join(' + '),
          nut: {
            cal: entry.adds.reduce((s, a) => s + a.cal, 0),
            protein: entry.adds.reduce((s, a) => s + a.protein, 0),
            fiber: entry.adds.reduce((s, a) => s + a.fiber, 0),
          },
        };
      } else {
        delete meals[d.key + '-snack'];
      }
    });
    saveMeals();
    renderPlanner();
    const ov = document.getElementById('week-menu-overlay');
    if (ov) ov.classList.add('hidden');
    showToast('📅 Week menu loaded — day types set to match');
  }
  const weekMenuBtn = document.getElementById('week-menu-btn');
  const weekMenuOverlay = document.getElementById('week-menu-overlay');
  if (weekMenuBtn && weekMenuOverlay) {
    weekMenuBtn.addEventListener('click', () => { renderWeekMenuModal(); weekMenuOverlay.classList.remove('hidden'); });
    document.getElementById('week-menu-close').addEventListener('click', () => weekMenuOverlay.classList.add('hidden'));
    weekMenuOverlay.addEventListener('click', e => { if (e.target === weekMenuOverlay) weekMenuOverlay.classList.add('hidden'); });
    document.getElementById('week-menu-apply').addEventListener('click', applyWeekMenu);
  }

  const mealEditOverlay = document.getElementById('meal-edit-overlay');
  let mealEditKey = null;
  let mealEditNumbersDirty = false;

  function mealEditGuess() {
    const text = document.getElementById('me-text').value.trim();
    return (text && typeof estimateMealNutrition === 'function') ? estimateMealNutrition(text) : null;
  }

  function refreshMealEditGuess(applyNumbers) {
    const g = mealEditGuess();
    document.getElementById('me-guess').innerHTML = g
      ? `App guess: ${escHtml(g.parts.map(p => p.label).join(' + '))} ≈ ${fmtNut(g.cal)} cal · ${fmtNut(g.protein)}g protein · ${fmtNut(g.fiber)}g fiber`
      : 'No app guess for this yet — the numbers below are optional.';
    if (applyNumbers && !mealEditNumbersDirty) {
      document.getElementById('me-cal').value = g && g.cal != null ? g.cal : '';
      document.getElementById('me-protein').value = g && g.protein != null ? g.protein : '';
      document.getElementById('me-fiber').value = g && g.fiber != null ? g.fiber : '';
    }
  }

  function openMealEditModal(mealKey) {
    const meal = meals[mealKey];
    if (!meal || meal.type !== 'custom' || !mealEditOverlay) return;
    mealEditKey = mealKey;
    const cur = meal.nut || {};
    // Numbers that still match the guess for the current text are the app's
    // own — keep following the guess as the text changes. Hand-set numbers
    // (anything that differs) are hers — leave them alone.
    const og = (meal.text && typeof estimateMealNutrition === 'function') ? estimateMealNutrition(meal.text) : null;
    const isAuto = !!og && cur.cal === og.cal && cur.protein === og.protein && cur.fiber === og.fiber;
    mealEditNumbersDirty = !!meal.nut && !isAuto;
    document.getElementById('me-text').value = meal.text || '';
    document.getElementById('me-cal').value = cur.cal != null ? cur.cal : '';
    document.getElementById('me-protein').value = cur.protein != null ? cur.protein : '';
    document.getElementById('me-fiber').value = cur.fiber != null ? cur.fiber : '';
    refreshMealEditGuess(false);
    mealEditOverlay.classList.remove('hidden');
    const txt = document.getElementById('me-text');
    txt.focus();
    txt.setSelectionRange(txt.value.length, txt.value.length);
  }

  function closeMealEditModal() {
    if (mealEditOverlay) mealEditOverlay.classList.add('hidden');
    mealEditKey = null;
  }

  if (mealEditOverlay) {
    mealEditOverlay.addEventListener('click', e => { if (e.target === mealEditOverlay) closeMealEditModal(); });
    document.getElementById('meal-edit-close').addEventListener('click', closeMealEditModal);
    document.getElementById('me-cancel-btn').addEventListener('click', closeMealEditModal);
    document.getElementById('me-text').addEventListener('input', () => refreshMealEditGuess(true));
    ['me-cal', 'me-protein', 'me-fiber'].forEach(id => {
      document.getElementById(id).addEventListener('input', () => { mealEditNumbersDirty = true; });
    });
    document.getElementById('me-save-btn').addEventListener('click', () => {
      if (!mealEditKey || !meals[mealEditKey]) { closeMealEditModal(); return; }
      const text = document.getElementById('me-text').value.trim();
      if (!text) { alert('Give the meal a name.'); return; }
      const readN = id => { const v = parseFloat(document.getElementById(id).value); return (isNaN(v) || v < 0) ? null : v; };
      const nut = { cal: readN('me-cal'), protein: readN('me-protein'), fiber: readN('me-fiber') };
      meals[mealEditKey].text = text;
      if (nut.cal == null && nut.protein == null && nut.fiber == null) delete meals[mealEditKey].nut;
      else meals[mealEditKey].nut = nut;
      saveMeals(); renderPlanner();
      closeMealEditModal();
    });
  }

  // ── Targets editor modal (one set of numbers per day type) ──
  const targetsOverlay = document.getElementById('targets-overlay');

  function openTargetsModal() {
    const t = loadNutritionTargets();
    DAY_TYPES.forEach(dt => {
      NUTRIENTS.forEach(n => {
        const inp = document.getElementById(`tg-${dt.id}-${n.id}`);
        if (inp) inp.value = t[dt.id][n.id] > 0 ? t[dt.id][n.id] : '';
      });
      const w = document.getElementById(`tg-${dt.id}-water`);
      if (w) w.value = t[dt.id].water > 0 ? t[dt.id].water : '';
    });
    targetsOverlay.classList.remove('hidden');
  }

  function closeTargetsModal() { targetsOverlay.classList.add('hidden'); }

  if (targetsOverlay) {
    targetsOverlay.addEventListener('click', e => { if (e.target === targetsOverlay) closeTargetsModal(); });
    document.getElementById('targets-close').addEventListener('click', closeTargetsModal);
    document.getElementById('tg-cancel-btn').addEventListener('click', closeTargetsModal);
    document.getElementById('tg-save-btn').addEventListener('click', () => {
      const read = id => {
        const el = document.getElementById(id);
        const v = el ? parseFloat(el.value) : NaN;
        return (isNaN(v) || v <= 0) ? 0 : v;
      };
      const t = {};
      DAY_TYPES.forEach(dt => {
        t[dt.id] = { cal: read(`tg-${dt.id}-cal`), protein: read(`tg-${dt.id}-protein`), fiber: read(`tg-${dt.id}-fiber`), water: read(`tg-${dt.id}-water`) };
      });
      saveNutritionTargets(t);
      closeTargetsModal();
      renderPlanner();
    });
  }


  // ── Today's Picks (planner) ───────────────────────────────
  // A main, a side and a dessert or drink from the whole cookbook. The picks
  // are fixed for the day (seeded by the date) so they stay put while Kandy
  // plans; 🔀 Shuffle steps to a new set and is remembered until midnight.
  const DAILY_PICKS_KEY = 'fodmap-daily-picks-shuffle';
  const DAILY_PICK_SLOTS = [
    { label: 'Main', cats: ['dinner'] },
    { label: 'Side', cats: ['sides'] },
    { label: 'Dessert or drink', cats: ['desserts', 'drinks'] },
  ];
  // Rubs, sauces and other building blocks aren't a meal on their own.
  const NOT_A_PICK = /\b(rub|seasoning|marinade|sauce|gravy|dressing|vinaigrette|pie crust|syrup|frosting|icing|glaze|spice mix|stock|broth|drizzle|topping)\b/i;
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function dailyShuffleCount() {
    try {
      const v = JSON.parse(localStorage.getItem(DAILY_PICKS_KEY) || 'null');
      return v && v.date === todayKey() ? (v.n | 0) : 0;
    } catch (e) { return 0; }
  }
  function pickHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function getDailyPicks() {
    const hidden = new Set(getHiddenRecipes());
    const all = getAllRecipes().filter(r => r && !hidden.has(r.id) && r.name
      && Array.isArray(r.steps) && r.steps.length && Array.isArray(r.ingredients) && r.ingredients.length >= 2
      && !NOT_A_PICK.test(r.name));
    const seed = `${todayKey()}|${dailyShuffleCount()}`;
    return DAILY_PICK_SLOTS.map(slot => {
      const pool = all.filter(r => slot.cats.includes(r.category))
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
      if (!pool.length) return { slot, recipe: null };
      return { slot, recipe: pool[pickHash(`${seed}|${slot.label}`) % pool.length] };
    });
  }
  function renderDailyPicks() {
    const grid = document.getElementById('daily-picks-grid');
    if (!grid) return;
    const picks = getDailyPicks();
    grid.innerHTML = picks.map(({ slot, recipe }, i) => recipe ? `
      <button type="button" class="daily-pick" data-pick="${i}">
        <span class="daily-pick-slot">${escHtml(slot.label)}</span>
        <span class="daily-pick-emoji" aria-hidden="true">${escHtml(recipe.emoji || '🍽️')}</span>
        <span class="daily-pick-name">${escHtml(recipe.name)}</span>
        <span class="daily-pick-meta">${recipe.time ? '⏱ ' + escHtml(String(recipe.time)) : ''}</span>
      </button>` : `
      <div class="daily-pick daily-pick-empty"><span class="daily-pick-slot">${escHtml(slot.label)}</span><span class="daily-pick-name">Nothing to suggest yet</span></div>`).join('');
    grid.querySelectorAll('.daily-pick[data-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = picks[Number(btn.dataset.pick)];
        if (p && p.recipe) openRecipeModal(p.recipe);
      });
    });
  }
  {
    const shuffleBtn = document.getElementById('daily-picks-shuffle');
    if (shuffleBtn) shuffleBtn.addEventListener('click', () => {
      try { localStorage.setItem(DAILY_PICKS_KEY, JSON.stringify({ date: todayKey(), n: dailyShuffleCount() + 1 })); } catch (e) {}
      renderDailyPicks();
    });
  }

  function renderPlanner() {
    renderPlaceBanner();
    renderDailyPicks();







    const days = getWeekDays();







    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];







    document.getElementById('week-label').textContent = `${days[0].date} ${months[days[0].month-1]} – ${days[6].date} ${months[days[6].month-1]}`;







    const grid = document.getElementById('planner-grid');







    grid.innerHTML = '';















    // Header







    const corner = document.createElement('div');







    corner.className = 'planner-col-header row-label';







    grid.appendChild(corner);







    days.forEach(d => {







      const el = document.createElement('div');







      el.className = 'planner-col-header' + (d.isToday ? ' today' : '');







      el.innerHTML = `<div class="planner-day-name">${d.label}</div><div class="planner-day-date">${d.month}/${d.date}</div>`;







      grid.appendChild(el);







    });















    // Rows







    MEAL_TYPES.forEach(mtype => {







      const label = document.createElement('div');







      label.className = `planner-row-label meal-row-${mtype.id}`;







      label.textContent = mtype.label;







      grid.appendChild(label);















      days.forEach(d => {







        const cell = document.createElement('div');







        cell.className = `planner-cell meal-row-${mtype.id}${d.isToday ? ' today-col' : ''}`;







        cell.dataset.dateKey = d.key;







        cell.dataset.mealType = mtype.id;







        const mealKey = `${d.key}-${mtype.id}`;







        const meal = meals[mealKey];















        if (meal) {







          const r = meal.type === 'recipe' ? getAllRecipes().find(x => x.id === meal.id) : null;







          const displayName = r ? r.name : (meal.text || 'Meal');







          const displayEmoji = r ? (r.emoji || '🍽️') : '📝';







          const isLF = !!meal.leftover;







          const nut = (meal.nut && (meal.nut.cal != null || meal.nut.protein != null || meal.nut.fiber != null)) ? meal.nut : (r ? getRecipeNutrition(r.id, r) : null);
          const nutLine = (nut && (nut.cal != null || nut.protein != null || nut.fiber != null))
            ? `<span class="meal-chip-nut">${nut.cal != null ? `🔥${nut.cal}` : ''}${nut.protein != null ? ` · 💪${nut.protein}g` : ''}${nut.fiber != null ? ` · 🌾${nut.fiber}g` : ''}</span>`
            : ''
          const chip = document.createElement('div');







          chip.className = 'meal-chip' + (isLF ? ' leftover' : '');







          chip.innerHTML = `







            <button class="meal-chip-lf${isLF ? ' active' : ''}" title="${isLF ? 'Remove leftover mark' : 'Mark as leftover'}">♻</button>







            <span class="meal-chip-text">${nutLine}<span class="meal-chip-name">${isLF ? '<span class="lf-badge">LF</span> ' : ''}${displayEmoji} ${displayName}${r && meal.serves ? ` <span class="meal-chip-serves" title="Planned for ${meal.serves} servings">👥${meal.serves}</span>` : ''}</span></span>







            <button class="meal-chip-remove" title="Remove">×</button>`;







          if (r) chip.querySelector('.meal-chip-text').addEventListener('click', () => openRecipeModal(r, mealKey));
          else {
            chip.querySelector('.meal-chip-text').title = 'Tap to edit this meal';
            chip.querySelector('.meal-chip-text').addEventListener('click', () => openMealEditModal(mealKey));
          }







          chip.querySelector('.meal-chip-lf').addEventListener('click', e => {







            e.stopPropagation();







            meals[mealKey].leftover = !meals[mealKey].leftover;







            saveMeals(); renderPlanner();







          });







          chip.querySelector('.meal-chip-remove').addEventListener('click', e => {







            e.stopPropagation();







            const keepSides = slotSides(meals[mealKey]);
            if (keepSides.length) {
              meals[mealKey] = keepSides.length > 1 ? { type: 'recipe', id: keepSides[0], sides: keepSides.slice(1) } : { type: 'recipe', id: keepSides[0] };
            } else delete meals[mealKey];
            saveMeals(); renderPlanner();







          });







          attachChipDrag(chip, mealKey);
          cell.appendChild(chip);
          // Sides planned with this meal
          slotSides(meal).forEach(sideId => {
            const sr = getAllRecipes().find(x => x.id === sideId);
            const sChip = document.createElement('div');
            sChip.className = 'meal-chip meal-chip-side';
            sChip.innerHTML = `<span class="meal-chip-text"><span class="meal-chip-name">＋ ${sr ? (sr.emoji || '🥗') : '🥗'} ${escHtml(sr ? sr.name : 'Side (no longer in recipes)')}</span></span>
              <button class="meal-chip-remove" title="Remove side">×</button>`;
            if (sr) sChip.querySelector('.meal-chip-text').addEventListener('click', () => openRecipeModal(sr));
            sChip.querySelector('.meal-chip-remove').addEventListener('click', e => {
              e.stopPropagation();
              const m = meals[mealKey];
              if (m) { m.sides = slotSides(m).filter(id => id !== sideId); if (!m.sides.length) delete m.sides; }
              saveMeals(); renderPlanner();
            });
            cell.appendChild(sChip);
          });







        }















        const addBtn = document.createElement('button');







        addBtn.className = 'add-meal-btn' + (placingRecipe ? ' place-target' : '');
        addBtn.textContent = '+';
        if (placingRecipe) addBtn.title = `Add ${placingRecipe.name} here`;
        addBtn.addEventListener('click', () => placingRecipe ? placeRecipeInSlot(d, mtype) : openPicker(d.key, mtype.id));







        cell.appendChild(addBtn);







        grid.appendChild(cell);







      });







    });








    renderNutritionRow(grid, days);

    renderDayNutrition(days);

  }















  // ── Drag meals between days (long-press to grab) ───────







  let mealDragState = null;















  function moveMeal(sourceKey, targetKey) {







    const src = meals[sourceKey];







    if (!src) return;







    const dst = meals[targetKey];          // swap if the target slot is taken







    meals[targetKey] = src;







    if (dst) meals[sourceKey] = dst; else delete meals[sourceKey];







    saveMeals();







  }















  function attachChipDrag(chip, sourceKey) {







    chip.addEventListener('pointerdown', e => {







      if (mealDragState) return;                                     // another drag in progress







      if (e.target.closest('.meal-chip-lf, .meal-chip-remove')) return; // let the buttons handle taps







      if (e.pointerType === 'mouse' && e.button !== 0) return;















      const startX = e.clientX, startY = e.clientY;







      let started = false;







      const longPress = setTimeout(beginDrag, 220);















      function beginDrag() {







        started = true;







        const rect = chip.getBoundingClientRect();







        const clone = chip.cloneNode(true);







        clone.classList.add('meal-chip-dragging');







        clone.style.width = rect.width + 'px';







        document.body.appendChild(clone);







        mealDragState = { sourceKey, clone, targetCell: null,







                          offsetX: startX - rect.left, offsetY: startY - rect.top };







        chip.classList.add('meal-chip-source');







        document.body.classList.add('dragging-meal');







        if (navigator.vibrate) navigator.vibrate(15);







        positionClone(startX, startY);







      }















      function positionClone(x, y) {







        const s = mealDragState;







        if (!s) return;







        s.clone.style.left = (x - s.offsetX) + 'px';







        s.clone.style.top  = (y - s.offsetY) + 'px';







        const under = document.elementFromPoint(x, y);







        const cell = under ? under.closest('.planner-cell') : null;







        if (s.targetCell && s.targetCell !== cell) s.targetCell.classList.remove('drop-target');







        if (cell) cell.classList.add('drop-target');







        s.targetCell = cell;







      }















      function onMove(ev) {







        if (!started) {







          if (Math.abs(ev.clientX - startX) > 8 || Math.abs(ev.clientY - startY) > 8) {







            clearTimeout(longPress); cleanup();   // moved first → it's a scroll, not a drag







          }







          return;







        }







        ev.preventDefault();







        positionClone(ev.clientX, ev.clientY);







      }















      function onUp(ev) {







        clearTimeout(longPress);







        if (started) {







          ev.preventDefault();







          const cell = mealDragState.targetCell;







          if (cell) {







            const targetKey = `${cell.dataset.dateKey}-${cell.dataset.mealType}`;







            if (targetKey !== sourceKey) moveMeal(sourceKey, targetKey);







          }







          // swallow the click that fires right after a drag







          const swallow = ce => { ce.stopPropagation(); ce.preventDefault(); };







          document.addEventListener('click', swallow, { capture: true, once: true });







          setTimeout(() => document.removeEventListener('click', swallow, true), 350);







          endDrag();







        }







        cleanup();







      }















      function endDrag() {







        const s = mealDragState;







        if (!s) return;







        s.clone.remove();







        if (s.targetCell) s.targetCell.classList.remove('drop-target');







        document.body.classList.remove('dragging-meal');







        mealDragState = null;







        renderPlanner();







      }















      function cleanup() {







        document.removeEventListener('pointermove', onMove);







        document.removeEventListener('pointerup', onUp);







        document.removeEventListener('pointercancel', onUp);







      }















      document.addEventListener('pointermove', onMove);







      document.addEventListener('pointerup', onUp);







      document.addEventListener('pointercancel', onUp);







    });







  }















  // ══════════════════════════════════════════







  //  ③b  PROGRESS TRACKER (gold-star calendar)







  // ══════════════════════════════════════════







  const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];







  const WEEKDAY_LETTERS = ['S','M','T','W','T','F','S'];















  function loadProgress() {







    try { return JSON.parse(localStorage.getItem('fodmap-planner-progress') || '{}'); } catch(e) { return {}; }







  }







  function saveProgress() {







    try { localStorage.setItem('fodmap-planner-progress', JSON.stringify(progress)); } catch(e) {}







    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();







  }







  function isoKey(year, month, day) {







    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;







  }















  const progPrevBtn = document.getElementById('progress-prev');







  const progNextBtn = document.getElementById('progress-next');







  if (progPrevBtn) progPrevBtn.addEventListener('click', () => { progressMonthOffset--; renderProgress(); });







  if (progNextBtn) progNextBtn.addEventListener('click', () => { if (progressMonthOffset < 0) { progressMonthOffset++; renderProgress(); } });















  function renderProgress() {







    const carousel = document.getElementById('progress-carousel');







    if (!carousel) return;







    const today = new Date();







    const todayKey = isoKey(today.getFullYear(), today.getMonth(), today.getDate());







    carousel.innerHTML = '';







    // Show three consecutive months, ending at (current month + offset).







    for (let i = -2; i <= 0; i++) {







      const first = new Date(today.getFullYear(), today.getMonth() + progressMonthOffset + i, 1);







      carousel.appendChild(buildMonthBox(first, todayKey));







    }







    // Can't peek past the current month — disable the "later" arrow when we're there.







    if (progNextBtn) progNextBtn.disabled = progressMonthOffset >= 0;







  }















  function buildMonthBox(firstOfMonth, todayKey) {







    const year = firstOfMonth.getFullYear();







    const month = firstOfMonth.getMonth();







    const daysInMonth = new Date(year, month + 1, 0).getDate();







    const startWeekday = new Date(year, month, 1).getDay();















    let count = 0;







    for (let day = 1; day <= daysInMonth; day++) if (progress[isoKey(year, month, day)]) count++;















    const box = document.createElement('div');







    box.className = 'month-box';















    const title = document.createElement('div');







    title.className = 'month-box-title';







    title.innerHTML = `<span class="month-box-name">${MONTH_NAMES[month]} ${year}</span>` +







      `<span class="month-box-count">${count ? '⭐ ' + count : ''}</span>`;







    box.appendChild(title);















    const grid = document.createElement('div');







    grid.className = 'month-grid';















    WEEKDAY_LETTERS.forEach(w => {







      const h = document.createElement('div');







      h.className = 'month-weekday';







      h.textContent = w;







      grid.appendChild(h);







    });















    for (let b = 0; b < startWeekday; b++) {







      const blank = document.createElement('div');







      blank.className = 'month-day blank';







      grid.appendChild(blank);







    }















    for (let day = 1; day <= daysInMonth; day++) {







      const key = isoKey(year, month, day);







      const cell = document.createElement('button');







      cell.className = 'month-day';







      if (key === todayKey) cell.classList.add('today');







      if (progress[key]) cell.classList.add('followed');







      const isFuture = key > todayKey;







      if (isFuture) { cell.classList.add('future'); cell.disabled = true; }







      cell.innerHTML = `<span class="month-day-num">${day}</span><span class="month-day-star">⭐</span>`;







      if (!isFuture) {







        cell.addEventListener('click', () => {







          if (progress[key]) delete progress[key]; else progress[key] = true;







          saveProgress(); renderProgress();







        });







      }







      grid.appendChild(cell);







    }















    box.appendChild(grid);







    return box;







  }















  // ── Add to Meal Planner from an open recipe ───────────
  // The recipe modal's 📅 button hands its recipe here. The planner opens with a
  // banner naming it and every slot's + places it directly, so there is no
  // search step. Cancel, or leaving the planner, puts it back down.
  function startPlacingRecipe(recipe) {
    const id = resolveRecipeId(recipe.id);
    const lib = getAllRecipes().find(x => x.id === id);
    const r = lib || recipe;
    placingRecipe = {
      id,
      name: r.name || 'Recipe',
      emoji: r.emoji || '🍽️',
      isSide: !!((window.SIDE_DISH_IDS && window.SIDE_DISH_IDS.has(id)) || (r.tags || []).some(t => String(t).toLowerCase() === 'side')),
      // A recipe the library can't find again by id is planned by name instead.
      inLibrary: !!lib,
      nut: lib ? null : getRecipeNutrition(id, recipe),
    };
    if (currentView !== 'planner') document.querySelector('[data-view="planner"]').click();
    renderPlanner();
    const banner = document.getElementById('place-banner');
    if (banner && banner.scrollIntoView) banner.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function renderPlaceBanner() {
    const el = document.getElementById('place-banner');
    if (!el) return;
    if (!placingRecipe) { el.hidden = true; el.innerHTML = ''; return; }
    const p = placingRecipe;
    el.hidden = false;
    el.innerHTML = `<span class="place-banner-text">${escHtml(p.emoji)} Tap <b>+</b> on a day to add <b>${escHtml(p.name)}</b>${p.isSide ? '. A slot that already has a meal gets it as a side.' : ''}</span>
      <button type="button" class="action-btn" id="place-cancel">Cancel</button>`;
    el.querySelector('#place-cancel').addEventListener('click', () => { placingRecipe = null; renderPlanner(); });
  }

  // d is a day from getWeekDays(), mtype an entry of MEAL_TYPES.
  function placeRecipeInSlot(d, mtype) {
    const p = placingRecipe;
    if (!p) return;
    const key = `${d.key}-${mtype.id}`;
    const existing = meals[key];
    const when = `${d.label} ${d.month}/${d.date} ${mtype.label.replace(/^\S+\s+/, '')}`;
    if (existing && existing.type === 'recipe' && existing.id === p.id) {
      placingRecipe = null; renderPlanner();
      showToast(`${p.name} is already planned for ${when}`);
      return;
    }
    if (p.inLibrary && p.isSide && existing) {
      addSlotSide(key, p.id);
    } else {
      if (existing) {
        const er = existing.type === 'recipe' ? getAllRecipes().find(x => x.id === existing.id) : null;
        const existingName = er ? er.name : (existing.text || 'a meal');
        if (!confirm(`${when} already has ${existingName}. Replace it with ${p.name}?`)) return;
      }
      const main = p.inLibrary ? { type: 'recipe', id: p.id } : { type: 'custom', text: p.name };
      if (!p.inLibrary && p.nut && (p.nut.cal != null || p.nut.protein != null || p.nut.fiber != null)) {
        main.nut = { cal: p.nut.cal, protein: p.nut.protein, fiber: p.nut.fiber };
      }
      setSlotMain(key, main);
    }
    placingRecipe = null;
    saveMeals(); renderPlanner();
    showToast(`📅 ${p.name} added to ${when}`);
  }

  // ── Picker ────────────────────────────────────────────







  function openPicker(dateKey, mealType) {







    pendingCell = { dateKey, mealType };







    pickerCategory = 'all'; pickerSearch = '';







    const mLabel = mealType ? (MEAL_TYPES.find(m => m.id === mealType)?.label || mealType) : 'Meal';







    document.getElementById('picker-title').textContent = dateKey ? `Add ${mLabel}` : 'Choose a Recipe';







    document.getElementById('picker-search').value = '';







    document.getElementById('custom-meal-input').value = '';















    const catsEl = document.getElementById('picker-cats');







    catsEl.innerHTML = '';
    const pickerCats = pendingCell?.dateKey ? [...RECIPE_CATEGORIES, { id: 'sides', label: 'Sides', emoji: '🥗' }] : RECIPE_CATEGORIES;
    pickerCats.forEach(cat => {







      const btn = document.createElement('button');







      btn.className = 'picker-cat-btn' + (cat.id === 'all' ? ' active' : '');







      btn.textContent = `${cat.emoji} ${cat.label}`;







      btn.addEventListener('click', () => {







        document.querySelectorAll('.picker-cat-btn').forEach(b => b.classList.remove('active'));







        btn.classList.add('active');







        pickerCategory = cat.id;







        renderPickerList();







      });







      catsEl.appendChild(btn);







    });















    const pickerSearchEl = document.getElementById('picker-search');







    pickerSearchEl.oninput = () => { pickerSearch = pickerSearchEl.value.toLowerCase(); renderPickerList(); };







    document.getElementById('picker-close').onclick = closeAll;







    document.getElementById('add-custom-btn').onclick = () => {







      const text = document.getElementById('custom-meal-input').value.trim();







      if (!text || !pendingCell.dateKey) return;







      const customMeal = { type: 'custom', text };

      if (typeof estimateMealNutrition === 'function') {
        const g = estimateMealNutrition(text);
        if (g) customMeal.nut = { cal: g.cal, protein: g.protein, fiber: g.fiber };
      }

      setSlotMain(`${pendingCell.dateKey}-${pendingCell.mealType}`, customMeal);







      saveMeals(); renderPlanner(); closeAll();







    };







    document.getElementById('custom-meal-input').onkeydown = e => {







      if (e.key === 'Enter') document.getElementById('add-custom-btn').click();







    };















    renderPickerList();







    openOverlay(pickerOverlay);







  }















  // Flatten the snack list (minus the "skip these" group) into quick-pick options







  function getSnackOptions() {







    const out = [];







    (typeof SNACKS !== 'undefined' ? SNACKS : []).forEach(g => {







      if (g.id === 'avoid') return;







      const emoji = (g.label.match(/^\S+/) || ['🥨'])[0];







      g.items.forEach(it => out.push({ name: it.name, note: it.note, emoji }));







    });







    return out;







  }















  function renderPickerList() {







    const el = document.getElementById('picker-list');







    el.innerHTML = '';







    const isSnackSlot = pendingCell?.mealType === 'snack' && !!pendingCell?.dateKey;







    let any = false;

    // 💪 Protein & Fiber Boosters — one tap, numbers attached, any slot.
    // Built off to the side: with no filter they lead the list, but once a
    // category filter (Dinner, Lunch…) is tapped, that category goes first
    // and the boosters drop to the bottom.
    const boostersFrag = document.createDocumentFragment();
    if (pendingCell?.dateKey) {
      const boosters = PF_BOOSTERS.filter(b =>
        !pickerSearch || (b.name + ' ' + b.note).toLowerCase().includes(pickerSearch));
      if (boosters.length) {
        any = true;
        const bHeader = document.createElement('div');
        bHeader.className = 'picker-group-label';
        bHeader.textContent = '💪 Protein & Fiber Boosters';
        boostersFrag.appendChild(bHeader);
        boosters.forEach(b => {
          const item = document.createElement('div');
          item.className = 'picker-item';
          item.innerHTML = `
            <div class="picker-item-emoji">${b.emoji}</div>
            <div class="picker-item-info">
              <div class="picker-item-name">${escHtml(b.name)}</div>
              <div class="picker-item-meta">${escHtml(b.note)}</div>
            </div>`;
          item.addEventListener('click', () => {
            setSlotMain(`${pendingCell.dateKey}-${pendingCell.mealType}`, { type: 'custom', text: b.name, nut: { cal: b.cal, protein: b.protein, fiber: b.fiber } });
            saveMeals(); renderPlanner(); closeAll();
          });
          boostersFrag.appendChild(item);
        });
      }
    }
    const boostersLast = pickerCategory !== 'all' || !!pickerSearch;
    if (!boostersLast) el.appendChild(boostersFrag);

    // ✨ Super Age quick-pick — curated to this slot's meal type.
    // Respects the picker category selector; falls back to the slot's meal type.
    const saCat = (pickerCategory !== 'all') ? pickerCategory : pendingCell?.mealType;
    const superAgeList = (saCat && !pickerSearch) ? getAllRecipes().filter(r =>
      (r.tags || []).map(t => t.toLowerCase()).includes('super-age') &&
      r.category === saCat &&
      (!pickerSearch || recipeMatchesSearch(r, pickerSearch))
    ) : [];
    if (superAgeList.length) {
      any = true;
      const saHeader = document.createElement('div');
      saHeader.className = 'picker-group-label';
      saHeader.textContent = '✨ Super Age';
      el.appendChild(saHeader);
      superAgeList.forEach(r => {
        const item = document.createElement('div');
        item.className = 'picker-item';
        item.innerHTML = `
          <div class="picker-item-emoji">${r.emoji || '🍽️'}</div>
          <div class="picker-item-info">
            <div class="picker-item-name">${escHtml(r.name)}</div>
            <div class="picker-item-meta">⏱ ${r.time || '—'} · Serves ${r.serves || '—'}</div>
          </div>`;
        item.addEventListener('click', () => {
          if (pendingCell?.dateKey) {
            setSlotMain(`${pendingCell.dateKey}-${pendingCell.mealType}`, { type: 'recipe', id: r.id });
            saveMeals(); renderPlanner(); closeAll();
          } else {
            closeAll(); openRecipeModal(r);
          }
        });
        el.appendChild(item);
      });
    }















    // Quick snack options when filling a Snack slot







    if (isSnackSlot) {







      const snacks = getSnackOptions().filter(s =>







        !pickerSearch || (s.name + ' ' + s.note).toLowerCase().includes(pickerSearch));







      if (snacks.length) {







        any = true;







        const header = document.createElement('div');







        header.className = 'picker-group-label';







        header.textContent = '🥨 Quick Snacks';







        el.appendChild(header);







        snacks.forEach(s => {







          const item = document.createElement('div');







          item.className = 'picker-item';







          item.innerHTML = `







            <div class="picker-item-emoji">${s.emoji}</div>







            <div class="picker-item-info">







              <div class="picker-item-name">${escHtml(s.name)}</div>







              <div class="picker-item-meta">${escHtml(s.note)}</div>







            </div>`;







          item.addEventListener('click', () => {







            const snackMeal = { type: 'custom', text: s.name };

            if (typeof estimateMealNutrition === 'function') {
              const g = estimateMealNutrition(s.name);
              if (g) snackMeal.nut = { cal: g.cal, protein: g.protein, fiber: g.fiber };
            }

            setSlotMain(`${pendingCell.dateKey}-${pendingCell.mealType}`, snackMeal);







            saveMeals(); renderPlanner(); closeAll();







          });







          el.appendChild(item);







        });







      }







    }















    // Recipes







    const list = getAllRecipes().filter(r => {

      // Side dishes aren't meals — keep them out of the planner picker.
      if ((window.SIDE_DISH_IDS && window.SIDE_DISH_IDS.has(r.id)) || (r.tags || []).some(t => String(t).toLowerCase() === 'side')) return false;

      // Super Age recipes already appear in their own quick-pick group above.
      if (superAgeList.length && (r.tags || []).map(t => t.toLowerCase()).includes('super-age')) return false;








      if (pickerCategory !== 'all' && r.category !== pickerCategory) return false;










      if (pickerSearch) return recipeMatchesSearch(r, pickerSearch);
      return true;
    });

    // 🥗 Sides — shown under the Sides chip or when a search matches one. If the
    // slot already has a meal, a side is added next to it instead of replacing it.
    const slotKey = pendingCell?.dateKey ? `${pendingCell.dateKey}-${pendingCell.mealType}` : null;
    const slotHasMain = !!(slotKey && meals[slotKey]);
    const isSideRecipe = r => (window.SIDE_DISH_IDS && window.SIDE_DISH_IDS.has(r.id)) || (r.tags || []).some(t => String(t).toLowerCase() === 'side');
    const sideList = (slotKey && (pickerCategory === 'sides' || pickerSearch))
      ? getAllRecipes().filter(r => isSideRecipe(r) && (!pickerSearch || recipeMatchesSearch(r, pickerSearch)))
      : [];

    const sidesFrag = document.createDocumentFragment();
    if (sideList.length) {
      any = true;
      const sHeader = document.createElement('div');
      sHeader.className = 'picker-group-label';
      sHeader.textContent = slotHasMain ? '🥗 Add a side to this meal' : '🥗 Sides';
      sidesFrag.appendChild(sHeader);
      sideList.forEach(r => {
        const item = document.createElement('div');
        item.className = 'picker-item';
        item.innerHTML = `
          <div class="picker-item-emoji">${r.emoji || '🥗'}</div>
          <div class="picker-item-info">
            <div class="picker-item-name">${escHtml(r.name)}</div>
            <div class="picker-item-meta">${slotHasMain ? 'Adds alongside your meal' : 'Side dish'} · ⏱ ${r.time || '—'}</div>
          </div>`;
        item.addEventListener('click', () => {
          addSlotSide(slotKey, r.id);
          saveMeals(); renderPlanner(); closeAll();
        });
        sidesFrag.appendChild(item);
      });
    }
    // While searching, recipes and sides form ONE list ranked by title (see
    // recipeSearchRank). Otherwise sides keep their own group: first when the slot
    // already has a meal, after the recipes when it doesn't.
    const sideIds = new Set(pickerSearch ? sideList.map(r => r.id) : []);
    const shown = pickerSearch
      ? [...list, ...sideList].map((r, i) => ({ r, i, rank: recipeSearchRank(r, pickerSearch) }))
          .sort((a, b) => a.rank - b.rank || a.i - b.i).map(e => e.r)
      : list;
    if (slotHasMain && !pickerSearch) el.appendChild(sidesFrag);
    if (shown.length) {







      if (isSnackSlot) {







        const header = document.createElement('div');







        header.className = 'picker-group-label';







        header.textContent = '🍳 Recipes';







        el.appendChild(header);







      }







      shown.forEach(r => {
        any = true;
        const isUser = r.isCustom === true;
        const asSide = sideIds.has(r.id);
        const item = document.createElement('div');
        item.className = 'picker-item';
        item.innerHTML = `
          <div class="picker-item-emoji">${r.emoji || '🍽️'}</div>
          <div class="picker-item-info">
            <div class="picker-item-name">${isUser ? '<span style="color:#ff7043;font-size:10px;font-weight:800;margin-right:4px">⭐ MINE</span>' : ''}${r.name}</div>
            <div class="picker-item-meta">${asSide ? (slotHasMain ? '🥗 Side · adds alongside your meal · ' : '🥗 Side · ') : ''}⏱ ${r.time || '—'} · Serves ${r.serves || '—'}</div>
          </div>`;
        item.addEventListener('click', () => {
          if (pendingCell?.dateKey) {
            if (asSide) addSlotSide(slotKey, r.id);
            else setSlotMain(`${pendingCell.dateKey}-${pendingCell.mealType}`, { type: 'recipe', id: r.id });
            saveMeals(); renderPlanner(); closeAll();







          } else {







            closeAll(); openRecipeModal(r);







          }







        });







        el.appendChild(item);







      });







    }















    if (!slotHasMain && !pickerSearch) el.appendChild(sidesFrag);
    // A category filter is active — boosters follow that category's recipes.
    if (boostersLast) el.appendChild(boostersFrag);
    el.scrollTop = 0;

    if (!any) {







      el.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted)">No matches found</div>';







    }







  }















  // ── Substitutions ─────────────────────────────────────







  let subsCategory = 'all';















  function renderSubsView() {







    const allSubs = typeof SUBSTITUTIONS !== 'undefined' ? SUBSTITUTIONS : [];







    const q = searchQuery.toLowerCase();















    // Build category filter buttons







    const catsEl = document.getElementById('subs-cats');







    if (catsEl && !catsEl.dataset.built) {







      catsEl.dataset.built = '1';







      const allBtn = document.createElement('button');







      allBtn.className = 'subs-cat-btn active';







      allBtn.textContent = 'All Swaps';







      allBtn.dataset.id = 'all';







      allBtn.addEventListener('click', () => {







        subsCategory = 'all';







        catsEl.querySelectorAll('.subs-cat-btn').forEach(b => b.classList.remove('active'));







        allBtn.classList.add('active');







        renderSubsView();







      });







      catsEl.appendChild(allBtn);















      allSubs.forEach(cat => {







        const btn = document.createElement('button');







        btn.className = 'subs-cat-btn';







        btn.textContent = cat.label;







        btn.dataset.id = cat.id;







        btn.addEventListener('click', () => {







          subsCategory = cat.id;







          catsEl.querySelectorAll('.subs-cat-btn').forEach(b => b.classList.remove('active'));







          btn.classList.add('active');







          renderSubsView();







        });







        catsEl.appendChild(btn);







      });







    }







    // Sync active state if rebuilt







    if (catsEl) {







      catsEl.querySelectorAll('.subs-cat-btn').forEach(b => {







        b.classList.toggle('active', b.dataset.id === subsCategory);







      });







    }















    const grid = document.getElementById('subs-grid');







    if (!grid) return;















    const cats = subsCategory === 'all' ? allSubs : allSubs.filter(c => c.id === subsCategory);







    let html = '';















    cats.forEach(cat => {







      const items = q







        ? cat.items.filter(it =>







            it.avoid.toLowerCase().includes(q) ||







            it.use.toLowerCase().includes(q) ||







            it.note.toLowerCase().includes(q)







          )







        : cat.items;







      if (!items.length) return;















      html += `<div class="subs-section">







        <div class="subs-section-title">${cat.label}</div>







        <div class="subs-cards">







          ${items.map(it => `







            <div class="sub-card">







              <div class="sub-avoid-row">







                <span class="sub-badge avoid">❌ Avoid</span>







                <span class="sub-avoid-text">${it.avoid}</span>







              </div>







              <div class="sub-arrow">↓</div>







              <div class="sub-use-row">







                <span class="sub-badge use">✅ Use Instead</span>







                <span class="sub-use-text">${it.use}</span>







              </div>







              <div class="sub-note">${it.note}</div>







            </div>







          `).join('')}







        </div>







      </div>`;







    });















    grid.innerHTML = html || '<div class="subs-empty">No substitutions match your search.</div>';







  }















  // ── Shopping quantity helpers ────────────────────────















  const FRACTION_GLYPHS = { '½':0.5, '¼':0.25, '¾':0.75, '⅓':1/3, '⅔':2/3, '⅛':0.125, '⅜':0.375, '⅝':0.625, '⅞':0.875 };















  // Fold unicode fractions so "10½ oz" → "10.5 oz" and "½ cup" → "0.5 cup"







  function foldFractions(str) {







    return String(str == null ? '' : str)







      .replace(/(\d+)\s*([½¼¾⅓⅔⅛⅜⅝⅞])/g, (_, d, g) => (parseInt(d, 10) + FRACTION_GLYPHS[g]).toString())







      .replace(/([½¼¾⅓⅔⅛⅜⅝⅞])/g,          (_, g)    => FRACTION_GLYPHS[g].toString());







  }















  // Every spelling of a measuring unit → one canonical token.







  const UNIT_ALIASES = {







    tsp:'tsp', tsps:'tsp', teaspoon:'tsp', teaspoons:'tsp',







    tbsp:'tbsp', tbsps:'tbsp', tbs:'tbsp', tablespoon:'tbsp', tablespoons:'tbsp',







    cup:'cup', cups:'cup',







    pint:'pint', pints:'pint', pt:'pint',







    quart:'quart', quarts:'quart', qt:'quart',







    gallon:'gallon', gallons:'gallon',







    floz:'floz',







    ml:'ml', mls:'ml', milliliter:'ml', milliliters:'ml', millilitre:'ml', millilitres:'ml',







    l:'l', liter:'l', liters:'l', litre:'l', litres:'l',







    g:'g', gram:'g', grams:'g',







    kg:'kg', kilogram:'kg', kilograms:'kg',







    oz:'oz', ounce:'oz', ounces:'oz',







    lb:'lb', lbs:'lb', pound:'lb', pounds:'lb',







    each:'each', medium:'each', large:'each', small:'each',







  };















  const VOLUME_IN_TSP = { tsp:1, tbsp:3, floz:6, cup:48, pint:96, quart:192, gallon:768, ml:0.2028841, l:202.8841 };







  const WEIGHT_IN_OZ  = { oz:1, lb:16, g:0.03527396, kg:35.27396 };















  // Words that count things rather than measure them ("4 cloves", "2 cans").







  // They stay in their own tally so "4 cloves + 1 tsp" never gets silently merged.







  const COUNT_WORDS = new Set([







    'can','tin','jar','packet','package','pack','bag','box','bottle','container','carton','tub',







    'block','loaf','bunch','head','clove','sprig','stalk','rib','slice','sheet','fillet','breast',







    'thigh','strip','ear','stick','bar','scoop','piece','leaf','wedge','handful','pinch','dash',







    'square','round','ball','link','patty','cube','knob','sachet','tray','punnet','portion','serving',







  ]);















  const CONTAINER_RE = 'cans?|tins?|jars?|packets?|packages?|packs?|bags?|boxe?s?|bottles?|containers?|cartons?|tubs?';















  // Any word that means "this is a measurement", used when splitting a quantity







  // off the front of an ingredient name ("1 cup flour" → "1 cup" + "flour").







  function isMeasureWord(word) {







    if (!word) return false;







    const w = word.replace(/\.$/, '');







    return !!UNIT_ALIASES[w] || COUNT_WORDS.has(singularize(w));







  }















  const NUMBER_ATOM = '\\d+\\s*[½¼¾⅓⅔⅛⅜⅝⅞]|[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?';







  // A whole quantity, including a range: "2", "1 1/2", "¼", "2-3", "¼ to ½".







  const NUM_RE = `(?:${NUMBER_ATOM})(?:\\s*(?:-|–|to)\\s*(?:${NUMBER_ATOM}))?`;















  // "1-1/2 cups" means one and a half, not a range.







  function normalizeMixedNumbers(str) {







    return String(str || '').replace(/(\d+)\s*-\s*(\d+\/\d+)/g, '$1 $2');







  }















  // Evaluate one written amount: "2", "1.5", "1/2", "1 1/2" (fractions already folded).







  function evalAmountPart(t) {







    const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);







    if (mixed) return parseInt(mixed[1], 10) + parseInt(mixed[2], 10) / parseInt(mixed[3], 10);







    const frac = t.match(/^(\d+)\/(\d+)$/);







    if (frac) return parseInt(frac[1], 10) / parseInt(frac[2], 10);







    const dec = t.match(/^(\d*\.?\d+)$/);







    return dec ? parseFloat(dec[1]) : null;







  }















  // A range ("2-3 tbsp", "¼ to ½ cup") buys the larger amount.







  function evalAmount(text) {







    const parts = String(text).split(/\s*(?:-|–|to)\s*/).map(evalAmountPart).filter(n => n !== null);







    return parts.length ? Math.max.apply(null, parts) : null;







  }















  // Split "2 tbsp olive oil" into the amount and everything after it.







  function parseAmount(text) {







    const s = foldFractions(normalizeMixedNumbers(text)).toLowerCase();







    const m = s.match(new RegExp(`^\\s*(${NUM_RE})`));







    if (!m) return { num: null, rest: s.trim() };







    return { num: evalAmount(m[1]), rest: s.slice(m[0].length).trim() };







  }















  function parseQtyNum(str) {







    const cleaned = String(str || '').replace(/\([^)]*\)/g, ' ').replace(/\bfl\.?\s*(?:oz|ounces?)\b/gi, 'floz');







    const { num, rest } = parseAmount(cleaned);







    if (num === null) return { num: null, unit: null };















    const firstWord = (rest.replace(/^[^a-z]+/, '').split(/[\s,.]/)[0] || '').replace(/\.$/, '');







    if (!firstWord) return { num, unit: 'each' };







    if (UNIT_ALIASES[firstWord]) return { num, unit: UNIT_ALIASES[firstWord] };







    const singular = singularize(firstWord);







    if (COUNT_WORDS.has(singular)) return { num, unit: singular };







    return { num, unit: 'each' };   // "2 eggs", "1 red onion" — the word is the item, not a unit







  }















  function formatQtyNum(n) {







    if (n === Math.round(n)) return String(Math.round(n));







    const fracs = [[1/8,'⅛'],[1/4,'¼'],[1/3,'⅓'],[3/8,'⅜'],[1/2,'½'],[5/8,'⅝'],[2/3,'⅔'],[3/4,'¾'],[7/8,'⅞']];







    const whole = Math.floor(n), frac = n - whole;







    const closest = fracs.reduce((a,b) => Math.abs(b[0]-frac) < Math.abs(a[0]-frac) ? b : a);







    if (Math.abs(closest[0]-frac) < 0.04) return whole ? `${whole}${closest[1]}` : closest[1];







    return n.toFixed(1);







  }















  function ozToDisplay(oz) {







    if (oz >= 16) {







      const lbs = Math.floor(oz / 16);







      const remOz = Math.round((oz % 16) * 4) / 4;







      if (remOz === 0) return formatQtyNum(lbs) + ' lb';







      return `${lbs} lb ${formatQtyNum(remOz)} oz`;







    }







    return formatQtyNum(Math.round(oz * 4) / 4) + ' oz';







  }















  // Teaspoons back to the friendliest measuring cup/spoon.







  function tspToDisplay(tsp) {







    const cups = tsp / 48;







    // A cup or more always reads as cups; below that only when it lands on a







    // measuring-cup fraction (¼, ⅓, ½, ⅔, ¾) — "6 tbsp" beats "⅜ cup".







    const roundFraction = Math.abs(cups * 12 - Math.round(cups * 12)) < 0.02;







    if (tsp >= 48 || (tsp >= 12 && roundFraction)) {







      return `${formatQtyNum(cups)} cup${cups > 1.005 ? 's' : ''}`;







    }







    if (tsp >= 3) return `${formatQtyNum(tsp / 3)} tbsp`;







    return `${formatQtyNum(Math.round(tsp * 8) / 8)} tsp`;







  }















  function gToOz(grams) {







    const oz = Math.round((grams / 28.3495) * 4) / 4; // nearest ¼ oz







    return ozToDisplay(oz);







  }















  function convertGrams(str) {







    // Strip parenthetical gram annotations like "(44g)" or "(about 40g)"







    let s = String(str || '').replace(/\(\s*(?:about\s*)?\d+\s*g\s*\)/gi, '').trim();







    // "2 × 95g tins/cans" → "2 × 3½ oz cans"







    s = s.replace(/(\d+)\s*[×x]\s*(\d+)\s*g\s*(tin|can)s?/gi, (_, n, g) =>







      `${n} × ${gToOz(+g)} ${+n === 1 ? 'can' : 'cans'}`);







    // "95g tin" or "400g can" → "3½ oz can"







    s = s.replace(/(\d+)\s*g\s*(tin|can)s?/gi, (_, g) => `${gToOz(+g)} can`);







    // "about 20g" → "about ¾ oz"







    s = s.replace(/about\s+(\d+)\s*g\b/gi, (_, g) => `about ${gToOz(+g)}`);







    // Standalone "28g" → "1 oz"







    s = s.replace(/\b(\d+)\s*g\b/gi, (_, g) => gToOz(+g));







    return s;







  }















  // Tidy the amount a recipe wrote for display: "1.5 cups" → "1½ cups",







  // "1/2 cup" → "½ cup". Leaves anything it doesn't recognise alone.







  function prettyQtyText(q) {







    const simpleFrac = (a, b) => (b > 0 && b <= 16 && a < b);







    return String(q || '')







      .replace(/(\d+)\s+(\d+)\/(\d+)/g, (m, a, b, c) => simpleFrac(+b, +c) ? formatQtyNum(+a + +b / +c) : m)







      .replace(/(\d+)\/(\d+)/g,           (m, a, b)    => simpleFrac(+a, +b) ? formatQtyNum(+a / +b)      : m)







      .replace(/\d*\.\d+/g,               m            => formatQtyNum(parseFloat(m)));







  }















  // Scale a written amount for a different number of servings.
  // "1 tsp" ×1.5 → "1½ tsp", "2 tbsp" ×4 → "½ cup", "¼ to ½ cup" ×2 → "½ to 1 cup",
  // "1 (15-ounce) can" ×2 → "2 (15-ounce) can". Anything without a leading
  // number ("to taste", "a pinch", "Juice of 1 lemon") is returned unchanged.
  function scaleQtyText(q, factor) {
    const original = String(q == null ? '' : q);
    if (!factor || Math.abs(factor - 1) < 1e-9) return original;
    const s = foldFractions(normalizeMixedNumbers(original));
    const m = s.match(new RegExp(`^(\\s*)(${NUMBER_ATOM})(?:(\\s*(?:-|–|to)\\s*)(${NUMBER_ATOM}))?`, 'i'));
    if (!m) return original;
    const lo = evalAmountPart(m[2].replace(/\s+/g, ' ').trim());
    const hi = m[4] ? evalAmountPart(m[4].replace(/\s+/g, ' ').trim()) : null;
    if (lo === null || (m[4] && hi === null)) return original;
    const rest = s.slice(m[0].length);
    // A bare spoon/cup measure converts to the friendliest measure: 4 tbsp → ¼ cup.
    const TSP_PER = { tsp: 1, tbsp: 3, cup: 48 };
    const um = rest.match(/^\s*([a-z]+)\.?/i);
    const unit = um && UNIT_ALIASES[um[1].toLowerCase()];
    if (hi === null && TSP_PER[unit]) return tspToDisplay(lo * factor * TSP_PER[unit]) + rest.slice(um[0].length);
    // Weights and volumes round to a measurable amount: eighths below 10, whole numbers above.
    // Things you count (2 chicken breasts, 4 slices, 1 small onion, 1 can) round to what you
    // can actually use: nearest whole from 2 up, nearest half below — never "2⅝ breasts".
    const measured = !!(unit && (VOLUME_IN_TSP[unit] || WEIGHT_IN_OZ[unit]));
    const round = measured
      ? n => n >= 10 ? Math.round(n) : Math.max(Math.round(n * 8) / 8, 0.125)
      : n => n >= 2 ? Math.round(n) : Math.max(Math.round(n * 2) / 2, 0.5);
    const nice = n => formatQtyNum(round(n));
    // Keep the counting word in step with the new number: "1 can" → "2 cans", "4 cloves" → "1 clove".
    const last = round((hi === null ? lo : hi) * factor);
    const fixedRest = rest.replace(/^(\s*(?:\([^)]*\)\s*)?)([a-z]+)\b/, (all, pre, w) => {
      const one = singularize(w);
      return COUNT_WORDS.has(one) ? pre + pluralUnit(one, last > 1 ? 2 : 1) : all;
    });
    return m[1] + nice(lo * factor) + (hi === null ? '' : m[3] + nice(hi * factor)) + fixedRest;
  }
  // Pluralize a counting word for display ("2 cloves", "3 boxes").







  function pluralUnit(unit, n) {







    if (Math.abs(n - 1) < 0.01) return unit;







    if (/(s|x|ch|sh)$/.test(unit)) return unit + 'es';







    if (unit === 'leaf') return 'leaves';







    if (unit === 'loaf') return 'loaves';







    return unit + 's';







  }















  // ── Splitting a quantity out of an ingredient name ───







  //







  // Imported recipes often carry the whole line in `item` with no `qty`







  // ("1 cup shredded parmesan cheese", "2 (14.5 ounce cans) diced tomatoes").







  // Without this the shopping list ends up with rows called "Cup" and







  // "Tablespoons" instead of the food, and unrelated ingredients merge







  // together under those unit names.







  // "14.5 ounce" / "400 g" → a tidy pack size for the shopping line.







  function packSize(text) {







    const m = foldFractions(text).match(/(\d+(?:\.\d+)?)\s*(oz|ounces?|lb|pounds?|g|grams?|kg|ml|l|liters?|litres?)\b/i);







    if (!m) return '';







    const num  = parseFloat(m[1]);







    const unit = UNIT_ALIASES[m[2].toLowerCase()] || m[2].toLowerCase();







    if (WEIGHT_IN_OZ[unit]) return packWeight(num * WEIGHT_IN_OZ[unit]);







    return `${formatQtyNum(num)} ${unit}`;







  }















  function containerWord(text, fallback) {







    const m = String(text || '').match(new RegExp(`\\b(${CONTAINER_RE})\\b`, 'i'));







    return m ? singularize(m[1].toLowerCase()) : fallback;







  }















  // Pack sizes read better as printed on the tin ("20 oz can", not "1 lb 4 oz can").







  function packWeight(oz) {







    return oz >= 32 ? ozToDisplay(oz) : `${formatQtyNum(Math.round(oz * 4) / 4)} oz`;







  }















  // "30g / 2 tbsp ghee" — one amount written two ways; keep the first.







  function collapseDualUnits(text) {







    const m = text.match(new RegExp(







      `^\\s*((?:${NUM_RE})\\s*[a-zA-Z]{1,12}\\.?)(?:\\s+\\/\\s*|\\s*\\/\\s+)(?:${NUM_RE})\\s*[a-zA-Z]{1,12}\\.?\\s+`));







    return m ? `${m[1]} ${text.slice(m[0].length)}` : text;







  }















  function splitEmbeddedQty(qty, item) {







    const text = collapseDualUnits(normalizeMixedNumbers(String(item || '').trim().replace(/^\((\d+)\)\s*/, '$1 ')));







    if (String(qty || '').trim() && String(qty).trim() !== '—') return { qty: String(qty), item: text };







    if (!/^\s*[\d½¼¾⅓⅔⅛⅜⅝⅞]/.test(text)) return { qty: String(qty || ''), item: text };















    // "2 (14.5 ounce cans) diced tomatoes" / "1 (14.5 oz) can crushed tomatoes"







    let m = text.match(new RegExp(`^\\s*(${NUM_RE})\\s*\\(([^)]*)\\)\\s*(${CONTAINER_RE})?\\s*`, 'i'));







    if (m && packSize(m[2])) {







      const container = containerWord(m[3] || m[2], 'package');







      const n = parseQtyNum(m[1]).num || 1;







      return { qty: `${formatQtyNum(n)} × ${packSize(m[2])} ${container}`, item: text.slice(m[0].length).trim() };







    }















    // "1 can (4 ounces) chopped green chiles" / "1 can chopped green chiles (4.5 oz can)"







    m = text.match(new RegExp(`^\\s*(${NUM_RE})\\s*(${CONTAINER_RE})\\s*`, 'i'));







    if (m) {







      const n = parseQtyNum(m[1]).num || 1;







      const container = containerWord(m[2], 'package');







      let rest = text.slice(m[0].length).trim();







      let size = '';







      const leading = rest.match(/^\(([^)]*)\)\s*/);        // "1 can (4 ounces) green chiles"







      if (leading && packSize(leading[1])) { size = packSize(leading[1]); rest = rest.slice(leading[0].length).trim(); }







      if (!size) {                                   // pack size may trail the food name







        const trailing = rest.match(/\(([^)]*)\)\s*$/);







        if (trailing && packSize(trailing[1])) { size = packSize(trailing[1]); rest = rest.slice(0, trailing.index).trim(); }







      }







      return {







        qty:  size ? `${formatQtyNum(n)} × ${size} ${container}` : `${formatQtyNum(n)} ${pluralUnit(container, n)}`,







        item: rest,







      };







    }















    // "1 cup shredded parmesan cheese", "4 cloves garlic, minced", "2 eggs"







    m = text.match(new RegExp(`^\\s*(${NUM_RE})\\s*([a-zA-Z]+\\.?)?\\s*`));







    if (m) {







      const numText = m[1].trim();







      const word    = (m[2] || '').replace(/\.$/, '').toLowerCase();







      if (word && isMeasureWord(word) && !/^(?:of)$/.test(word)) {







        return { qty: `${numText} ${word}`, item: text.slice(m[0].length).trim() };







      }







      // Not a unit — the number counts the food itself ("2 eggs", "1 red onion")







      const rest = text.slice(m[1].length).trim().replace(/^of\s+/i, '');







      return { qty: numText, item: rest };







    }







    return { qty: String(qty || ''), item: text };







  }















  // ── Combining quantities across recipes ──────────────















  const SHOPPING_HINTS = [







    { match:['baby carrot'],        fn: () => '1 bag' },







    { match:['carrot'],             fn: n => n >= 4 ? '1 bag' : null },







    { match:['cherry tomato'],      fn: n => n >= 20 ? '2 pints' : '1 pint' },







    { match:['egg'],                fn: n => n > 6 ? '1 dozen' : '½ dozen' },







    { match:['baby spinach','spinach'], fn: () => '1 bag (5 oz)' },







    { match:['spring onion','green onion','scallion'], fn: () => '1 bunch' },







    { match:['cilantro','coriander'], fn: () => '1 bunch' },







    { match:['parsley'],            fn: () => '1 bunch' },







    { match:['basil'],              fn: () => '1 bunch' },







    { match:['lemon'],              fn: n => `${n} lemon${n>1?'s':''}` },







    { match:['lime'],               fn: n => `${n} lime${n>1?'s':''}` },







    { match:['avocado'],            fn: n => `${n} avocado${n>1?'s':''}` },







    { match:['banana'],             fn: n => n >= 3 ? '1 bunch' : String(n) },







    { match:['bell pepper','capsicum'], fn: n => String(n) },







    { match:['zucchini','courgette'], fn: n => String(n) },







  ];















  // Units that describe "however much you like" rather than an amount.







  const VAGUE_UNITS = new Set(['pinch','dash','splash','drizzle','handful','sprinkle','squeeze','knob']);















  const VAGUE_QTY_RE = /^(to taste|as needed|as required|as desired|to serve|to garnish|for serving|for garnish|optional|a pinch|pinch|a dash|dash|splash|a splash|handful|a handful|some|a few|few|per package|per packet|to top|drizzle|a drizzle|—|-)\b/i;















  // "2 × 14 oz can" / "14 oz can" / "2 x 400g cans" — a packaged product where the







  // pack size matters, so it's tallied by pack rather than converted to ounces.







  function parsePackaged(q) {







    const m = foldFractions(q).match(new RegExp(







      `^(?:(\\d+(?:\\.\\d+)?)\\s*[×x]\\s*)?(\\d+(?:\\.\\d+)?)\\s*(oz|ounces?|lb|pounds?|g|grams?|kg|ml|l|liters?|litres?)\\s*(${CONTAINER_RE})\\b`, 'i'));







    if (!m) return null;







    const unit = UNIT_ALIASES[m[3].toLowerCase()] || m[3].toLowerCase();







    const size = WEIGHT_IN_OZ[unit]







      ? packWeight(parseFloat(m[2]) * WEIGHT_IN_OZ[unit])







      : `${formatQtyNum(parseFloat(m[2]))} ${unit}`;







    return { count: m[1] ? parseFloat(m[1]) : 1, desc: `${size} ${containerWord(m[4], 'can')}` };







  }















  // Add up every quantity recorded for one shopping item. Amounts that measure







  // the same way are summed (all volumes together, all weights together); the







  // rest are kept side by side so nothing is dropped.







  function getShoppingDisplay(itemName, qtys) {







    const totals   = { volume: 0, weight: 0, count: 0 };







    const seenKind = {};







    const unitTotals = {};   // "clove" → 4







    const packTotals = {};   // "14 oz can" → 2







    const texts = [];















    (qtys || []).forEach(raw => {







      const q = String(raw || '').trim();







      if (!q || q === '—' || q === '-') return;







      if (VAGUE_QTY_RE.test(q)) { texts.push(q.toLowerCase()); return; }















      const pack = parsePackaged(q);







      if (pack) { packTotals[pack.desc] = (packTotals[pack.desc] || 0) + pack.count; return; }















      const { num, unit } = parseQtyNum(q);







      if (num === null) { texts.push(q.toLowerCase()); return; }















      if (VOLUME_IN_TSP[unit] != null)      { totals.volume += num * VOLUME_IN_TSP[unit]; seenKind.volume = true; }







      else if (WEIGHT_IN_OZ[unit] != null)  { totals.weight += num * WEIGHT_IN_OZ[unit];  seenKind.weight = true; }







      else if (unit === 'each' || !unit)    { totals.count  += num;                        seenKind.count  = true; }







      else if (VAGUE_UNITS.has(unit))       { texts.push(pluralUnit(unit, num)); }







      else                                  { unitTotals[unit] = (unitTotals[unit] || 0) + num; }







    });















    const parts = [];







    Object.entries(packTotals).forEach(([desc, n]) =>







      parts.push(n === 1 ? desc : `${formatQtyNum(n)} × ${desc}`));







    if (seenKind.count)  parts.push(countDisplay(itemName, totals.count));







    if (seenKind.weight) parts.push(ozToDisplay(totals.weight));







    if (seenKind.volume) parts.push(tspToDisplay(totals.volume));







    Object.entries(unitTotals).forEach(([unit, n]) =>







      parts.push(`${formatQtyNum(n)} ${pluralUnit(unit, n)}`));















    if (!parts.length) {







      const unique = [...new Set(texts)];







      if (unique.some(t => /to taste/.test(t))) return 'to taste';







      return unique.length ? unique.slice(0, 2).join(' + ') : '—';







    }







    return parts.join(' + ');







  }















  // A plain count, nudged into how you'd actually buy it ("1 bunch", "1 dozen").







  function countDisplay(itemName, total) {







    const nameLower = (itemName || '').toLowerCase();







    for (const hint of SHOPPING_HINTS) {







      if (hint.match.some(m => nameLower.includes(m))) {







        const h = hint.fn(Math.ceil(total));







        if (h) return h;







      }







    }







    return formatQtyNum(total);







  }















  // ── Shopping List ─────────────────────────────────────















  function getShoppingChecksKey(weekKey) {







    return `fodmap-shopping-checks-${weekKey}`;







  }















  function loadShoppingChecks(weekKey) {







    try { return JSON.parse(localStorage.getItem(getShoppingChecksKey(weekKey)) || '[]'); }







    catch(e) { return []; }







  }















  function saveShoppingChecks(weekKey, checked) {







    try { localStorage.setItem(getShoppingChecksKey(weekKey), JSON.stringify(checked)); }







    catch(e) {}







  }















  // How an ingredient is prepared — never part of what you put in the basket.







  // Words that change the product itself (ground, smoked, toasted, roasted,







  // salted, whole) are deliberately NOT here.







  const PREP_WORDS_LIST = [







    'sliced','diced','chopped','minced','crushed','peeled','grated','shredded','julienned','halved',







    'quartered','cubed','crumbled','mashed','trimmed','stemmed','seeded','deseeded','pitted','zested',







    'juiced','squeezed','beaten','whisked','softened','melted','divided','separated','cut','broken',







    'snapped','shaved','torn','rinsed','drained','undrained','thawed','warmed','chilled','packed',







    'cooked','uncooked','boiled','hard-boiled','soft-boiled','fried','poached','scrambled','steamed',







    'thinly','thickly','roughly','finely','coarsely','lightly','freshly','well','about','optional',







    'deveined','shelled','husked','scrubbed','removed','discarded','reserved','defrosted','sifted',







    'spooned','leveled','levelled','more','extra',







    'plus','preferably','wedges','wedge','rounds','slices','lengthways','lengthwise','garnish',







  ];







  const PREP_ALT = PREP_WORDS_LIST.join('|');















  // A trailing clause that starts with a prep word describes the prep, e.g.







  // "carrots, peeled and cut into sticks" → carrots.







  const TRAILING_PREP = new RegExp(`[,;]\\s*(?:${PREP_ALT})\\b.*$`, 'i');







  // …and one that only ends in a prep word: "peppers, seeds and ribs removed".







  const TRAILING_PREP_END = new RegExp(`[,;]\\s*[^,;]*\\b(?:${PREP_ALT})\\s*$`, 'i');







  // Usage clauses: "…, for the pan", "…, to serve", "… per person".







  const USAGE_CLAUSE  = new RegExp(`[,;(]?\\s*\\b(?:for|to serve|to garnish|to taste|to top|to finish|per|plus)\\b.*$`, 'i');







  // Leading words that describe size/freshness/prep but not what you buy.







  const LEADING_QUALIFIERS = new RegExp(







    `^\\s*(?:baby|fresh|ripe|lean|extra-lean|smooth|crunchy|boneless|skinless|jumbo|extra-large|` +







    `large|small|medium|${PREP_ALT})\\s+`, 'i');















  // Reduce a head-noun to singular so "eggs" == "egg", "tomatoes" == "tomato"







  const IRREGULAR_PLURALS = { leaves:'leaf', loaves:'loaf', halves:'half', knives:'knife', shelves:'shelf' };















  function singularize(w) {







    if (!w || w.length <= 3) return w;







    if (IRREGULAR_PLURALS[w]) return IRREGULAR_PLURALS[w];







    if (/(ss|us|is|os)$/.test(w)) return w;            // asparagus, hummus, couscous, molasses







    if (/ies$/.test(w)) return w.replace(/ies$/, 'y'); // berries → berry







    if (/(ch|sh|x)es$/.test(w)) return w.replace(/es$/, ''); // boxes → box, dishes → dish







    if (/oes$/.test(w)) return w.replace(/oes$/, 'o'); // tomatoes → tomato, potatoes → potato







    if (/s$/.test(w))  return w.replace(/s$/, '');     // eggs → egg, carrots → carrot







    return w;







  }















  // Strip qty/prep/usage descriptors down to the base ingredient, but keep plural







  // form (used for the display label so the header reads naturally, e.g. "Carrots").







  function stripIngredientDescriptors(name) {







    let s = decodeEntities(String(name || '')).toLowerCase();







    s = s.replace(/[*|]+/g, ' ');







    s = s.replace(/^\s*\d+([.\/]\d+)?\s+/, '');   // a leading count the split didn't take ("2 eggs")







    const noParens = stripParens(s);           // strip (garnish), (optional), (about 2 tbsp) etc.







    s = noParens.trim() ? noParens : s.replace(/[()]/g, ' ');   // …unless that's the whole name







    s = trimClause(s, TRAILING_PREP);          // ", finely chopped", "; peeled and diced"







    s = trimClause(s, TRAILING_PREP_END);      // ", seeds and ribs removed"







    s = trimClause(s, USAGE_CLAUSE);           // "for toast", "per person", "plus extra"







    s = stripAlternative(s);                   // "almond milk or oat milk" → almond milk















    // A stray unit at the front means the quantity wasn't split off cleanly







    // ("handful of baby spinach", "pinch of sea salt").







    const words = s.trim().split(/\s+/);







    while (words.length > 1 && (isMeasureWord(words[0]) || /^\d+([.\/]\d+)?$/.test(words[0])







                                || words[0] === 'of' || words[0] === 'from')) words.shift();







    s = words.join(' ');















    // Drop leading size/freshness/prep words: "baby bok choy" → "bok choy",







    // "1 cup shredded parmesan cheese" (already split) → "parmesan cheese".







    let prev;







    do {







      prev = s;







      s = trimClause(s, LEADING_QUALIFIERS);







      s = trimClause(s, /^\s*(?:and|&|,)\s+/);   // "peeled and deveined shrimp" → "shrimp"







    } while (s !== prev);















    return s.replace(/^[,;.\s]+|[,;.\s]+$/g, '').replace(/\s+/g, ' ').trim();







  }















  // Imported recipes carry HTML entities ("&nbsp;", "&#8217;") in their text.







  function decodeEntities(str) {







    return String(str || '')







      .replace(/&nbsp;?/gi, ' ')







      .replace(/&amp;/gi, '&')







      .replace(/&(?:#8217|#39|rsquo|lsquo);/gi, "'")







      .replace(/&(?:#8211|#8212|ndash|mdash);/gi, '-')







      .replace(/&frac12;/gi, '½').replace(/&frac14;/gi, '¼').replace(/&frac34;/gi, '¾')







      .replace(/&[a-z]+\d*;/gi, ' ')







      .replace(/&#\d+;/g, ' ');







  }















  // Remove parentheticals, innermost first so nested notes leave nothing behind.







  function stripParens(s) {







    let prev, out = String(s || '');







    do { prev = out; out = out.replace(/\([^()]*\)/g, ' '); } while (out !== prev);







    return out.replace(/[()]/g, ' ').replace(/\s+/g, ' ');







  }















  // "lactose-free milk or almond milk" → "lactose-free milk" (same thing, two ways),







  // but "chicken or seafood broth" is left alone — dropping "broth" would lose the food.







  function stripAlternative(s) {







    const m = s.match(/^(.*?\S)\s*,?\s+or\s+(\S.*)$/i);







    if (!m) return s;







    const headOf = t => (t.trim().split(/\s+/).pop() || '');







    return headOf(m[1]) && headOf(m[1]) === headOf(m[2]) ? m[1].trim() : s;







  }















  // Apply a clause-stripping pattern, but never let it delete the whole name.







  function trimClause(s, re) {







    const out = s.replace(re, ' ').replace(/\s+/g, ' ').trim();







    return out ? out : s;







  }















  function singularizeHead(s) {







    if (!s) return s;







    const w = s.split(' ');







    w[w.length - 1] = singularize(w[w.length - 1]);







    return w.join(' ');







  }















  // Collapse pure salt/pepper seasoning lines ("salt and black pepper",







  // "sea salt & cracked pepper") to one canonical label. Returns null for







  // anything that isn't purely salt and/or pepper — so "bell pepper",







  // "black beans", "salt …and fresh lemon juice" are left alone.







  function canonicalSeasoning(base) {







    const t = base







      .replace(/\b(sea|kosher|table|flaky|fine|coarse|ground|freshly|cracked|black|white|pink|himalayan|rock)\b/g, ' ')







      .replace(/\b(and|or)\b/g, ' ')







      .replace(/[,&]/g, ' ')







      .replace(/\s+/g, ' ').trim();







    const tokens = t.split(' ').filter(Boolean);







    if (!tokens.length || !tokens.every(tok => tok === 'salt' || tok === 'pepper')) return null;







    const hasSalt = tokens.includes('salt'), hasPepper = tokens.includes('pepper');







    if (hasSalt && hasPepper) return 'salt and pepper';







    return hasSalt ? 'salt' : 'pepper';







  }















  // The merge identity: a canonical seasoning, or the base with its head noun







  // singularized so "egg" == "eggs", "carrot" == "carrots". Different ingredients stay distinct.







  function normalizeIngredientKey(name) {







    const base = stripIngredientDescriptors(name);







    return canonicalSeasoning(base) || singularizeHead(base);







  }















  // Detect the product form so fresh / canned / frozen / dried stay distinct







  // ("fresh corn" vs "canned corn" vs "frozen corn" are different things to buy).







  function ingredientForm(itemMain, qtyLower) {







    if ((/\bcanned\b|\btinned\b/.test(itemMain) || /\btins?\b|\bcans?\b/.test(qtyLower)) && !/not\s+canned/.test(itemMain)) return 'canned';







    if (/\bfrozen\b/.test(itemMain))             return 'frozen';







    if (/\b(dried|dehydrated)\b/.test(itemMain)) return 'dried';







    if (/\bjarred\b/.test(itemMain))             return 'jarred';







    if (/\bpickled\b/.test(itemMain))            return 'pickled';







    return '';







  }















  // Different names for the same thing → one canonical label.







  const INGREDIENT_SYNONYMS = [







    { canon: 'green onions', re: /\b(scallions?|green onions?|spring onions?)\b/ },







    { canon: 'garlic',       re: /^(?:garlic cloves?|cloves? (?:of )?garlic|garlic bulbs?|garlic)$/ },







    { canon: 'olive oil',    re: /^(?:extra[- ]virgin olive oil|evoo|olive oil)$/ },







    { canon: 'chickpeas',    re: /^(?:chickpeas?|garbanzo beans?)$/ },







    { canon: 'cilantro',     re: /^(?:cilantro|fresh coriander|coriander leaves|cilantro leaves)$/ },







    { canon: 'bell peppers', re: /^(?:bell peppers?|capsicums?)$/ },







    { canon: 'zucchini',     re: /^(?:zucchinis?|courgettes?)$/ },







    { canon: 'eggplant',     re: /^(?:eggplants?|aubergines?)$/ },







    { canon: 'shrimp',       re: /^(?:shrimps?|prawns?)$/ },







    { canon: 'ground beef',  re: /^(?:ground beef|beef mince|minced beef)$/ },







    { canon: 'ground turkey',re: /^(?:ground turkey|turkey mince|minced turkey)$/ },







    { canon: 'heavy cream',  re: /^(?:heavy (?:whipping )?cream|double cream|thickened cream)$/ },







  ];















  function applyIngredientSynonym(base) {







    for (const s of INGREDIENT_SYNONYMS) if (s.re.test(base)) return s.canon;







    return base;







  }















  // Returns { key, label } for the shopping list: a merge key and a display name,







  // with any product form (canned/frozen/dried/…) preserved as a prefix.







  function shoppingIdentity(item, qty) {







    // "canned or frozen" / "fresh or frozen" → keep the first form







    const raw  = String(item || '').toLowerCase().replace(/\b(fresh|canned|tinned|frozen|dried|jarred|pickled)\s+or\s+(fresh|canned|tinned|frozen|dried|jarred|pickled)\b/g, '$1');







    const main = raw.replace(/\([^)]*\)/g, ' ');     // form from the main text/qty, ignoring notes like "(or 1 tsp dried)"







    let form = ingredientForm(main, String(qty || '').toLowerCase());







    if (!form) {                                     // …but do honour a parenthetical that *is* a form, e.g. "(canned, full-fat)"







      for (const p of (raw.match(/\(([^)]*)\)/g) || [])) {







        const inner = p.slice(1, -1).trim();







        if (/^(canned|tinned|frozen|dried|dehydrated|jarred|pickled)\b/.test(inner)) { form = ingredientForm(inner, ''); break; }







      }







    }















    const base = applyIngredientSynonym(stripIngredientDescriptors(raw)







      .replace(/\b(canned|tinned|frozen|dried|dehydrated|jarred|pickled)\b/g, ' ')







      .replace(/^\s*or\s+|\s+or\s*$/g, '')







      .replace(/[,;.\s]+$/, '')







      .replace(/\s+/g, ' ').trim());















    const canon = canonicalSeasoning(base);







    if (canon) return { key: canon, label: prettyIngredientName(canon) };















    const simple = base && !/[,&]| and /.test(base);   // don't prefix forms onto compound lines







    const label  = (form && simple) ? `${form} ${base}` : base;







    const key    = (form && simple ? `${form} ` : '') + singularizeHead(base);







    return { key, label: prettyIngredientName(label) };







  }















  // Title-case the first letter for a clean display name ("carrots" → "Carrots")







  function prettyIngredientName(label) {







    return label ? label.charAt(0).toUpperCase() + label.slice(1) : label;







  }















  function cleanIngredientName(name) {







    return String(name || '')







      .replace(/\(.*?\)/g, '')   // strip parentheticals







      .replace(/[,;]+$/, '')







      .trim();







  }















  // Link-only recipes carry a placeholder line instead of real ingredients.







  function isRecipePlaceholder(item, qty) {







    if (String(qty || '').trim()) return false;







    return /see the original recipe|full recipe lives|full ingredient list/i.test(String(item || ''));







  }















  // Section headings inside an ingredient list ("For the dough:", "Per burrito:")







  // are not things to buy.







  function isSectionHeading(item, qty) {







    const t = String(item || '').trim();







    if (!t) return true;







    const q = String(qty || '').trim();







    if (q && q !== '—' && q !== '-') return false;







    return /:\s*$/.test(t) || /^(?:for the|for each|per)\b[^:]*:?$/i.test(t);







  }















  // Every ingredient of every recipe planned this week, merged into one row per







  // thing to buy. Returns the rows plus anything that couldn't be expanded into







  // ingredients, so the list can still mention it.







  function collectShoppingItems(days) {







    const ingredientMap = {};







    const customMeals   = [];







    const missing       = [];







    const noIngredients = [];















    days.forEach(d => {







      MEAL_TYPES.forEach(m => {







        const slotMeal = meals[`${d.key}-${m.id}`];







        if (!slotMeal) return;
        // The slot's main meal plus any sides planned with it.
        [slotMeal, ...slotSides(slotMeal).map(id => ({ type: 'recipe', id }))].forEach(meal => {







        if (meal.type !== 'recipe') {







          if (meal.text && !customMeals.includes(meal.text)) customMeals.push(meal.text);







          return;







        }







        const recipe = getAllRecipes().find(r => r.id === meal.id);







        if (!recipe) { if (!missing.includes(meal.id)) missing.push(meal.id); return; }















        // Buy for the servings planned on this meal (sides use the recipe as written).
        const factor = (meal.serves && recipe.serves) ? meal.serves / recipe.serves : 1;
        let added = 0;







        (recipe.ingredients || []).forEach(ing => {







          if (!ing || typeof ing.item !== 'string') return;







          if (ing.item === '—' || isSectionHeading(ing.item, ing.qty)) return;







          if (isRecipePlaceholder(ing.item, ing.qty)) return;















          const split = splitEmbeddedQty(ing.qty, ing.item);







          if (!split.item) return;















          const { key, label } = shoppingIdentity(split.item, split.qty);







          // Never drop a line: fall back to the ingredient text as written.







          const fallback = cleanIngredientName(split.item) || split.item.replace(/\s+/g, ' ').trim()







                        || cleanIngredientName(ing.item)   || String(ing.item).trim();







          const k   = key   || fallback.toLowerCase();







          const lab = label || prettyIngredientName(fallback);







          if (!k) return;















          if (!ingredientMap[k]) {







            ingredientMap[k] = { name: lab, lines: [] };







          } else if (/s$/.test(lab) && !/s$/.test(ingredientMap[k].name)) {







            ingredientMap[k].name = lab;   // prefer a plural label ("Carrots")







          }







          ingredientMap[k].lines.push({







            qty:    prettyQtyText(convertGrams(scaleQtyText(split.qty || '', factor))),







            recipe: factor !== 1 ? `${recipe.name} (×${meal.serves} servings)` : recipe.name,







          });







          added++;







        });







        if (!added && !noIngredients.includes(recipe.name)) noIngredients.push(recipe.name);
        });
      });







    });















    // Sort: ingredients with quantities first, then "to taste" type items







    const items = Object.values(ingredientMap).sort((a, b) => {







      const aHasQty = a.lines.some(l => l.qty && !VAGUE_QTY_RE.test(l.qty.trim()));







      const bHasQty = b.lines.some(l => l.qty && !VAGUE_QTY_RE.test(l.qty.trim()));







      if (aHasQty && !bHasQty) return -1;







      if (!aHasQty && bHasQty) return 1;







      return a.name.localeCompare(b.name);







    });















    return { items, customMeals, missing, noIngredients };







  }















  function openShoppingList() {







    const days = getWeekDays();







    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];







    const weekTitle = `${days[0].date} ${months[days[0].month-1]} – ${days[6].date} ${months[days[6].month-1]}`;







    const weekKey = days[0].key;















    const { items, customMeals, missing, noIngredients } = collectShoppingItems(days);







    const checked = new Set(loadShoppingChecks(weekKey));















    function buildItemHtml(ing, i) {







      const isChecked = checked.has(i);







      const total = getShoppingDisplay(ing.name, ing.lines.map(l => l.qty));















      // Collapse identical recipe lines, but keep a count so a recipe that calls







      // for the same thing twice still shows up as ×2.







      const order = [], byLine = new Map();







      ing.lines.forEach(l => {







        const k = `${l.qty}||${l.recipe}`;







        if (!byLine.has(k)) { byLine.set(k, { ...l, times: 0 }); order.push(k); }







        byLine.get(k).times++;







      });







      const uniqueLines = order.map(k => byLine.get(k));















      // Always show which recipe(s) each ingredient is for. Repeat the amount







      // whenever it adds something — several recipes, a repeat within one recipe,







      // or a per-recipe amount that reads differently from the combined total.







      const showQty = uniqueLines.length > 1 || uniqueLines.some(l => l.times > 1 || (l.qty || '').trim() !== total);







      const breakdownHtml = `<div class="si-breakdown">${uniqueLines.map(l => {







        const qty = showQty ? (l.qty || '').trim() : '';







        const label = qty ? escHtml(qty) + (l.times > 1 ? ` ×${l.times}` : '') : '';







        return `<div class="si-line">${label ? `<span class="si-line-qty">${label}</span>` : ''}<span class="si-line-recipe">— ${escHtml(l.recipe)}</span></div>`;







      }).join('')}</div>`;















      return `<div class="shopping-item${isChecked ? ' checked' : ''}" data-si="${i}">







        <div class="shopping-checkbox"></div>







        <div class="si-body">







          <div class="si-top">







            <span class="si-name">${escHtml(ing.name)}</span>







            <span class="si-total">${escHtml(total)}</span>







          </div>







          ${breakdownHtml}







        </div>







      </div>`;







    }















    const extras = [];







    if (customMeals.length) {







      extras.push(`<div class="shopping-note"><strong>Also planned (your own meals — no ingredient list):</strong><br>${customMeals.map(escHtml).join(' · ')}</div>`);







    }







    if (noIngredients.length) {







      extras.push(`<div class="shopping-note"><strong>No ingredient list saved for:</strong><br>${noIngredients.map(escHtml).join(' · ')}<br>Open the recipe to see what it needs.</div>`);







    }







    if (missing.length) {







      extras.push(`<div class="shopping-note">${missing.length} planned meal${missing.length > 1 ? 's are' : ' is'} no longer in your recipes, so nothing was added for ${missing.length > 1 ? 'them' : 'it'}.</div>`);







    }















    let content = (items.length || extras.length)







      ? `<div class="shopping-list-head">







           <div class="shopping-week-title">Week of ${weekTitle}</div>







           <button class="action-btn" id="uncheck-all-btn" style="background:var(--bg);color:var(--text)">↺ Uncheck All</button>







         </div>` +







        `<div class="shopping-count">${items.length} item${items.length === 1 ? '' : 's'} to buy</div>` +







        items.map((ing, i) => buildItemHtml(ing, i)).join('') +







        extras.join('')







      : `<div class="shopping-empty">No recipes planned this week.<br>Add meals to your planner first!</div>`;















    document.getElementById('shopping-content').innerHTML = content;







    document.getElementById('shopping-close').onclick = closeAll;















    document.querySelectorAll('.shopping-item').forEach(el => {







      el.addEventListener('click', () => {







        el.classList.toggle('checked');







        const si = parseInt(el.dataset.si, 10);







        if (el.classList.contains('checked')) checked.add(si);







        else checked.delete(si);







        saveShoppingChecks(weekKey, [...checked]);







      });







    });















    const uncheckBtn = document.getElementById('uncheck-all-btn');







    if (uncheckBtn) uncheckBtn.addEventListener('click', () => {







      checked.clear();







      saveShoppingChecks(weekKey, []);







      document.querySelectorAll('.shopping-item.checked').forEach(el => el.classList.remove('checked'));







    });















    openOverlay(shoppingOverlay);







  }















  // ── Persistence ───────────────────────────────────────







  function saveMeals() {







    try { localStorage.setItem('fodmap-meals', JSON.stringify(meals)); } catch(e) {}







    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();







  }







  function loadMeals() {
    let m;
    try { m = JSON.parse(localStorage.getItem('fodmap-meals') || '{}'); } catch(e) { return {}; }
    if (m && typeof m === 'object') {
      Object.values(m).forEach(meal => { if (meal && meal.type === 'recipe') meal.id = resolveRecipeId(meal.id); });
    }
    return m || {};
  }















  // ══════════════════════════════════════════







  //  ⑤  MY FINDS







  // ══════════════════════════════════════════







  const FINDS_CATEGORIES = [







    { id: 'all',         label: 'All',                emoji: '📍' },







    { id: 'bread',       label: 'Bread & Grains',     emoji: '🍞' },







    { id: 'dairy',       label: 'Dairy & Alternatives', emoji: '🥛' },







    { id: 'condiments',  label: 'Condiments & Sauces', emoji: '🫙' },







    { id: 'pasta',       label: 'Pasta & Rice',        emoji: '🍝' },







    { id: 'protein',     label: 'Meat & Protein',      emoji: '🥩' },







    { id: 'snacks',      label: 'Snacks',               emoji: '🥕' },







    { id: 'produce',     label: 'Produce',              emoji: '🥦' },







    { id: 'beverages',   label: 'Beverages',            emoji: '☕' },







    { id: 'supplements', label: 'Supplements',          emoji: '💊' },







    { id: 'other',       label: 'Other',                emoji: '📦' },







  ];















  let findsCategory = 'all';







  let editingFindId  = null;















  function getFinds() {







    try { return JSON.parse(localStorage.getItem('fodmap-finds') || '[]'); }







    catch(e) { return []; }







  }







  function saveFinds(list) {







    try { localStorage.setItem('fodmap-finds', JSON.stringify(list)); }







    catch(e) {}







    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();







  }







  function genFindId() {







    return 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);







  }















  (function initFinds() {







    // Category filter bar







    const catsEl = document.getElementById('finds-cats');







    if (catsEl) {







      FINDS_CATEGORIES.forEach(c => {







        const btn = document.createElement('button');







        btn.className = 'finds-cat-btn' + (c.id === 'all' ? ' active' : '');







        btn.dataset.id = c.id;







        btn.textContent = c.id === 'all' ? '📍 All' : `${c.emoji} ${c.label}`;







        btn.addEventListener('click', () => {







          findsCategory = c.id;







          catsEl.querySelectorAll('.finds-cat-btn').forEach(b => b.classList.remove('active'));







          btn.classList.add('active');







          renderFindsView();







        });







        catsEl.appendChild(btn);







      });







    }















    document.getElementById('add-find-btn').addEventListener('click', () => openFindForm(null));















    // Form modal wiring







    const overlay = document.getElementById('find-form-overlay');







    overlay.addEventListener('click', e => { if (e.target === overlay) closeFindForm(); });







    document.getElementById('find-form-close').addEventListener('click', closeFindForm);







    document.getElementById('ff-cancel-btn').addEventListener('click', closeFindForm);







    document.getElementById('ff-save-btn').addEventListener('click', saveFindEntry);







    document.getElementById('ff-delete-btn').addEventListener('click', () => {







      if (editingFindId && confirm('Delete this find?')) {







        const list = getFinds().filter(f => f.id !== editingFindId);







        saveFinds(list);







        closeFindForm();







        renderFindsView();







      }







    });







  })();















  function openFindForm(find) {







    editingFindId = find ? find.id : null;







    document.getElementById('find-form-title').textContent = find ? '✏️ Edit Find' : '📍 Add a Find';







    document.getElementById('ff-food').value     = find ? find.food  : '';







    document.getElementById('ff-brand').value    = find ? find.brand : '';







    document.getElementById('ff-store').value    = find ? find.store : '';







    document.getElementById('ff-notes').value    = find ? find.notes : '';







    document.getElementById('ff-category').value = find ? (find.category || 'other') : 'other';







    document.getElementById('ff-delete-btn').classList.toggle('hidden', !find);







    openOverlay(document.getElementById('find-form-overlay'));







    setTimeout(() => document.getElementById('ff-food').focus(), 100);







  }















  function closeFindForm() {







    document.getElementById('find-form-overlay').classList.add('hidden');







    document.body.style.overflow = '';







    editingFindId = null;







  }















  function saveFindEntry() {







    const food  = document.getElementById('ff-food').value.trim();







    const store = document.getElementById('ff-store').value.trim();







    if (!food) { document.getElementById('ff-food').focus(); return; }







    if (!store) { document.getElementById('ff-store').focus(); return; }







    const entry = {







      id:       editingFindId || genFindId(),







      food,







      brand:    document.getElementById('ff-brand').value.trim(),







      store,







      category: document.getElementById('ff-category').value,







      notes:    document.getElementById('ff-notes').value.trim(),







    };







    const list = getFinds();







    const idx = list.findIndex(f => f.id === entry.id);







    if (idx >= 0) list[idx] = entry;







    else list.unshift(entry);







    saveFinds(list);







    closeFindForm();







    renderFindsView();







  }















  function renderFindsView() {







    // Sync category buttons







    const catsEl = document.getElementById('finds-cats');







    if (catsEl) {







      catsEl.querySelectorAll('.finds-cat-btn').forEach(b =>







        b.classList.toggle('active', b.dataset.id === findsCategory));







    }















    const grid   = document.getElementById('finds-grid');







    const noRes  = document.getElementById('finds-no-results');







    if (!grid) return;















    const q = searchQuery.toLowerCase();







    let list = getFinds();







    if (findsCategory !== 'all') list = list.filter(f => f.category === findsCategory);







    if (q) list = list.filter(f =>







      f.food.toLowerCase().includes(q) ||







      f.brand.toLowerCase().includes(q) ||







      f.store.toLowerCase().includes(q) ||







      f.notes.toLowerCase().includes(q)







    );















    if (!list.length) {







      grid.innerHTML = '';







      noRes.classList.remove('hidden');







      return;







    }







    noRes.classList.add('hidden');















    const catMap = {};







    FINDS_CATEGORIES.forEach(c => { catMap[c.id] = c; });















    grid.innerHTML = list.map(f => {







      const cat = catMap[f.category] || catMap['other'];







      return `







        <div class="find-card" data-id="${f.id}">







          <div class="find-card-top">







            <span class="find-cat-badge">${cat.emoji} ${cat.label}</span>







            <button class="find-edit-btn" title="Edit" data-id="${f.id}">✏️</button>







          </div>







          <div class="find-food">${f.food}</div>







          ${f.brand ? `<div class="find-brand">🏷️ ${f.brand}</div>` : ''}







          <div class="find-store">📍 ${f.store}</div>







          ${f.notes ? `<div class="find-notes">${f.notes}</div>` : ''}







        </div>`;







    }).join('');















    grid.querySelectorAll('.find-edit-btn').forEach(btn => {







      btn.addEventListener('click', () => {







        const find = getFinds().find(f => f.id === btn.dataset.id);







        if (find) openFindForm(find);







      });







    });







  }















  // ══════════════════════════════════════════







  //  ⑦  RECIPE CHECKER







  // ══════════════════════════════════════════







  (function initChecker() {







    const analyzeBtn = document.getElementById('checker-analyze-btn');







    const clearBtn2  = document.getElementById('checker-clear-btn');







    const textarea   = document.getElementById('checker-textarea');







    if (!analyzeBtn) return;







    analyzeBtn.addEventListener('click', () => {







      const text = textarea.value.trim();







      if (!text) {







        document.getElementById('checker-results').innerHTML =







          '<div class="checker-empty">Paste at least one ingredient above, then click Analyze.</div>';







        return;







      }







      renderCheckerResults(analyzeRecipe(text));







    });







    clearBtn2.addEventListener('click', () => {







      textarea.value = '';







      document.getElementById('checker-results').innerHTML = '';







    });







  })();















  function analyzeRecipe(text) {







    if (typeof FODMAP_ANALYZER === 'undefined') return [];







    const lines = text.split('\n').map(l => l.trim().toLowerCase()).filter(Boolean);







    const found = {};















    lines.forEach(line => {







      FODMAP_ANALYZER.forEach(entry => {







        // Skip if already matched this entry







        if (found[entry.name]) return;







        // Check excludes first — if any exclude phrase is in the line, skip







        const excluded = (entry.exclude || []).some(ex => line.includes(ex.toLowerCase()));







        if (excluded) return;







        // Check if any trigger appears in the line







        const triggered = entry.triggers.some(t => line.includes(t.toLowerCase()));







        if (triggered) {







          found[entry.name] = { ...entry, matchedLine: line };







        }







      });







    });















    const results = Object.values(found);







    // Sort high verdict first, then moderate







    results.sort((a, b) => {







      if (a.verdict === b.verdict) return 0;







      return a.verdict === 'high' ? -1 : 1;







    });







    return results;







  }















  function renderCheckerResults(results) {







    const el = document.getElementById('checker-results');







    if (!el) return;















    if (!results.length) {







      el.innerHTML = `







        <div class="checker-verdict checker-verdict-safe">







          <div class="checker-verdict-icon">✅</div>







          <div>







            <div class="checker-verdict-title">Looks Good!</div>







            <div class="checker-verdict-sub">No high-FODMAP ingredients detected in this recipe. Enjoy!</div>







          </div>







        </div>`;







      return;







    }















    const high     = results.filter(r => r.verdict === 'high');







    const moderate = results.filter(r => r.verdict === 'moderate');















    const verdictClass = high.length ? 'checker-verdict-danger' : 'checker-verdict-warn';







    const verdictIcon  = high.length ? '🚫' : '⚠️';







    const verdictTitle = high.length







      ? `${high.length} High-FODMAP Ingredient${high.length > 1 ? 's' : ''} Found`







      : `${moderate.length} Ingredient${moderate.length > 1 ? 's' : ''} Need${moderate.length === 1 ? 's' : ''} Portion Control`;







    const verdictSub = high.length







      ? `This recipe needs substitutions before it's FODMAP-safe. See the fixes below.`







      : `This recipe may be okay in small portions. Watch the amounts listed below.`;















    const cardHtml = results.map(r => {







      const isHigh = r.verdict === 'high';







      return `







        <div class="checker-flag-card ${isHigh ? 'flag-high' : 'flag-moderate'}">







          <div class="checker-flag-top">







            <span class="checker-flag-emoji">${r.emoji}</span>







            <div class="checker-flag-name-wrap">







              <span class="checker-flag-name">${r.name}</span>







              <span class="checker-flag-type">${r.fodmapType}</span>







            </div>







            <span class="checker-flag-badge ${isHigh ? 'badge-high' : 'badge-moderate'}">${isHigh ? '🚫 High' : '⚠️ Moderate'}</span>







          </div>







          <div class="checker-flag-issue">${r.issue}</div>







          <div class="checker-flag-fix">







            <span class="checker-fix-label">✅ Fix:</span> ${r.fix}







          </div>







        </div>`;







    }).join('');















    el.innerHTML = `







      <div class="checker-verdict ${verdictClass}">







        <div class="checker-verdict-icon">${verdictIcon}</div>







        <div>







          <div class="checker-verdict-title">${verdictTitle}</div>







          <div class="checker-verdict-sub">${verdictSub}</div>







        </div>







      </div>







      <div class="checker-flags">







        <div class="checker-flags-title">Flagged Ingredients</div>







        ${cardHtml}







      </div>`;







  }















  // ══════════════════════════════════════════







  //  EXPORT / IMPORT DATA







  // ══════════════════════════════════════════







  function exportData() {







    const data = { version: 1, exported: new Date().toISOString() };















    // Grab all fodmap-* keys from localStorage







    for (let i = 0; i < localStorage.length; i++) {







      const key = localStorage.key(i);







      if (key && key.startsWith('fodmap-')) {







        try { data[key] = JSON.parse(localStorage.getItem(key)); }







        catch(e) { data[key] = localStorage.getItem(key); }







      }







    }















    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });







    const url  = URL.createObjectURL(blob);







    const a    = document.createElement('a');







    a.href     = url;







    a.download = `fodmap-backup-${localDateKey()}.json`;







    document.body.appendChild(a);







    a.click();







    document.body.removeChild(a);







    URL.revokeObjectURL(url);







  }















  function importData(file) {







    if (!file) return;







    const reader = new FileReader();







    reader.onload = e => {







      try {







        const data = JSON.parse(e.target.result);







        if (!data.version) throw new Error('Not a FODMAP backup file');







        let count = 0;







        Object.keys(data).forEach(key => {







          if (key.startsWith('fodmap-')) {







            localStorage.setItem(key, JSON.stringify(data[key]));







            count++;







          }







        });







        meals = loadMeals();







        progress = loadProgress();







        renderPlanner();







        renderProgress();







        renderFindsView();







        alert(`✅ Imported successfully! ${count} data categories restored.`);







      } catch(err) {







        alert('❌ Could not read that file. Make sure it\'s a FODMAP backup file.');







      }







    };







    reader.readAsText(file);







  }















  (() => {







    const exportBtn  = document.getElementById('export-data-btn');







    const importBtn  = document.getElementById('import-data-btn');







    const importFile = document.getElementById('import-file-input');







    if (exportBtn) exportBtn.addEventListener('click', exportData);







    if (importBtn) importBtn.addEventListener('click', () => importFile && importFile.click());







    if (importFile) importFile.addEventListener('change', () => {







      importData(importFile.files[0]);







      importFile.value = '';







    });







  })();















  // ══════════════════════════════════════════







  //  DARK MODE







  // ══════════════════════════════════════════







  (() => {







    const btn = document.getElementById('dark-toggle');







    if (!btn) return;







    const apply = dark => {







      document.body.classList.toggle('dark', dark);







      btn.textContent = dark ? '☀️' : '🌙';







    };







    apply(localStorage.getItem('fodmap-dark') === '1');







    btn.addEventListener('click', () => {







      const dark = !document.body.classList.contains('dark');







      apply(dark);







      localStorage.setItem('fodmap-dark', dark ? '1' : '0');







    });







  })();















  // ══════════════════════════════════════════







  //  ⑥  REMINDERS & TIMERS







  // ══════════════════════════════════════════







  let reminders = loadReminders();







  let timers = loadTimers();















  function loadReminders() {







    try { return JSON.parse(localStorage.getItem('fodmap-reminders') || '[]'); } catch(e) { return []; }







  }







  function saveReminders() {







    try { localStorage.setItem('fodmap-reminders', JSON.stringify(reminders)); } catch(e) {}







    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();







  }







  // Timers are device-local & short-lived — not synced to the cloud







  function loadTimers() {







    try { return (JSON.parse(localStorage.getItem('fodmapTimers') || '[]')).filter(t => t.endsAt > Date.now()); } catch(e) { return []; }







  }







  function saveTimers() {







    try { localStorage.setItem('fodmapTimers', JSON.stringify(timers)); } catch(e) {}







  }















  function fmtTime(hhmm) {







    const [h, m] = hhmm.split(':').map(Number);







    const ap = h < 12 ? 'AM' : 'PM';







    const h12 = h % 12 === 0 ? 12 : h % 12;







    return `${h12}:${String(m).padStart(2, '0')} ${ap}`;







  }















  // ── Notifications / sound / vibrate ──







  let audioCtx = null;







  function beep(times) {







    try {







      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();







      if (audioCtx.state === 'suspended') audioCtx.resume();







      let t = audioCtx.currentTime;







      for (let i = 0; i < (times || 3); i++) {







        const o = audioCtx.createOscillator(), g = audioCtx.createGain();







        o.type = 'sine'; o.frequency.value = 880;







        o.connect(g); g.connect(audioCtx.destination);







        g.gain.setValueAtTime(0.0001, t);







        g.gain.exponentialRampToValueAtTime(0.35, t + 0.02);







        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);







        o.start(t); o.stop(t + 0.3);







        t += 0.42;







      }







    } catch(e) {}







  }







  function notifBannerState() {







    const b = document.getElementById('notif-banner');







    if (!b) return;







    const supported = 'Notification' in window;







    b.classList.toggle('hidden', !supported || Notification.permission !== 'default');







  }







  function ding(title, body) {







    beep(3);







    if (navigator.vibrate) try { navigator.vibrate([200, 100, 200, 100, 200]); } catch(e) {}







    try {







      if ('Notification' in window && Notification.permission === 'granted') {







        const opts = { body: body || '', icon: './icons/icon.svg', badge: './icons/icon.svg', tag: 'fodmap-' + Date.now(), renotify: true };







        if (navigator.serviceWorker && navigator.serviceWorker.ready) {







          navigator.serviceWorker.ready.then(reg => reg.showNotification(title, opts)).catch(() => { try { new Notification(title, opts); } catch(e) {} });







        } else { new Notification(title, opts); }







      }







    } catch(e) {}







    showToast('🔔 ' + title + (body ? ' — ' + body : ''));







  }















  let toastTimer = null;







  function showToast(msg) {







    let el = document.getElementById('app-toast');







    if (!el) {







      el = document.createElement('div');







      el.id = 'app-toast';







      el.className = 'app-toast';







      document.body.appendChild(el);







    }







    el.textContent = msg;







    el.classList.add('show');







    clearTimeout(toastTimer);







    toastTimer = setTimeout(() => el.classList.remove('show'), 6000);







  }















  // ── Reminder add/remove/toggle ──







  function addReminder(label, time) {







    reminders.push({ id: 'r' + Date.now().toString(36), label: label || 'Reminder', time, enabled: true, lastFiredDay: '' });







    reminders.sort((a, b) => a.time.localeCompare(b.time));







    saveReminders(); renderRemindersView();







  }







  function removeReminder(id) {







    reminders = reminders.filter(r => r.id !== id);







    saveReminders(); renderRemindersView();







  }







  function toggleReminder(id) {







    const r = reminders.find(x => x.id === id);







    if (r) { r.enabled = !r.enabled; saveReminders(); renderRemindersView(); }







  }















  // Fire daily reminders whose time has arrived (15-min grace if the app opens late)







  function checkReminders() {







    const now = new Date();







    const nowMin = now.getHours() * 60 + now.getMinutes();







    const today = localDateKey(now);







    let changed = false;







    reminders.forEach(r => {







      if (!r.enabled) return;







      const [h, m] = r.time.split(':').map(Number);







      const rMin = h * 60 + m;







      if (r.lastFiredDay !== today && nowMin >= rMin && nowMin < rMin + 15) {







        r.lastFiredDay = today; changed = true;







        ding('⏰ ' + (r.label || 'Reminder'), 'Scheduled for ' + fmtTime(r.time));







      }







    });







    if (changed) saveReminders();







  }















  // ── Timers ──







  function startTimer(min, label) {







    min = parseInt(min, 10);







    if (!min || min < 1) return;







    timers.push({ id: 't' + Date.now().toString(36), label: (label || 'Timer').trim() || 'Timer', endsAt: Date.now() + min * 60000 });







    saveTimers(); renderTimers();







  }







  function cancelTimer(id) {







    timers = timers.filter(t => t.id !== id);







    saveTimers(); renderTimers();







  }







  function tickTimers() {







    const now = Date.now();







    const done = timers.filter(t => now >= t.endsAt);







    if (done.length) {







      timers = timers.filter(t => now < t.endsAt);







      saveTimers();







      done.forEach(t => ding('⏲️ ' + t.label + ' done!', 'Your timer is up.'));







    }







    updateTimerDisplays();







  }







  function updateTimerDisplays() {







    document.querySelectorAll('.timer-card[data-ends]').forEach(card => {







      const ends = parseInt(card.dataset.ends, 10);







      const left = Math.max(0, ends - Date.now());







      const mm = Math.floor(left / 60000), ss = Math.floor((left % 60000) / 1000);







      const cd = card.querySelector('.timer-countdown');







      if (cd) cd.textContent = `${mm}:${String(ss).padStart(2, '0')}`;







    });







  }















  // ── Rendering ──







  function renderRemindersView() {







    notifBannerState();







    const list = document.getElementById('reminders-list');







    if (list) {







      list.innerHTML = '';







      if (!reminders.length) {







        list.innerHTML = '<div class="rem-empty">No reminders yet. Add one below — e.g. “Start cooking dinner” at 4:30 PM, and a backup at 5:00 PM.</div>';







      }







      reminders.forEach(r => {







        const row = document.createElement('div');







        row.className = 'reminder-row' + (r.enabled ? '' : ' off');







        row.innerHTML = `







          <button class="rem-toggle ${r.enabled ? 'on' : ''}" title="${r.enabled ? 'On' : 'Off'}"></button>







          <div class="rem-info"><div class="rem-time">${fmtTime(r.time)}</div><div class="rem-label">${escHtml(r.label)}</div></div>







          <button class="rem-del" title="Delete">✕</button>`;







        row.querySelector('.rem-toggle').addEventListener('click', () => toggleReminder(r.id));







        row.querySelector('.rem-del').addEventListener('click', () => removeReminder(r.id));







        list.appendChild(row);







      });







    }







    renderTimers();







  }















  function renderTimers() {







    const el = document.getElementById('timers-list');







    if (!el) return;







    el.innerHTML = '';







    timers.forEach(t => {







      const card = document.createElement('div');







      card.className = 'timer-card';







      card.dataset.ends = t.endsAt;







      card.innerHTML = `







        <div class="timer-info"><span class="timer-label">${escHtml(t.label)}</span><span class="timer-countdown">--:--</span></div>







        <button class="timer-cancel" title="Cancel">✕</button>`;







      card.querySelector('.timer-cancel').addEventListener('click', () => cancelTimer(t.id));







      el.appendChild(card);







    });







    updateTimerDisplays();







  }















  // ── Wire up controls (run once) ──







  (function initReminders() {







    const enableBtn = document.getElementById('enable-notif-btn');







    if (enableBtn) enableBtn.addEventListener('click', () => {







      if ('Notification' in window) Notification.requestPermission().then(() => { notifBannerState(); beep(1); });







    });







    const addBtn = document.getElementById('rem-add-btn');







    if (addBtn) addBtn.addEventListener('click', () => {







      const label = document.getElementById('rem-label').value.trim();







      const time = document.getElementById('rem-time').value;







      if (!time) return;







      addReminder(label, time);







      document.getElementById('rem-label').value = '';







    });







    const timerAdd = document.getElementById('timer-add-btn');







    if (timerAdd) timerAdd.addEventListener('click', () => {







      const min = document.getElementById('timer-min').value;







      const label = document.getElementById('timer-label').value;







      startTimer(min, label);







      document.getElementById('timer-min').value = '';







      document.getElementById('timer-label').value = '';







    });







    document.querySelectorAll('.timer-preset').forEach(b => {







      b.addEventListener('click', () => startTimer(b.dataset.min, document.getElementById('timer-label').value));







    });















    // Unlock audio on the first tap so a later reminder/timer can actually beep







    document.addEventListener('click', function unlock() {







      try {







        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();







        if (audioCtx.state === 'suspended') audioCtx.resume();







      } catch(e) {}







      document.removeEventListener('click', unlock);







    }, { once: true });















    setInterval(checkReminders, 20000);







    setInterval(tickTimers, 1000);







    checkReminders();







  })();















  // ══════════════════════════════════════════







  //  FIREBASE SYNC REFRESH (no page reload)







  // ══════════════════════════════════════════







  // ══════════════════════════════════════════



  //  SYMPTOM & FOOD DIARY



  // ══════════════════════════════════════════



  const DIARY_SYMPTOMS = ['Bloating','Gas','Abdominal pain','Cramps','Diarrhea','Constipation','Nausea','Reflux','Fatigue','Headache','Felt great 😊'];



  const DIARY_CATS = [['breakfast','🌅 Breakfast'],['lunch','🥗 Lunch'],['dinner','🍴 Dinner'],['snack','🥕 Snack']];



  const SEVERITIES = [['none','No symptoms'],['mild','Mild'],['moderate','Moderate'],['severe','Severe']];







  function localToday() {



    const d = new Date();



    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);



  }



  function formatDiaryDate(d) {



    try { return new Date(d + 'T00:00:00').toLocaleDateString(undefined, { weekday:'short', month:'short', day:'numeric', year:'numeric' }); }



    catch(e) { return d; }



  }



  function getDiary() {



    try { return JSON.parse(localStorage.getItem('fodmap-diary') || '[]'); } catch(e) { return []; }



  }



  function saveDiary(list) {



    try { localStorage.setItem('fodmap-diary', JSON.stringify(list)); } catch(e) {}



    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();



  }







  function renderDiaryView() {



    const el = document.getElementById('diary-content');



    if (!el) return;



    const entries = getDiary().slice().sort((a, b) => (b.date + (b.created || '')).localeCompare(a.date + (a.created || '')));



    const chips   = DIARY_SYMPTOMS.map(s => `<button type="button" class="diary-chip" data-sym="${escHtml(s)}">${escHtml(s)}</button>`).join('');



    const catOpts = DIARY_CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('');



    const sevOpts = SEVERITIES.map(s => `<option value="${s[0]}">${s[1]}</option>`).join('');







    let listHtml = '';



    if (!entries.length) {



      listHtml = `<div class="diary-empty">No entries yet — log your first meal above ☝️</div>`;



    } else {



      let curDate = '';



      entries.forEach(en => {



        if (en.date !== curDate) { curDate = en.date; listHtml += `<div class="diary-date-head">${formatDiaryDate(en.date)}</div>`; }



        const catEmoji = ((DIARY_CATS.find(c => c[0] === en.category) || ['', '🍽️'])[1]).split(' ')[0];



        const syms = (en.symptoms || []).map(s => `<span class="diary-symtag">${escHtml(s)}</span>`).join('');



        const sev  = SEVERITIES.find(s => s[0] === en.severity);



        const sevHtml = (en.severity && sev) ? `<span class="sev-badge sev-${en.severity}">${sev[1]}</span>` : '';



        listHtml += `<div class="diary-entry">



          <div class="diary-entry-top">



            <span class="diary-entry-meal">${catEmoji} ${escHtml(en.meal || '')}</span>



            ${sevHtml}



            <button class="diary-del" data-del="${en.id}" title="Delete entry">🗑</button>



          </div>



          ${syms ? `<div class="diary-symtags">${syms}</div>` : ''}



          ${en.notes ? `<div class="diary-entry-notes">${escHtml(en.notes).replace(/\n/g, '<br>')}</div>` : ''}



        </div>`;



      });



    }







    el.innerHTML = `



      <div class="diary-form-card">



        <div class="diary-form-row">



          <input type="date" id="diary-date" value="${localToday()}">



          <select id="diary-cat">${catOpts}</select>



        </div>



        <input type="text" id="diary-meal" placeholder="What did you eat? e.g. Grilled chicken & rice" maxlength="120">



        <div class="diary-chips-label">How did you feel afterwards?</div>



        <div class="diary-chips" id="diary-chips">${chips}</div>



        <div class="diary-form-row">



          <select id="diary-sev">${sevOpts}</select>



          <input type="text" id="diary-notes" placeholder="Notes (optional)" maxlength="200">



        </div>



        <button class="action-btn primary" id="diary-save" style="width:100%">＋ Add Diary Entry</button>



      </div>



      <div class="diary-list">${listHtml}</div>`;







    el.querySelectorAll('.diary-chip').forEach(c => c.addEventListener('click', () => c.classList.toggle('active')));



    el.querySelector('#diary-save').addEventListener('click', addDiaryEntry);



    el.querySelectorAll('.diary-del').forEach(b => b.addEventListener('click', () => deleteDiaryEntry(b.dataset.del)));



  }







  function addDiaryEntry() {



    const date     = document.getElementById('diary-date').value || localToday();



    const meal     = document.getElementById('diary-meal').value.trim();



    const category = document.getElementById('diary-cat').value;



    const severity = document.getElementById('diary-sev').value;



    const notes    = document.getElementById('diary-notes').value.trim();



    const symptoms = [...document.querySelectorAll('#diary-chips .diary-chip.active')].map(c => c.dataset.sym);



    if (!meal && !symptoms.length) { alert('Add what you ate or how you felt first.'); return; }



    const list = getDiary();



    list.push({ id: 'd' + Date.now() + Math.random().toString(36).slice(2, 6), date, meal, category, severity, symptoms, notes, created: new Date().toISOString() });



    saveDiary(list);



    renderDiaryView();



  }



  function deleteDiaryEntry(id) {



    if (!confirm('Delete this diary entry?')) return;



    saveDiary(getDiary().filter(e => e.id !== id));



    renderDiaryView();



  }







  // ══════════════════════════════════════════



  //  REINTRODUCTION TRACKER



  // ══════════════════════════════════════════



  const REINTRO_GROUPS = [



    { id:'lactose', name:'Lactose', emoji:'🥛', foods:'Milk, yogurt, soft cheese', challenge:['Day 1 — small: ¼ cup (60 ml) milk','Day 2 — medium: ½ cup (125 ml) milk','Day 3 — large: 1 cup (250 ml) milk'], tip:'If you tolerate lactose, hard cheese and butter were never an issue anyway.' },



    { id:'fructose', name:'Excess Fructose', emoji:'🍯', foods:'Honey, mango', challenge:['Day 1 — small: 1 tsp honey','Day 2 — medium: 1 tbsp honey','Day 3 — large: 2 tbsp honey OR ½ mango'], tip:'Test honey or mango on their own, away from other FODMAPs.' },



    { id:'sorbitol', name:'Sorbitol (polyol)', emoji:'🍑', foods:'Apricot, blackberries', challenge:['Day 1 — small: ¼ apricot','Day 2 — medium: ½ apricot','Day 3 — large: 1 apricot OR 5 blackberries'], tip:'Polyols also hide in sugar-free gum & mints (sorbitol, isomalt).' },



    { id:'mannitol', name:'Mannitol (polyol)', emoji:'🍄', foods:'Mushrooms, cauliflower', challenge:['Day 1 — small: ¼ cup mushrooms','Day 2 — medium: ½ cup mushrooms','Day 3 — large: ¾ cup mushrooms OR ½ cup cauliflower'], tip:'Mannitol and sorbitol are different polyols — test them separately.' },



    { id:'gos', name:'GOS (galacto-oligos)', emoji:'🫘', foods:'Chickpeas, almonds', challenge:['Day 1 — small: ¼ cup canned chickpeas','Day 2 — medium: ½ cup chickpeas','Day 3 — large: ¾ cup chickpeas OR 20 almonds'], tip:'Canned, rinsed legumes are lower in GOS than dried-then-boiled ones.' },



    { id:'fructans-grain', name:'Fructans — wheat / grain', emoji:'🍞', foods:'Wheat bread, pasta', challenge:['Day 1 — small: ½ slice wheat bread','Day 2 — medium: 1 slice wheat bread','Day 3 — large: 2 slices OR 1 cup cooked wheat pasta'], tip:'A different fructan source from onion/garlic — test grains separately.' },



    { id:'fructans-veg', name:'Fructans — onion & garlic', emoji:'🧅', foods:'Onion, garlic', challenge:['Day 1 — small: 1 tsp chopped onion','Day 2 — medium: 1 tbsp chopped onion','Day 3 — large: ¼ small onion OR 1 clove garlic'], tip:'Often the toughest group, but worth knowing your threshold — these are everywhere.' },



  ];



  const REINTRO_STATUSES = [



    { id:'not-started', label:'Not started', emoji:'⚪' },



    { id:'testing',     label:'Testing',     emoji:'🧪' },



    { id:'tolerated',   label:'Tolerated',   emoji:'✅' },



    { id:'sensitive',   label:'Sensitive',   emoji:'⚠️' },



  ];



  function getReintro() {



    try { return JSON.parse(localStorage.getItem('fodmap-reintro') || '{}'); } catch(e) { return {}; }



  }



  function saveReintro(obj) {



    try { localStorage.setItem('fodmap-reintro', JSON.stringify(obj)); } catch(e) {}



    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();



  }



  function setReintroStatus(gid, status) {



    const o = getReintro(); o[gid] = Object.assign({}, o[gid], { status }); saveReintro(o); renderReintroView();



  }



  function setReintroNotes(gid, notes) {



    const o = getReintro(); o[gid] = Object.assign({}, o[gid], { notes }); saveReintro(o);



  }



  function renderReintroView() {



    const el = document.getElementById('reintro-content');



    if (!el) return;



    const state = getReintro();



    const intro = `<div class="reintro-intro">⚠️ Start reintroduction <strong>after</strong> 2–6 weeks of a settled elimination phase — ideally with a dietitian. Keep eating low-FODMAP between tests, challenge <strong>one group at a time</strong> over 3 days, and leave a rest day before the next group.</div>`;



    const cards = REINTRO_GROUPS.map(g => {



      const st    = (state[g.id] && state[g.id].status) || 'not-started';



      const notes = (state[g.id] && state[g.id].notes)  || '';



      const statusBtns = REINTRO_STATUSES.map(s => `<button class="reintro-status-btn${st === s.id ? ' active ' + s.id : ''}" data-grp="${g.id}" data-status="${s.id}">${s.emoji} ${s.label}</button>`).join('');



      const doses = g.challenge.map(d => `<li>${escHtml(d)}</li>`).join('');



      return `<div class="reintro-card status-${st}">



        <div class="reintro-card-head"><span class="reintro-emoji">${g.emoji}</span><span class="reintro-name">${escHtml(g.name)}</span></div>



        <div class="reintro-foods"><strong>Test foods:</strong> ${escHtml(g.foods)}</div>



        <ul class="reintro-doses">${doses}</ul>



        <div class="reintro-tip">💡 ${escHtml(g.tip)}</div>



        <div class="reintro-status-row">${statusBtns}</div>



        <textarea class="reintro-notes" data-grp="${g.id}" placeholder="Your reaction / notes…">${escHtml(notes)}</textarea>



      </div>`;



    }).join('');



    el.innerHTML = intro + `<div class="reintro-grid">${cards}</div>`;



    el.querySelectorAll('.reintro-status-btn').forEach(b => b.addEventListener('click', () => setReintroStatus(b.dataset.grp, b.dataset.status)));



    el.querySelectorAll('.reintro-notes').forEach(t => t.addEventListener('change', () => setReintroNotes(t.dataset.grp, t.value)));



  }







  // ══════════════════════════════════════════



  //  EATING-OUT GUIDE



  // ══════════════════════════════════════════



  const DINING_GUIDE = [



    { cuisine:'Grill & American', emoji:'🍔', safe:['Plain grilled steak, chicken or fish','Burger patty (skip the bun, or GF/lettuce wrap)','Baked potato or plain fries','Side salad with oil & vinegar','Plain steamed vegetables'], avoid:['Onion rings, garlic bread','“Secret” sauces, BBQ sauce, gravy','Battered or breaded items (wheat)','Heavy coleslaw'], tips:'Ask for no onion/garlic and sauce on the side. Oil, vinegar, salt, pepper and lemon are all safe.' },



    { cuisine:'Italian', emoji:'🍝', safe:['Gluten-free pasta if offered','Simple tomato (napoletana) or olive-oil sauce','Grilled fish or chicken','Caprese — tomato, mozzarella, basil','Plain risotto (ask for no onion base)'], avoid:['Garlic bread, regular wheat pasta','Creamy 4-cheese or onion-garlic sauces','Pizza on a normal wheat base'], tips:'Most sauces start with onion & garlic — ask for a plain tomato or olive-oil & herb sauce.' },



    { cuisine:'Mexican', emoji:'🌮', safe:['Corn tortillas (not flour)','Grilled meat or fish fillings','Plain rice','Cheese, lettuce, tomato, cilantro','Lime; a small scoop of plain guac'], avoid:['Refried & black beans (GOS)','Onion & garlic in salsas','Flour tortillas, big guac portions'], tips:'Build a rice bowl or corn tacos with grilled protein, cheese, tomato and lettuce. Skip the beans.' },



    { cuisine:'Chinese', emoji:'🥡', safe:['Plain steamed rice','Steamed plain protein & bok choy','Stir-fries cooked without onion/garlic (ask)','Plain egg dishes / omelette'], avoid:['Garlic/onion sauces, hoisin, sweet & sour','Wonton & spring rolls (wheat)','Thickened “gravy” sauces'], tips:'Onion & garlic are hard to dodge — choose steamed dishes, sauce on the side, plus plain rice.' },



    { cuisine:'Japanese / Sushi', emoji:'🍣', safe:['Sashimi & nigiri','Simple rolls — cucumber, salmon, tuna','Edamame (small)','Miso soup (small)','Steamed rice, seaweed salad'], avoid:['Tempura (wheat batter)','Teriyaki & onion-garlic sauces','Large avocado or inari portions'], tips:'One of the easiest cuisines: sashimi, simple rolls and plain rice. Use tamari if you’re also gluten-free.' },



    { cuisine:'Indian', emoji:'🍛', safe:['Plain basmati rice','Tandoori or grilled meats','Plain papadums (check the oil)','Cucumber raita (lactose-free if possible)'], avoid:['Onion-garlic gravies & curries','Naan & samosas (wheat + onion)','Dal & chana (lentils/chickpeas)'], tips:'Most curries are onion-garlic based — tandoori grilled meats with plain rice are the safest bet.' },



    { cuisine:'Thai / Vietnamese', emoji:'🍜', safe:['Plain jasmine rice or rice noodles','Grilled meat or fish skewers','Fresh rice-paper rolls (check filling)','Steamed dishes'], avoid:['Onion, garlic & garlic chives','Large cashew dishes','Curry pastes with onion/garlic'], tips:'Rice-noodle dishes can be made without onion/garlic — just ask. Plain rice + grilled protein is reliable.' },



    { cuisine:'Café & Breakfast', emoji:'☕', safe:['Eggs any style','Bacon or plain sausages (check fillers)','GF toast or a small slice of sourdough','Lactose-free latte, black coffee or tea','Strawberries, blueberries, orange'], avoid:['Large regular-milk lattes','Wheat toast & pastries','Baked beans; hash browns with onion'], tips:'Ask for lactose-free or less milk (a flat white has less than a latte). Eggs + GF toast is a safe standby.' },



    { cuisine:'Fast Food', emoji:'🍟', safe:['Plain burger patty, no bun or sauce','Grilled chicken (check the seasoning)','Plain fries (often safe)','Side salad with oil & vinegar'], avoid:['Buns, special sauces, onion, relish','Crispy / breaded chicken','Shakes & soft-serve (lactose)'], tips:'Order plain and customise: patty + cheese + lettuce + tomato, no bun, no sauce, no onion.' },



  ];



  // Fill each [data-recipe-ids] placeholder with the same recipe cards the Recipes grid uses.
  function fillRecipeGrids(root, byId) {
    root.querySelectorAll('[data-recipe-ids]').forEach(g => {
      (g.dataset.recipeIds || '').split(',').forEach(id => { const r = byId[id]; if (r) g.appendChild(buildRecipeCard(r)); });
    });
  }
  // ── 🧠 MIND DIET PAGE ───────────────────────────────────
  // Rules + 31-day plan from js/mind-plan.js; recipes from js/mind-*.js
  // (tagged 'mind-diet', so they also live in All Recipes and the planner).
  let mindWeekIdx = 0;
  const MIND_SLOTS = [['breakfast', '🌅 Breakfast'], ['lunch', '🥗 Lunch'], ['dinner', '🍴 Dinner'], ['snack', '🥕 Snack']];
  function mindRecipes() {
    return getAllRecipes().filter(r => (r.tags || []).map(t => String(t).toLowerCase()).includes('mind-diet'));
  }
  function mindPlanWeeks() {
    const plan = (typeof MIND_PLAN !== 'undefined') ? MIND_PLAN : [];
    const weeks = [];
    for (let i = 0; i < plan.length; i += 7) weeks.push(plan.slice(i, i + 7));
    return weeks;
  }
  // Score a run of plan days against MIND's 14 food-group targets (wine skipped).
  function mindScoreDays(days, byId) {
    const totals = {};
    days.forEach(day => MIND_SLOTS.forEach(([slot]) => {
      const r = byId[day[slot]];
      const m = (r && r.mind) || {};
      Object.keys(m).forEach(k => { totals[k] = (totals[k] || 0) + (Number(m[k]) || 0); });
    }));
    const n = days.length || 1;
    let score = 0;
    const rows = MIND_DIET.groups.filter(g => g.per !== 'skip').map(g => {
      if (g.per === 'fixed') { score += 1; return { g, amount: '✓', pts: 1 }; }
      const total = totals[g.key] || 0;
      const rate = g.per === 'day' ? total / n : total * 7 / n;
      let pts;
      if (g.limit) pts = rate <= g.full ? 1 : rate <= g.half ? 0.5 : 0;
      else pts = rate >= g.full ? 1 : rate >= g.half ? 0.5 : 0;
      score += pts;
      const shown = Math.round(rate * 10) / 10;
      return { g, amount: shown + (g.per === 'day' ? '/day' : '/wk'), pts };
    });
    return { score, rows };
  }
  function mindPlannerKeys(count) {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + weekOffset * 7);
    return Array.from({ length: count }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return localDateKey(d);
    });
  }
  function loadMindDays(days, what, planName, emoji) {
    planName = planName || 'MIND'; emoji = emoji || '🧠';
    const keys = mindPlannerKeys(days.length);
    const all = getAllRecipes();
    const labelEl = document.getElementById('week-label');
    const from = labelEl && labelEl.textContent ? labelEl.textContent : 'the week shown in the planner';
    if (!confirm('Load ' + what + ' of the ' + planName + ' plan into the planner, starting the Monday of ' + from + '? The planned meals replace what is in those slots for ' + days.length + ' day' + (days.length === 1 ? '' : 's') + '.')) return;
    days.forEach((day, i) => {
      MIND_SLOTS.forEach(([slot]) => {
        const id = day[slot];
        if (id && all.some(x => x.id === id)) setSlotMain(keys[i] + '-' + slot, { type: 'recipe', id: id });
      });
    });
    saveMeals();
    renderPlanner();
    showToast(emoji + ' ' + planName + ' plan loaded: ' + what);
  }
  let mindTargetEl = null;
  function renderMindView(target) {
    const el = target || mindTargetEl;
    mindTargetEl = el;
    if (!el || typeof MIND_DIET === 'undefined') return;
    const recipes = mindRecipes();
    const byId = {};
    recipes.forEach(r => { byId[r.id] = r; });
    const weeks = mindPlanWeeks();
    if (mindWeekIdx >= weeks.length) mindWeekIdx = 0;
    const monthScore = mindScoreDays([].concat(...weeks), byId);
    const fmtPts = p => (p === 1 ? '1' : p === 0.5 ? '½' : '0');

    const groupsHtml = MIND_DIET.groups.map(g => {
      const row = monthScore.rows.find(x => x.g.key === g.key);
      const kind = g.per === 'skip' ? 'skip' : g.limit ? 'limit' : 'more';
      return `<div class="mind-group mind-${kind}">
        <span class="mind-group-emoji">${g.emoji}</span>
        <span class="mind-group-label">${escHtml(g.label)}</span>
        <span class="mind-group-target">${escHtml(g.target)}</span>
        ${row ? `<span class="mind-group-plan" title="This plan, averaged over the month">${escHtml(row.amount)} · ${fmtPts(row.pts)} pt</span>` : ''}
      </div>`;
    }).join('');

    const week = weeks[mindWeekIdx] || [];
    const weekScore = mindScoreDays(week, byId);
    const tabsHtml = weeks.map((w, i) =>
      `<button class="mind-week-tab${i === mindWeekIdx ? ' active' : ''}" data-mind-week="${i}">Week ${i + 1}<span>Days ${w[0].day}–${w[w.length - 1].day}</span></button>`
    ).join('');
    const daysHtml = week.map(day => `
      <div class="mind-day">
        <div class="mind-day-head">Day ${day.day}</div>
        ${MIND_SLOTS.map(([slot, label]) => {
          const r = byId[day[slot]];
          const extra = day[slot + 'Note'] ? `<span class="mind-meal-note">${escHtml(day[slot + 'Note'])}</span>` : '';
          return `<div class="mind-meal${r ? '' : ' missing'}"${r ? ` data-mind-recipe="${escHtml(r.id)}"` : ''}>
            <span class="mind-meal-slot">${label}</span>
            <span class="mind-meal-name">${r ? (r.emoji || '🍽️') + ' ' + escHtml(r.name) : escHtml(day[slot] || '—')}${extra}</span>
          </div>`;
        }).join('')}
      </div>`).join('');
    const weekPts = weekScore.rows.map(x =>
      `<span class="mind-pt ${x.pts === 1 ? 'full' : x.pts ? 'half' : 'none'}" title="${escHtml(x.g.label)}: ${escHtml(x.amount)}">${x.g.emoji} ${fmtPts(x.pts)}</span>`
    ).join('');

    const cats = [['breakfast', '🌅 Breakfasts'], ['lunch', '🥗 Lunches'], ['dinner', '🍴 Dinners'], ['snacks', '🥕 Snacks']];
    const recipesHtml = cats.map(([cat, label]) => {
      const list = recipes.filter(r => r.category === cat).sort((a, b) => a.name.localeCompare(b.name));
      if (!list.length) return '';
      return `<div class="mind-rcat"><div class="mind-rcat-title">${label} <span>${list.length}</span></div>
        <div class="recipe-grid diet-recipe-grid" data-recipe-ids="${list.map(r => escHtml(r.id)).join(',')}"></div></div>`;
    }).join('');

    el.innerHTML = `
      <section class="mind-section">
        <p class="mind-intro">${escHtml(MIND_DIET.intro)}</p>
        <ul class="mind-findings">${MIND_DIET.findings.map(f => `<li>${escHtml(f)}</li>`).join('')}</ul>
        <a class="mind-source" href="${escHtml(MIND_DIET.source)}" target="_blank" rel="noopener">Read the SuperAge article ↗</a>
      </section>
      <section class="mind-section">
        <h3 class="mind-h">The 15 food groups <span class="mind-score-badge">This plan: ${monthScore.score} / 14</span></h3>
        <div class="mind-groups">${groupsHtml}</div>
      </section>
      <section class="mind-section">
        <h3 class="mind-h">For you</h3>
        <ul class="mind-foryou">${MIND_DIET.forYou.map(f => `<li>${escHtml(f)}</li>`).join('')}</ul>
      </section>
      <section class="mind-section">
        <h3 class="mind-h">Your ${weeks.reduce((s, w) => s + w.length, 0)}-day plan</h3>
        <div class="mind-week-tabs">${tabsHtml}</div>
        <div class="mind-week-bar">
          <div class="mind-week-score"><strong>Week ${mindWeekIdx + 1} score: ${weekScore.score} / 14</strong><div class="mind-pts">${weekPts}</div></div>
          <div class="mind-week-actions">
            <button class="action-btn" id="mind-load-week">📥 Load week ${mindWeekIdx + 1} into the planner</button>
            <button class="action-btn" id="mind-load-month">📅 Load the whole month</button>
          </div>
        </div>
        <div class="mind-days">${daysHtml}</div>
        <p class="mind-hint">Tap any meal to open the recipe. Loading starts on the Monday of the week the planner is showing, so flip the planner to the week you want first.</p>
      </section>
      <section class="mind-section">
        <h3 class="mind-h">All MIND recipes <span class="mind-count">${recipes.length}</span></h3>
        ${recipesHtml}
      </section>`;

    fillRecipeGrids(el, byId);
    el.querySelectorAll('[data-mind-recipe]').forEach(node => node.addEventListener('click', () => {
      const r = byId[node.dataset.mindRecipe];
      if (r) openRecipeModal(r);
    }));
    el.querySelectorAll('[data-mind-week]').forEach(btn => btn.addEventListener('click', () => {
      mindWeekIdx = Number(btn.dataset.mindWeek) || 0;
      renderMindView();
    }));
    const wkBtn = document.getElementById('mind-load-week');
    if (wkBtn) wkBtn.addEventListener('click', () => loadMindDays(week, 'week ' + (mindWeekIdx + 1)));
    const moBtn = document.getElementById('mind-load-month');
    if (moBtn) moBtn.addEventListener('click', () => loadMindDays([].concat(...weeks), 'the whole month'));
  }

  // ── 🍽️ DIET PLANS PAGE (Tools) ─────────────────────────
  // One section per diet the app holds: what it is, its rules, its day plan
  // (when it has one) and every recipe that belongs to it.
  const DIET_TAGS = ['dietician-plan', 'super-age', 'mind-diet', 'body-reset', 'lean-protein', 'nordic-diet'];
  const DIET_DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const DIET_PLANS = [
    {
      id: 'dietician', emoji: '👩‍⚕️', label: "Dietitian's Plan",
      intro: "The low-FODMAP plan from your dietitian, kept quick and simple: 30 minutes or less with only a few ingredients. It has a 7-day menu plus extra chicken, fish, turkey and beef dinners to swap in for a second week.",
      rules: ['🍀 Low FODMAP throughout', '🚫 No tomatoes, spinach, broccoli or Brussels sprouts', '🚫 No legumes (beans, lentils, chickpeas)', '🥕 All vegetable skins removed: peel cucumbers, carrots, zucchini and potatoes', '⏱️ 30 minutes or less, minimal ingredients'],
      match: r => hasTag(r, 'dietician-plan'),
      plan: () => DIET_DAY_NAMES.map(d => { const k = d.slice(0, 3).toLowerCase(); return { label: d, breakfast: 'diet-' + k + '-breakfast', lunch: 'diet-' + k + '-lunch', dinner: 'diet-' + k + '-dinner' }; }),
    },
    {
      id: 'fodmap', emoji: '🍀', label: 'Low FODMAP',
      intro: "The app's core low-FODMAP recipes. Low FODMAP is done in three phases: eliminate high-FODMAP foods for 2 to 6 weeks until symptoms settle, reintroduce one FODMAP group at a time (the 🧪 Reintro tool walks you through it), then keep a personalized diet built around what you tolerate.",
      rules: ['🧄 No onion or garlic. Use garlic-infused oil, chives and scallion greens', '🥛 Lactose-free dairy or plant milks', '🍞 Spelt sourdough, oats, rice, quinoa, potatoes and corn instead of wheat-heavy foods', '⚖️ Portions matter: many foods are safe in small amounts (check the 🍎 Food Guide)', '🫘 Legumes only canned and rinsed, in small portions'],
      match: r => hasTag(r, 'fodmap') && !DIET_TAGS.some(t => hasTag(r, t)),
    },
    {
      id: 'superage', emoji: '✨', label: 'Super Age',
      intro: 'Recipes inspired by a 30-year JAMA Network Open study that linked high-quality, fiber-rich carbohydrates to healthier aging. Every dish stars at least one "longevity carb".',
      rules: ['🌾 Whole grains', '🍎 Whole fruit, skin on when you tolerate it', '🥦 Vegetables', '🫘 Legumes', '🥜 Nuts and seeds', '📉 Keep a low carb-to-fiber ratio by choosing fiber-rich carbs over refined ones'],
      match: r => hasTag(r, 'super-age'),
    },
    {
      id: 'mind', emoji: '🧠', label: 'MIND Diet',
      intro: "The brain-health diet. Higher MIND scores were linked to slower brain aging over 12 years of MRIs. Recipes are the standard MIND versions, each with a 🍀 low-FODMAP option.",
      rules: ['🌾 Whole grains 3+ a day', '🥬 Leafy greens 6+ a week, other veg 1+ a day', '🥜 Nuts 5+ a week, 🫘 beans 4+ a week, 🍓 berries 2+ a week', '🍗 Poultry 2+ a week, 🐟 fish 1+ a week', '🫒 Olive oil as your main fat', '⬇️ Limit red meat, sweets, cheese, butter and fried food'],
      match: r => hasTag(r, 'mind-diet'),
      guide: true,
    },
    {
      id: 'mindbasic', emoji: '⚡', label: 'MIND Quick & Basic',
      intro: 'MIND-diet meals made from everyday grocery-store staples, all done in under an hour. They follow the same MIND food groups, and each has a 🍀 low-FODMAP version in the recipe.',
      rules: ['🛒 Basic American ingredients: chicken, ground turkey, canned tuna and beans, frozen veggies, bagged spinach, brown rice, whole-wheat bread, oats, eggs, berries', '⏱️ Under an hour, most in 15–35 minutes', '🌾 A whole grain plus greens or veggies in every meal', '🫒 Olive oil, no butter, no cheese, nothing fried', '🩸 Iron-boost meals pair iron foods with vitamin C'],
      match: r => hasTag(r, 'mind-basic'),
    },
    {
      id: 'nordic', emoji: '🌲', label: 'Nordic Diet',
      intro: 'Built on the 2023 Nordic Nutrition Recommendations. In a study of more than 76,000 Swedish adults followed for nearly 20 years, the people who followed them most closely had a 23% lower risk of early death, including from heart disease and cancer. Nobody followed them perfectly; the benefit came from the overall pattern and from sticking with it. Each recipe has a 🍀 low-FODMAP version.',
      rules: ['🌾 Whole grains: rye, oats, barley and whole wheat', '🥬 Plenty of vegetables (root veg, cabbage, greens) and 🍎 fruit and berries', '🫘 Legumes: lentils, split peas, beans and chickpeas', '🐟 Fish, especially fatty fish like salmon, mackerel, herring and trout', '🥜 Nuts and seeds', '🥛 Low-fat dairy: skyr, yogurt, cottage cheese', '🫒 Canola (rapeseed) or olive oil as the everyday fat', '⬇️ Less red meat, no processed meat, little added sugar or refined grains'],
      match: r => hasTag(r, 'nordic-diet'),
    },
    {
      id: 'nordicbasic', emoji: '⚡', label: 'Nordic Quick & Basic',
      intro: 'Nordic-diet lunches and dinners made from everyday American grocery staples, all done in 30 minutes or less. They follow the same Nordic food groups, and each has a 🍀 low-FODMAP version in the recipe.',
      rules: ['🛒 Basic ingredients: canned salmon and tuna, frozen fish and shrimp, chicken, lean ground turkey, eggs, canned beans, frozen veggies, microwave brown rice, whole-wheat bread and tortillas', '⏱️ 30 minutes or less, most in 10–20', '🐟 Fish or beans in most meals', '🌾 A whole grain plus a vegetable every time', '🥛 Low-fat Greek yogurt in place of mayo and sour cream'],
      match: r => hasTag(r, 'nordic-basic'),
    },
    {
      id: 'bodyreset', emoji: '🔄', label: 'Body Reset',
      intro: 'The 7-day meal plan from The Body Reset Playbook in the Synthesis app. Every meal follows the Permanent Plate.',
      rules: ['🥗 Half the plate plants', '✋ A palm of protein', '✊ A fist of intact starch', '👍 A thumb of healthy fat', '🔢 Eat in order: veg, then protein, then starch'],
      match: r => hasTag(r, 'body-reset'),
      plan: () => DIET_DAY_NAMES.map((d, i) => ({ label: 'Day ' + (i + 1) + ' · ' + d, breakfast: 'br-d' + (i + 1) + '-breakfast', lunch: 'br-d' + (i + 1) + '-lunch', dinner: 'br-d' + (i + 1) + '-dinner' })),
    },
  ];
  function hasTag(r, tag) { return (r.tags || []).some(t => String(t).toLowerCase() === tag); }
  let dietPlanId = (function () { try { return (localStorage.getItem('fodmap-diet-plan') || '').replace(/^"+|"+$/g, '') || 'dietician'; } catch (e) { return 'dietician'; } })();
  let dietsTargetEl = null;
  function renderDietsView(target) {
    const el = target || dietsTargetEl;
    if (!el) return;
    dietsTargetEl = el;
    const all = getAllRecipes();
    const diet = DIET_PLANS.find(d => d.id === dietPlanId) || DIET_PLANS[0];
    const counts = {};
    DIET_PLANS.forEach(d => { counts[d.id] = all.filter(d.match).length; });
    const q = (searchQuery || '').toLowerCase();
    const recipes = all.filter(diet.match).filter(r => !q || recipeMatchesSearch(r, q));
    const byId = {};
    all.forEach(r => { byId[r.id] = r; });

    const chips = `<label class="diet-picker"><span class="diet-picker-label">🍽️ Diet</span>
      <select id="diet-select" class="diet-select" aria-label="Choose a diet">${DIET_PLANS.map(d =>
        `<option value="${d.id}"${d.id === diet.id ? ' selected' : ''}>${d.emoji} ${escHtml(d.label)} (${counts[d.id]} recipes)</option>`
      ).join('')}</select></label>`;

    let planHtml = '';
    if (diet.plan) {
      const days = diet.plan();
      planHtml = `<section class="mind-section">
        <h3 class="mind-h">7-day plan</h3>
        <div class="mind-days">${days.map(day => `
          <div class="mind-day">
            <div class="mind-day-head">${escHtml(day.label)}</div>
            ${MIND_SLOTS.filter(([slot]) => day[slot]).map(([slot, label]) => {
              const r = byId[day[slot]];
              return `<div class="mind-meal${r ? '' : ' missing'}"${r ? ` data-diet-recipe="${escHtml(r.id)}"` : ''}>
                <span class="mind-meal-slot">${label}</span>
                <span class="mind-meal-name">${r ? (r.emoji || '🍽️') + ' ' + escHtml(r.name) : '—'}</span>
              </div>`;
            }).join('')}
          </div>`).join('')}</div>
        <div class="mind-week-actions" style="margin-top:12px"><button class="action-btn" id="diet-load-week">📥 Load this week into the planner</button></div>
        <p class="mind-hint">Loads into the week the planner is showing, starting Monday. Flip the planner to the week you want first.</p>
      </section>`;
    }

    const cats = [['breakfast', '🌅 Breakfasts'], ['lunch', '🥗 Lunches'], ['dinner', '🍴 Dinners'], ['snacks', '🥕 Snacks'], ['desserts', '🍓 Desserts'], ['sides', '🥗 Sides'], ['drinks', '🍹 Drinks']];
    const known = new Set(cats.map(c => c[0]));
    const groups = cats.concat([['__other', '🍽️ More']]).map(([cat, label]) => {
      const list = recipes.filter(r => cat === '__other' ? !known.has(r.category) : r.category === cat).sort((a, b) => a.name.localeCompare(b.name));
      if (!list.length) return '';
      return `<div class="mind-rcat"><div class="mind-rcat-title">${label} <span>${list.length}</span></div>
        <div class="recipe-grid diet-recipe-grid" data-recipe-ids="${list.map(r => escHtml(r.id)).join(',')}"></div></div>`;
    }).join('');

    // MIND has its own full guide (15 food groups, 31-day plan): show it inline.
    el.innerHTML = diet.guide ? `${chips}<div id="diet-mind-wrap"></div>` : `
      ${chips}
      <section class="mind-section">
        <h3 class="mind-h">${diet.emoji} ${escHtml(diet.label)}</h3>
        <p class="mind-intro">${escHtml(diet.intro)}</p>
        <ul class="mind-foryou">${diet.rules.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
      </section>
      ${planHtml}
      <section class="mind-section">
        <h3 class="mind-h">${escHtml(diet.label)} recipes <span class="mind-count">${recipes.length}</span></h3>
        ${groups || '<p class="mind-hint">No recipes match your search.</p>'}
      </section>`;

    const dietSelect = document.getElementById('diet-select');
    if (dietSelect) dietSelect.addEventListener('change', () => {
      dietPlanId = dietSelect.value;
      try { localStorage.setItem('fodmap-diet-plan', dietPlanId); } catch (e) {}
      renderDietsView();
    });
    fillRecipeGrids(el, byId);
    el.querySelectorAll('[data-diet-recipe]').forEach(node => node.addEventListener('click', () => {
      const r = byId[node.dataset.dietRecipe];
      if (r) openRecipeModal(r);
    }));
    const loadBtn = document.getElementById('diet-load-week');
    if (loadBtn) loadBtn.addEventListener('click', () => loadMindDays(diet.plan(), 'the 7-day menu', diet.label, diet.emoji));
    if (diet.guide) renderMindView(document.getElementById('diet-mind-wrap'));
  }

  // 🩸 Iron guide tab — data in js/iron-guide.js.
  function renderIronGuide(el, q) {
    if (typeof IRON_GUIDE === 'undefined') { el.innerHTML = ''; return; }
    const G = IRON_GUIDE;
    const groups = G.groups.map(group => {
      const items = group.items.filter(it =>
        !q || (it.name + ' ' + it.serving + ' ' + (it.note || '')).toLowerCase().includes(q));
      if (!items.length) return '';
      return `<div class="guide-group">
        <div class="guide-group-title">${escHtml(group.label)}</div>
        ${group.blurb ? `<div class="guide-group-blurb">${escHtml(group.blurb)}</div>` : ''}
        ${items.map(it => `
          <div class="protein-row${it.fodmap === 'red' ? ' protein-row-avoid' : ''}">
            <span class="protein-emoji">${it.emoji}</span>
            <div class="protein-main">
              <div class="protein-name">${GUIDE_FODMAP_DOT[it.fodmap] || ''} ${escHtml(it.name)}</div>
              <div class="protein-serving">${escHtml(it.serving)}${it.note ? ' — ' + escHtml(it.note) : ''}</div>
            </div>
            <span class="protein-badge">${it.mg} mg</span>
          </div>`).join('')}
      </div>`;
    }).join('');
    if (q) { el.innerHTML = groups || guideNoResults('iron foods'); return; }
    const ironRecipes = getAllRecipes().filter(r => (r.tags || []).some(t => String(t).toLowerCase() === 'iron-boost'))
      .sort((a, b) => a.name.localeCompare(b.name));
    const day = G.sampleDay;
    const dayTotal = Math.round(day.meals.reduce((s, m) => s + m.mg, 0) * 10) / 10;
    el.innerHTML = `
      <div class="mind-section">
        <h3 class="mind-h">🩸 Iron from food</h3>
        <p class="mind-intro">${escHtml(G.need)}</p>
        <p class="mind-hint">🟢 low FODMAP at the serving shown · 🟡 check the portion or label · 🔴 high FODMAP</p>
      </div>
      ${groups}
      <div class="mind-section">
        <h3 class="mind-h">⬆️ Absorb more</h3>
        <ul class="mind-foryou">${G.boosters.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
        <h3 class="mind-h">⬇️ What blocks it</h3>
        <ul class="mind-foryou">${G.blockers.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
      </div>
      <div class="mind-section">
        <h3 class="mind-h">${escHtml(day.title)} <span class="mind-score-badge">≈ ${dayTotal} mg</span></h3>
        ${day.meals.map(m => `<div class="protein-row"><span class="protein-emoji">${m.slot.split(' ')[0]}</span><div class="protein-main"><div class="protein-name">${escHtml(m.slot.split(' ').slice(1).join(' '))}</div><div class="protein-serving">${escHtml(m.text)}</div></div><span class="protein-badge">${m.mg} mg</span></div>`).join('')}
      </div>
      ${ironRecipes.length ? `<div class="mind-section">
        <h3 class="mind-h">Iron-boost recipes <span class="mind-count">${ironRecipes.length}</span></h3>
        <p class="mind-hint" style="margin:0 0 10px">Each pairs iron foods with vitamin C. Tap to open.</p>
        <div class="recipe-grid diet-recipe-grid" data-recipe-ids="${ironRecipes.map(r => escHtml(r.id)).join(',')}"></div>
      </div>` : ''}
      <div class="mind-section"><p class="mind-intro" style="margin:0">⚠️ ${escHtml(G.note)}</p></div>`;
    fillRecipeGrids(el, Object.fromEntries(ironRecipes.map(r => [r.id, r])));
  }

  function renderDiningView() {



    const el = document.getElementById('dining-content');



    if (!el) return;



    el.innerHTML = DINING_GUIDE.map(d => `



      <div class="dining-card">



        <div class="dining-head"><span class="dining-emoji">${d.emoji}</span><span class="dining-cuisine">${escHtml(d.cuisine)}</span></div>



        <div class="dining-cols">



          <div class="dining-col safe">



            <div class="dining-col-title">✅ Safe orders</div>



            <ul>${d.safe.map(s => `<li>${escHtml(s)}</li>`).join('')}</ul>



          </div>



          <div class="dining-col avoid">



            <div class="dining-col-title">⛔ Skip / ask to remove</div>



            <ul>${d.avoid.map(s => `<li>${escHtml(s)}</li>`).join('')}</ul>



          </div>



        </div>



        <div class="dining-tip">💡 ${escHtml(d.tips)}</div>



      </div>`).join('');



  }











  // ══════════════════════════════════════════
  //  GUIDES — nutrition guides + my library
  // ══════════════════════════════════════════

  function getGuideEntries() {
    try { return JSON.parse(localStorage.getItem('fodmap-guides') || '[]'); }
    catch(e) { return []; }
  }

  function saveGuideEntries(list) {
    try { localStorage.setItem('fodmap-guides', JSON.stringify(list)); } catch(e) {}
    if (typeof syncFodmapToFirebase === 'function') syncFodmapToFirebase();
  }

  function genGuideId() {
    return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  // Only ever link out to real web addresses — anything else is dropped.
  function guideSafeUrl(u) {
    try {
      const p = new URL(String(u || ''));
      return (p.protocol === 'http:' || p.protocol === 'https:') ? p.href : '';
    } catch(e) { return ''; }
  }

  function renderGuidesView() {
    const el = document.getElementById('guides-content');
    if (!el) return;
    document.querySelectorAll('#guides-tabs .guide-tab').forEach(b =>
      b.classList.toggle('active', b.dataset.tab === guidesTab));
    const q = searchQuery.toLowerCase();
    if (guidesTab === 'protein') renderProteinGuide(el, q);
    else if (guidesTab === 'superfoods') renderSuperfoodsGuide(el, q);
    else if (guidesTab === 'nutrients') renderNutrientsGuide(el, q);
    else if (guidesTab === 'diets') renderDietsView(el);
    else if (guidesTab === 'iron') renderIronGuide(el, q);
    else if (guidesTab === 'tips') renderTipsGuide(el, q);
    else renderGuideLibrary(el, q);
  }

  function guideNoResults(what) {
    return `<div class="no-results"><div class="no-results-icon">🔍</div><p>No ${what} match your search.</p></div>`;
  }

  function renderProteinGuide(el, q) {
    const data = typeof HIGH_PROTEIN_GUIDE !== 'undefined' ? HIGH_PROTEIN_GUIDE : [];
    const groups = data.map(group => {
      const items = group.items.filter(it =>
        !q || (it.name + ' ' + it.serving + ' ' + (it.note || '')).toLowerCase().includes(q));
      if (!items.length) return '';
      return `<div class="guide-group">
        <div class="guide-group-title">${group.label}</div>
        ${group.blurb ? `<div class="guide-group-blurb">${escHtml(group.blurb)}</div>` : ''}
        ${items.map(it => `
          <div class="protein-row${it.fodmap === 'red' ? ' protein-row-avoid' : ''}">
            <span class="protein-emoji">${it.emoji}</span>
            <div class="protein-main">
              <div class="protein-name">${GUIDE_FODMAP_DOT[it.fodmap] || ''} ${escHtml(it.name)}</div>
              <div class="protein-serving">${escHtml(it.serving)}${it.note ? ' — ' + escHtml(it.note) : ''}</div>
            </div>
            <span class="protein-badge">${it.protein}g</span>
          </div>`).join('')}
      </div>`;
    }).join('');
    el.innerHTML = groups
      ? '<div class="guide-intro">💪 Ranked by protein per typical serving. 🟢 low-FODMAP as listed · 🟡 fine in the portion shown · 🔴 avoid. Plain meat, fish and eggs are all FODMAP-free.</div>' + groups
      : guideNoResults('foods');
  }

  function renderSuperfoodsGuide(el, q) {
    const data = typeof SUPERFOODS_GUIDE !== 'undefined' ? SUPERFOODS_GUIDE : [];
    const groups = data.map(group => {
      const items = group.items.filter(it =>
        !q || (it.name + ' ' + it.why + ' ' + it.use + ' ' + (it.portion || '')).toLowerCase().includes(q));
      if (!items.length) return '';
      return `<div class="guide-group">
        <div class="guide-group-title">${group.label}</div>
        ${group.blurb ? `<div class="guide-group-blurb">${escHtml(group.blurb)}</div>` : ''}
        ${items.map(it => `
          <div class="protein-row super-row">
            <span class="protein-emoji">${it.emoji}</span>
            <div class="protein-main">
              <div class="protein-name">${GUIDE_FODMAP_DOT[it.fodmap] || ''} ${escHtml(it.name)}${it.portion ? ` <span class="super-portion">${escHtml(it.portion)}</span>` : ''}</div>
              <div class="super-why">${escHtml(it.why)}</div>
              <div class="protein-serving">👉 ${escHtml(it.use)}</div>
            </div>
          </div>`).join('')}
      </div>`;
    }).join('');
    el.innerHTML = groups
      ? '<div class="guide-intro">🌟 The most nutrient-dense foods that stay gut-friendly. 🟢 low-FODMAP · 🟡 stick to the portion shown. Each one says what it does for you and the easiest way to eat it.</div>' + groups
      : guideNoResults('superfoods');
  }

  function renderNutrientsGuide(el, q) {
    const data = typeof NUTRIENTS_GUIDE !== 'undefined' ? NUTRIENTS_GUIDE : [];
    const cards = data.filter(n =>
      !q || (n.name + ' ' + n.kind + ' ' + n.why + ' ' + (n.low || '') + ' ' + n.sources.join(' ')).toLowerCase().includes(q)
    ).map(n => `
      <details class="nutrient-card"${q ? ' open' : ''}>
        <summary class="nutrient-summary">
          <span class="nutrient-emoji">${n.emoji}</span>
          <span class="nutrient-name">${escHtml(n.name)}</span>
          <span class="nutrient-kind">${escHtml(n.kind)}</span>
          <span class="nutrient-caret">▾</span>
        </summary>
        <div class="nutrient-body">
          <div class="nutrient-rda">🎯 <strong>How much:</strong> ${escHtml(n.rda)}</div>
          ${n.over50 ? `<div class="nutrient-over50">👵 ${escHtml(n.over50)}</div>` : ''}
          <div class="nutrient-why"><strong>Why you need it:</strong> ${escHtml(n.why)}</div>
          ${n.low ? `<div class="nutrient-low"><strong>Running low looks like:</strong> ${escHtml(n.low)}</div>` : ''}
          <div class="nutrient-sources-title">🥇 Best low-FODMAP sources</div>
          <ul class="nutrient-sources">${n.sources.map(s => `<li>${escHtml(s)}</li>`).join('')}</ul>
          ${n.tip ? `<div class="nutrient-tip">💡 ${escHtml(n.tip)}</div>` : ''}
        </div>
      </details>`).join('');
    el.innerHTML = cards
      ? '<div class="guide-intro">🧬 Recommended daily amounts (NIH values for adults), what each nutrient does, and where to get it without breaking FODMAP rules. Tap any card to open it — or search a nutrient or a food above.</div><div class="nutrient-list">' + cards + '</div>'
      : guideNoResults('nutrients');
  }

  function renderTipsGuide(el, q) {
    const data = typeof GUIDE_TIPS !== 'undefined' ? GUIDE_TIPS : [];
    const cards = data.filter(t =>
      !q || (t.title + ' ' + (t.sub || '') + ' ' + t.blocks.map(b => b.title + ' ' + b.list.join(' ')).join(' ')).toLowerCase().includes(q)
    ).map(t => `
      <details class="tipguide-card"${q ? ' open' : ''}>
        <summary class="tipguide-summary">
          <span class="tipguide-emoji">${t.emoji}</span>
          <span class="tipguide-titles">
            <span class="tipguide-title">${escHtml(t.title)}</span>
            ${t.sub ? `<span class="tipguide-sub">${escHtml(t.sub)}</span>` : ''}
          </span>
          <span class="nutrient-caret">▾</span>
        </summary>
        <div class="tipguide-body">
          ${t.blocks.map(b => `
            <div class="tipguide-block">
              <div class="tipguide-block-title">${escHtml(b.title)}</div>
              <ul>${b.list.map(li => `<li>${escHtml(li)}</li>`).join('')}</ul>
            </div>`).join('')}
        </div>
      </details>`).join('');
    el.innerHTML = cards
      ? '<div class="guide-intro">💡 Practical guides and food lists. Tap a card to open it. Want to save your own? Hit <strong>+ Add My Own</strong> up top — it lands in My Library.</div>' + cards
      : guideNoResults('guides');
  }

  function renderGuideLibrary(el, q) {
    let list = getGuideEntries().slice().sort((a, b) => (b.updated || 0) - (a.updated || 0));
    if (q) list = list.filter(g =>
      (g.title + ' ' + (g.tags || []).join(' ') + ' ' + (g.content || '') + ' ' + (g.url || '')).toLowerCase().includes(q));

    if (!list.length) {
      el.innerHTML = q ? guideNoResults('saved entries') : `
        <div class="glib-empty">
          <div class="glib-empty-icon">📌</div>
          <p><strong>Your library is empty.</strong></p>
          <p>Found a good article, a food list, or a tip online? Hit <strong>+ Add My Own</strong> and keep it here — searchable, synced to all your devices.</p>
          <button class="action-btn primary" id="glib-empty-add">+ Add your first one</button>
        </div>`;
      const b = document.getElementById('glib-empty-add');
      if (b) b.addEventListener('click', () => openGuideForm(null));
      return;
    }

    el.innerHTML = '<div class="glib-grid">' + list.map(g => {
      const meta = GUIDE_TYPE_META[g.type] || GUIDE_TYPE_META.note;
      const url = guideSafeUrl(g.url);
      return `<div class="glib-card" data-id="${g.id}">
        <div class="glib-card-top">
          <span class="glib-type">${meta.emoji} ${meta.label}</span>
          <button class="glib-edit" data-id="${g.id}" title="Edit" aria-label="Edit">✏️</button>
        </div>
        <div class="glib-title">${escHtml(g.title)}</div>
        ${(g.tags && g.tags.length) ? `<div class="glib-tags">${g.tags.map(t => `<span class="glib-tag">${escHtml(t)}</span>`).join('')}</div>` : ''}
        ${url ? `<a class="glib-link" href="${escHtml(url)}" target="_blank" rel="noopener">🔗 Open link</a>` : ''}
        ${renderGuideContent(g)}
      </div>`;
    }).join('') + '</div>';

    el.querySelectorAll('.glib-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = getGuideEntries().find(g => g.id === btn.dataset.id);
        if (entry) openGuideForm(entry);
      });
    });
  }

  function renderGuideContent(g) {
    const lines = String(g.content || '').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    if (g.type === 'list') {
      return `<ul class="glib-list">${lines.map(l => `<li>${escHtml(l.replace(/^[-•*]\s*/, ''))}</li>`).join('')}</ul>`;
    }
    const toP = ls => ls.map(l => `<p>${escHtml(l)}</p>`).join('');
    if (lines.length <= 6) return `<div class="glib-text">${toP(lines)}</div>`;
    return `<div class="glib-text">${toP(lines.slice(0, 4))}</div>` +
      `<details class="glib-more"><summary>Show ${lines.length - 4} more lines…</summary><div class="glib-text">${toP(lines.slice(4))}</div></details>`;
  }

  function openGuideForm(entry) {
    editingGuideId = entry ? entry.id : null;
    document.getElementById('guide-form-title').textContent = entry ? '✏️ Edit Entry' : '📌 Add to My Library';
    document.getElementById('gf-title').value   = entry ? entry.title : '';
    document.getElementById('gf-type').value    = entry ? (entry.type || 'note') : 'note';
    document.getElementById('gf-url').value     = entry ? (entry.url || '') : '';
    document.getElementById('gf-tags').value    = entry ? (entry.tags || []).join(', ') : '';
    document.getElementById('gf-content').value = entry ? (entry.content || '') : '';
    document.getElementById('gf-delete-btn').classList.toggle('hidden', !entry);
    openOverlay(document.getElementById('guide-form-overlay'));
    setTimeout(() => document.getElementById('gf-title').focus(), 100);
  }

  function closeGuideForm() {
    document.getElementById('guide-form-overlay').classList.add('hidden');
    document.body.style.overflow = '';
    editingGuideId = null;
  }

  function saveGuideEntry() {
    const title = document.getElementById('gf-title').value.trim();
    if (!title) { alert('Please give it a title.'); return; }
    const tags = document.getElementById('gf-tags').value.split(',').map(t => t.trim()).filter(Boolean);
    const list = getGuideEntries();
    const now = Date.now();
    const entry = {
      id: editingGuideId || genGuideId(),
      title,
      type: document.getElementById('gf-type').value,
      url: document.getElementById('gf-url').value.trim(),
      tags,
      content: document.getElementById('gf-content').value,
      created: now,
      updated: now,
    };
    const idx = list.findIndex(g => g.id === entry.id);
    if (idx >= 0) { entry.created = list[idx].created || now; list[idx] = entry; }
    else list.unshift(entry);
    saveGuideEntries(list);
    closeGuideForm();
    guidesTab = 'library';
    renderGuidesView();
  }

  (function initGuides() {
    const tabsEl = document.getElementById('guides-tabs');
    if (tabsEl) {
      tabsEl.querySelectorAll('.guide-tab').forEach(btn => {
        btn.addEventListener('click', () => {
          guidesTab = btn.dataset.tab;
          renderGuidesView();
        });
      });
    }
    const addBtn = document.getElementById('add-guide-btn');
    if (addBtn) addBtn.addEventListener('click', () => openGuideForm(null));
    document.getElementById('gf-cancel-btn').addEventListener('click', closeGuideForm);
    document.getElementById('guide-form-close').addEventListener('click', closeGuideForm);
    document.getElementById('gf-save-btn').addEventListener('click', saveGuideEntry);
    document.getElementById('gf-delete-btn').addEventListener('click', () => {
      if (!editingGuideId) return;
      if (!confirm('Delete this entry from your library?')) return;
      saveGuideEntries(getGuideEntries().filter(g => g.id !== editingGuideId));
      closeGuideForm();
      renderGuidesView();
    });
    document.getElementById('guide-form-overlay').addEventListener('click', e => {
      if (e.target === e.currentTarget) closeGuideForm();
    });
  })();

  // Convert every recipe to American measures in small pieces while the app
  // sits idle after opening, so the first search doesn't pause to do it.
  (function warmUSRecipes() {
    let list = null, i = 0;
    const step = deadline => {
      if (!list) list = getAllRecipes();
      const stopAt = performance.now() + 8;
      while (i < list.length && (deadline && deadline.timeRemaining ? deadline.timeRemaining() > 2 : performance.now() < stopAt)) {
        const r = list[i++];
        if (r) void r.ingredients;
      }
      if (i < list.length) schedule();
    };
    const schedule = () => (window.requestIdleCallback ? requestIdleCallback(step, { timeout: 2000 }) : setTimeout(() => step(null), 40));
    setTimeout(schedule, 1500);
  })();
  window.fodmapRefresh = function() {







    meals = loadMeals();







    progress = loadProgress();







    reminders = loadReminders();







    renderPlanner();







    renderProgress();







    renderFindsView();







    renderRecipeGrid();







    if (currentView === 'reminders') renderRemindersView();







    if (currentView === 'diary') renderDiaryView();







    if (currentView === 'reintro') renderReintroView();

    if (currentView === 'guides') renderGuidesView();

  };















  // ══════════════════════════════════════════







  //  INIT







  // ══════════════════════════════════════════







  renderPlanner();







  renderProgress();







  renderRemindersView();

  // Opened from the clipper queue's "Add to my recipes" button.
  (() => {
    const params = new URLSearchParams(location.search);
    const addedAt = params.get('import');
    if (!addedAt) return;
    history.replaceState(null, '', location.pathname);
    // Wait for the whole page: firebase-signin.js and firebase-sync.js load after this file,
    // and without them the queue read goes out unsigned and is refused.
    const go = () => setTimeout(() => openQueuedImport(addedAt), 0);
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  })();

  // ── Hand-off from The Dashboard (Kandy's planner page in Claude) ──
  // A link like  #plan-dinner=2026-12-28&text=Salmon%20and%20veggies  (or &id=<recipe id>)
  // plans that dinner here, so a dinner typed into The Dashboard lands in both places.
  // It only writes after the first cloud sync has succeeded on this device. Writing
  // earlier would stamp this device as the newest copy and could push an older meal
  // plan over the cloud one.
  (() => {
    const KEY = 'fodmapPlanDinner';
    const hit = /^#plan-dinner=(\d{4}-\d{2}-\d{2})&(id|text)=(.+)$/.exec(location.hash || '');
    if (hit) {
      try { sessionStorage.setItem(KEY, JSON.stringify({ date: hit[1], kind: hit[2], val: decodeURIComponent(hit[3]).trim().slice(0, 120) })); } catch (e) {}
      history.replaceState(null, '', location.pathname + location.search);
    }
    let job = null;
    try { job = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!job || !job.date || !job.val) return;
    const day = new Date(job.date + 'T12:00:00');
    if (isNaN(day)) { try { sessionStorage.removeItem(KEY); } catch (e) {} return; }
    const label = day.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    let done = false;
    const finish = msg => { done = true; try { sessionStorage.removeItem(KEY); } catch (e) {} showToast(msg); };
    const apply = ok => {
      if (done) return;
      // The first pull is about to reload the page: leave the job for the next load.
      if (window.fodmapReloading) return;
      if (!ok) { finish('Not added here: Our Table could not reach its cloud copy on this device. Open it where you are signed in and add ' + label + "'s dinner there."); return; }
      meals = loadMeals();
      const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const all = getAllRecipes();
      let recipe = null;
      if (job.kind === 'id') recipe = all.find(r => r.id === resolveRecipeId(job.val)) || null;
      else { const want = norm(job.val); recipe = all.find(r => norm(r.name) === want) || null; }
      if (job.kind === 'id' && !recipe) { finish('That recipe was not found, so nothing was planned.'); return; }
      const main = recipe ? { type: 'recipe', id: recipe.id } : { type: 'custom', text: job.val };
      if (!recipe && typeof estimateMealNutrition === 'function') {
        const g = estimateMealNutrition(job.val);
        if (g) main.nut = { cal: g.cal, protein: g.protein, fiber: g.fiber };
      }
      setSlotMain(job.date + '-dinner', main);
      saveMeals();
      const monday = d => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
      weekOffset = Math.round((monday(day) - monday(new Date())) / 6048e5);
      const tab = document.querySelector('[data-view="planner"]');
      if (currentView !== 'planner' && tab) tab.click();
      renderPlanner();
      finish('Dinner planned for ' + label + ': ' + (recipe ? recipe.name : job.val));
    };
    document.addEventListener('fodmap-sync-ready', e => setTimeout(() => apply(!!(e.detail && e.detail.ok)), 0), { once: true });
    // Cloud never answered (offline, blocked): say so instead of waiting forever.
    window.addEventListener('load', () => setTimeout(() => apply(window.fodmapSyncReady === 'ok'), 15000), { once: true });
  })();















})();







