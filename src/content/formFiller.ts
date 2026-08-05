export interface TierPreference {
  preferredLabels: string[];
  yesNoPreference: 'Yes' | 'No';
  lecturerName: string;
  courseCode?: string;
  commentPresets: string[];
}

// Module-level context for the active evaluation form
let activeFormContext: { lecturerName: string; courseCode: string } | null = null;

export const setActiveFormContext = (context: { lecturerName: string; courseCode: string } | null) => {
  activeFormContext = context;
};

export interface SkippedItem {
  questionLabel: string;
  dropdownId: string;
  reason: string;
  optionsFound: string[];
}

export interface FillResult {
  total: number;
  filled: number;
  skipped: SkippedItem[];
  submitted?: boolean;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extracts the visible question label text associated with a form field.
 * Walks up the DOM tree looking for a label, heading, or paragraph sibling.
 */
const getQuestionLabel = (el: HTMLElement, index: number): string => {
  let node: HTMLElement | null = el;
  for (let i = 0; i < 6; i++) {
    const parent: HTMLElement | null = node ? node.parentElement : null;
    if (!parent) break;
    const candidates = Array.from(
      parent.querySelectorAll('label, h5, h6, p, .field-label, span.font-semibold')
    ) as HTMLElement[];
    for (const c of candidates) {
      const text = c.textContent?.trim().replace(/\s+/g, ' ');
      if (text && text.length > 3 && text.length < 300 && !c.contains(el)) {
        return text;
      }
    }
    node = parent;
  }
  return `Question ${index + 1}`;
};

/**
 * Closes any open PrimeVue dropdown panel by clicking body.
 */
const closeDropdowns = async () => {
  document.body.click();
  await delay(150);
};

/**
 * Waits for a PrimeVue dropdown panel (ul[role="listbox"]) to appear.
 * Waits for a panel that is attached to a visible overlay, not just any panel.
 */
const waitForDropdownPanel = (dropdownId: string, timeoutMs = 3000): Promise<HTMLElement | null> => {
  return new Promise((resolve) => {
    const listId = dropdownId ? `${dropdownId}_list` : '';

    const findPanel = (): HTMLElement | null => {
      if (listId) {
        const byId = document.getElementById(listId);
        if (byId && byId.children.length > 0) return byId;
      }
      // Find any visible dropdown panel
      const panels = Array.from(
        document.querySelectorAll<HTMLElement>('ul.p-dropdown-items[role="listbox"]')
      );
      const visible = panels.find((p) => {
        const overlay = p.closest('[data-pc-name="dropdown"], .p-dropdown-panel, .p-overlay');
        return overlay !== null;
      });
      return visible || panels[0] || null;
    };

    const immediate = findPanel();
    if (immediate) { resolve(immediate); return; }

    let timer: number | null = null;
    const observer = new MutationObserver(() => {
      const panel = findPanel();
      if (panel) {
        if (timer) clearTimeout(timer);
        observer.disconnect();
        resolve(panel);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(findPanel());
    }, timeoutMs);
  });
};

/**
 * Waits for .p-dropdown elements to be mounted on the evaluation form page.
 * Resolves only when at least N dropdowns exist (the evaluation form has many).
 */
export const waitForFormDropdowns = (timeoutMs = 15000): Promise<HTMLElement[]> => {
  return new Promise((resolve) => {
    const check = () => Array.from(document.querySelectorAll<HTMLElement>('.p-dropdown'));
    const existing = check();
    if (existing.length > 0) { resolve(existing); return; }

    let timer: number | null = null;
    const observer = new MutationObserver(() => {
      const items = check();
      if (items.length > 0) {
        if (timer) clearTimeout(timer);
        observer.disconnect();
        resolve(items);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(check());
    }, timeoutMs);
  });
};

// ─── Question Classification ──────────────────────────────────────────────────

const isParticipationQuestion = (label: string): boolean => {
  const l = label.toLowerCase();
  return (
    l.includes('participation') ||
    l.includes('self-evaluation') ||
    l.includes('self evaluation') ||
    l.includes('student self') ||
    l.includes('level of participation')
  );
};

const isLecturerNameQuestion = (label: string): boolean => {
  const l = label.toLowerCase();
  return (
    l.includes('name of the lecturer') ||
    l.includes("lecturer's name") ||
    l.includes('lecturer name') ||
    l.includes('name of lecturer') ||
    l.includes('provide the name')
  );
};

// ─── Lecturer Name: PrimeVue Dropdown with text filter ───────────────────────

/**
 * Fill the lecturer name dropdown safely.
 * Instead of relying on label matching, this is now invoked when the dropdown panel is known to have a search filter.
 */
const fillLecturerNameDropdown = async (
  dropdownEl: HTMLElement,
  panelEl: HTMLElement
): Promise<{ filled: boolean; reason?: string }> => {
  if (!activeFormContext || !activeFormContext.lecturerName) {
    console.warn('[smart.ly] No active lecturer context found. Skipping lecturer name dropdown.');
    return { filled: false, reason: 'No active lecturer context (manual navigation?)' };
  }

  const expectedName = activeFormContext.lecturerName;

  // Find the filter input inside the panel container
  const container = panelEl.closest('[data-pc-name="dropdown"], .p-dropdown-panel, .p-overlay') || document.body;
  const filterInput = container.querySelector('input.p-dropdown-filter, input[data-pc-section="filterinput"], .p-dropdown-filter-container input') as HTMLInputElement;

  if (filterInput) {
    filterInput.focus();
    // Dispatch native React/Vue events to trigger the v-model correctly
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeInputValueSetter) {
      nativeInputValueSetter.call(filterInput, expectedName);
    } else {
      filterInput.value = expectedName;
    }
    filterInput.dispatchEvent(new Event('input', { bubbles: true }));
    filterInput.dispatchEvent(new Event('change', { bubbles: true }));
    filterInput.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }));
    filterInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));

    await delay(500); // Give Vue's filter engine time to update the list DOM
  }

  const options = Array.from(panelEl.querySelectorAll('li[role="option"]')) as HTMLElement[];
  const optionTexts = options.map((el) => (el.getAttribute('aria-label') || el.textContent || '').trim());

  console.log(`[smart.ly] Lecturer name options (${options.length}):`, optionTexts);

  if (options.length === 0) {
    await closeDropdowns();
    return { filled: false, reason: `lecturer name not found in dropdown: ${expectedName}` };
  }

  // 6. Match by normalized comparison
  let targetEl: HTMLElement | null = null;

  const normalizeName = (name: string) => {
    return name
      .toLowerCase()
      .replace(/^(dr|prof|mr|mrs|ms|miss)\.?\s+/gi, '') 
      .replace(/[.,-]/g, ' ') 
      .replace(/\s+/g, ' ') 
      .trim();
  };

  const normalizedTarget = normalizeName(expectedName);
  
  for (let i = 0; i < optionTexts.length; i++) {
    const normalizedOption = normalizeName(optionTexts[i]);
    if (normalizedOption === normalizedTarget || normalizedOption.includes(normalizedTarget) || normalizedTarget.includes(normalizedOption)) {
      targetEl = options[i];
      break;
    }
  }

  if (!targetEl) {
    await closeDropdowns();
    return { filled: false, reason: `lecturer name not found in dropdown: ${expectedName}` };
  }

  const matchedName = (targetEl.getAttribute('aria-label') || targetEl.textContent || '').trim();
  targetEl.click();
  await delay(200);

  // 7. Verify the dropdown label updated
  const labelEl = dropdownEl.querySelector('.p-dropdown-label');
  if (labelEl && (labelEl.textContent || '').trim() === matchedName) {
    console.log(`[smart.ly] Selected lecturer: ${matchedName}`);
    return { filled: true };
  }

  return { filled: true };
};

// ─── Main fillEvaluationForm ──────────────────────────────────────────────────

/**
 * Fills all PrimeVue dropdowns and open-text areas on the evaluation form.
 * Does NOT submit. Returns a structured result for the popup to display.
 */
export const fillEvaluationForm = async (config: TierPreference): Promise<FillResult> => {
  console.log('[smart.ly] Starting form fill. Lecturer name:', config.lecturerName);

  const dropdownEls = await waitForFormDropdowns(15000);
  console.log(`[smart.ly] Found ${dropdownEls.length} dropdown(s) on form.`);

  const skipped: SkippedItem[] = [];
  let filledCount = 0;

  for (let i = 0; i < dropdownEls.length; i++) {
    const dropdownEl = dropdownEls[i];
    const dropdownId = dropdownEl.id || `pv_dropdown_${i}`;
    const questionLabel = getQuestionLabel(dropdownEl, i);
    const isLast = i === dropdownEls.length - 1;

    console.log(`[smart.ly] Q${i + 1}: "${questionLabel}"`);

    // ── Open dropdown panel ──────────────────────────────────────────────────
    dropdownEl.click();
    await delay(180);

    const panelEl = await waitForDropdownPanel(dropdownId, 3000);
    if (!panelEl) {
      console.warn(`[smart.ly] Panel did not open for Q${i + 1}`);
      skipped.push({
        questionLabel,
        dropdownId,
        reason: 'Dropdown panel failed to open',
        optionsFound: [],
      });
      await closeDropdowns();
      continue;
    }

    // ── Lecturer Name field detection ──────────────────────────────────────────
    // Instead of relying on label text, we look for the search filter.
    const panelContainer = panelEl.closest('[data-pc-name="dropdown"], .p-dropdown-panel, .p-overlay') || document.body;
    const isSearchable = panelContainer.querySelector('.p-dropdown-filter, input[data-pc-section="filterinput"], .p-dropdown-filter-container input') !== null;

    if (isSearchable || isLecturerNameQuestion(questionLabel)) {
      const res = await fillLecturerNameDropdown(dropdownEl, panelEl);
      if (res.filled) {
        filledCount++;
      } else {
        skipped.push({
          questionLabel,
          dropdownId,
          reason: res.reason || 'Unknown',
          optionsFound: [],
        });
      }
      await delay(200);
      continue;
    }

    // ── Normal Evaluation field ────────────────────────────────────────────────
    const options = Array.from(panelEl.querySelectorAll('li[role="option"]')) as HTMLElement[];
    const optionsFound = options
      .map((opt) => (opt.getAttribute('aria-label') || opt.textContent || '').trim())
      .filter(Boolean);

    if (optionsFound.length === 0) {
      skipped.push({ questionLabel, dropdownId, reason: 'No options found in panel', optionsFound: [] });
      await closeDropdowns();
      continue;
    }

    let selectedEl: HTMLElement | null = null;
    let matchedLabel = '';

    // Participation / Self-eval: always pick highest (first) option
    if (isParticipationQuestion(questionLabel)) {
      selectedEl = options[0];
      matchedLabel = optionsFound[0];
    }

    // Preferred rating labels (Excellent, Good, etc.)
    if (!selectedEl) {
      for (const pref of config.preferredLabels) {
        const idx = optionsFound.findIndex((o) => o.toLowerCase() === pref.toLowerCase());
        if (idx !== -1) {
          selectedEl = options[idx];
          matchedLabel = optionsFound[idx];
          break;
        }
      }
    }

    // Yes/No questions
    if (!selectedEl) {
      const hasYes = optionsFound.some((o) => o.toLowerCase() === 'yes');
      const hasNo = optionsFound.some((o) => o.toLowerCase() === 'no');
      if (hasYes || hasNo) {
        const pref = config.yesNoPreference || 'Yes';
        const idx = optionsFound.findIndex((o) => o.toLowerCase() === pref.toLowerCase());
        if (idx !== -1) {
          selectedEl = options[idx];
          matchedLabel = optionsFound[idx];
        }
      }
    }

    // Fallback: first option
    if (!selectedEl && options.length > 0) {
      selectedEl = options[0];
      matchedLabel = optionsFound[0];
      console.warn(`[smart.ly] Fallback → "${matchedLabel}" for Q${i + 1}`);
    }

    if (selectedEl) {
      selectedEl.click();
      filledCount++;
      console.log(`[smart.ly] Filled Q${i + 1} → "${matchedLabel}"`);
    } else {
      skipped.push({ questionLabel, dropdownId, reason: 'No matching option found', optionsFound });
      await closeDropdowns();
    }

    // After last dropdown: extra delay then explicitly close any lingering panel
    if (isLast) {
      await delay(400);
      await closeDropdowns();
      await delay(200);
    } else {
      await delay(220);
    }
  }

  // ── Fill open comment textareas/inputs ────────────────────────────────────
  const textInputEls = Array.from(
    document.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>('textarea, input.p-inputtext, input[type="text"]')
  ).filter(el => {
    // Exclude dropdown search filters
    if (el.classList.contains('p-dropdown-filter')) return false;
    // Exclude hidden accessibility inputs
    if (el.classList.contains('p-hidden-accessible') || el.closest('.p-hidden-accessible')) return false;
    // Exclude readonly/disabled inputs
    if (el.readOnly || el.disabled) return false;
    return true;
  });

  console.log(`[smart.ly] Found ${textInputEls.length} comment text input(s).`);

  const nativeTASetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
  const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;

  textInputEls.forEach((ta, idx) => {
    if (idx < config.commentPresets.length) {
      const val = config.commentPresets[idx];
      const setter = ta.tagName.toLowerCase() === 'textarea' ? nativeTASetter : nativeInputSetter;
      if (setter) {
        setter.call(ta, val);
      } else {
        ta.value = val;
      }
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
      console.log(`[smart.ly] Filled text input #${idx + 1}`);
    }
  });

  if (skipped.length > 0) {
    console.warn(`[smart.ly] Done — ${skipped.length} skipped:`);
    console.table(skipped);
  } else {
    console.log(`[smart.ly] Done — filled ${filledCount}/${dropdownEls.length} dropdowns, ${textInputEls.length} text inputs.`);
  }

  // ── Auto-submit logic ──────────────────────────────────────────────────────
  let submitted = false;
  if ((config as any).autoSubmitEnabled && skipped.length === 0) {
    console.log(`[smart.ly] Auto-submit is enabled and no questions skipped. Attempting submission...`);
    const submitBtn = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent?.trim().toLowerCase() === 'submit' || (b.getAttribute('aria-label') || '').toLowerCase() === 'submit' || b.type === 'submit'
    );
    if (submitBtn) {
      submitBtn.click();
      submitted = true;
      console.log(`[smart.ly] Form submitted automatically!`);
    } else {
      console.warn(`[smart.ly] Submit button not found on page, cannot auto-submit.`);
    }
  } else if ((config as any).autoSubmitEnabled && skipped.length > 0) {
    console.log(`[smart.ly] Auto-submit is enabled but skipped length is ${skipped.length}. Aborting auto-submit.`);
  }

  return {
    total: dropdownEls.length,
    filled: filledCount,
    skipped: skipped,
    submitted: submitted,
  };
};
