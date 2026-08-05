import { LecturerEntry } from '../shared/types';

export type { LecturerEntry };

/**
 * Waits for table body rows to be rendered in DOM using MutationObserver.
 * Times out after timeoutMs if no rows appear.
 */

/**
 * Queries table body rows using flexible PrimeVue and standard table selectors.
 */
export const queryTableRows = (): HTMLTableRowElement[] => {
  const selectors = [
    'table.p-datatable-table > tbody.p-datatable-tbody > tr',
    'tbody.p-datatable-tbody > tr',
    'div.p-datatable tbody > tr',
    'table tbody > tr',
    'tr[data-pc-section="row"]',
  ];

  for (const selector of selectors) {
    const rows = Array.from(document.querySelectorAll<HTMLTableRowElement>(selector));
    // Filter out header / footer rows or empty placeholders if any
    const validRows = rows.filter((r) => r.querySelectorAll('td').length >= 2);
    if (validRows.length > 0) {
      return validRows;
    }
  }

  return [];
};

/**
 * Waits for table body rows to be rendered in DOM using MutationObserver.
 * Times out after timeoutMs if no rows appear.
 */
export const waitForTableRows = (timeoutMs = 10000): Promise<HTMLTableRowElement[]> => {
  return new Promise((resolve) => {
    const existingRows = queryTableRows();
    if (existingRows.length > 0) {
      resolve(existingRows);
      return;
    }

    let timer: number | null = null;

    const observer = new MutationObserver(() => {
      const rows = queryTableRows();
      if (rows.length > 0) {
        if (timer) clearTimeout(timer);
        observer.disconnect();
        resolve(rows);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    timer = window.setTimeout(() => {
      observer.disconnect();
      const rows = queryTableRows();
      if (rows.length === 0) {
        console.warn('[smart.ly] Timeout waiting for table rows. DOM summary:', {
          tables: document.querySelectorAll('table').length,
          pDatatables: document.querySelectorAll('.p-datatable').length,
          allTrs: document.querySelectorAll('tr').length,
        });
      }
      resolve(rows);
    }, timeoutMs);
  });
};

/**
 * Parses the current course/lecturer table rows on the portal.
 */
export const getLecturerList = async (): Promise<LecturerEntry[]> => {
  const rows = await waitForTableRows(10000);
  
  if (rows.length === 0) {
    console.warn('[smart.ly] No lecturer table rows found in DOM after wait.');
    return [];
  }

  const entries: LecturerEntry[] = [];

  rows.forEach((row, index) => {
    const cells = Array.from(row.querySelectorAll('td'));
    if (cells.length < 2) {
      console.warn(`[smart.ly] Row ${index} does not have expected cell count:`, row);
      return;
    }

    const cellTexts = cells.map(c => c.textContent?.trim() || '');
    let courseRawText = cellTexts[0] || '';
    
    // Sometimes the portal prefixes the course cell text with "Course" for layout/a11y
    courseRawText = courseRawText.replace(/^Course\s*/i, '').trim();
    
    // Heuristic: Find the cell containing the lecturer's name
    // Look for common titles first
    const titleRegex = /(dr|prof|mr|mrs|ms|miss)\.?\s+/i;
    let lecturerName = cellTexts.find(text => titleRegex.test(text)) || '';
    
    // Fallback: usually column 2 (3rd column) or column 1 if small table
    if (!lecturerName) {
      lecturerName = cellTexts.length > 2 ? cellTexts[2] : cellTexts[1];
    }
    
    // Clean up unwanted prefixes (e.g. "LecturerMr" -> "Mr")
    lecturerName = lecturerName.replace(/^Lecturer\s*/i, '').trim();
    const rowFullText = row.textContent?.toLowerCase() || '';

    let courseCode = courseRawText;
    let courseTitle = courseRawText;

    const dashIndex = courseRawText.indexOf(' - ');
    if (dashIndex !== -1) {
      courseCode = courseRawText.substring(0, dashIndex).trim();
      courseTitle = courseRawText.substring(dashIndex + 3).trim();
    }

    // Detect real-time evaluation status from DOM elements/badges
    let status: 'Not Started' | 'Filled' | 'Submitted' = 'Not Started';
    if (
      rowFullText.includes('evaluated') ||
      rowFullText.includes('submitted') ||
      rowFullText.includes('completed') ||
      rowFullText.includes('done')
    ) {
      status = 'Submitted';
    }

    entries.push({
      courseCode,
      courseTitle,
      lecturerName,
      rowIndex: index,
      status,
    });
  });

  return entries;
};

/**
 * Triggers the "Evaluate" dropdown menu item for a given row index.
 */
export const triggerEvaluate = async (rowIndex: number, courseCode?: string): Promise<void> => {
  // Wait up to 10 seconds for table rows to be present in DOM
  const rows = await waitForTableRows(10000);

  let targetIndex = rowIndex;
  if (courseCode) {
    const matchedIndex = rows.findIndex((r) => {
      const text = r.querySelector('td')?.textContent?.trim() || '';
      return text.includes(courseCode);
    });
    if (matchedIndex !== -1) {
      targetIndex = matchedIndex;
    }
  }

  if (targetIndex < 0 || targetIndex >= rows.length) {
    const errMsg = `[smart.ly] Invalid rowIndex ${targetIndex}. Total rows available: ${rows.length}`;
    console.error(errMsg);
    throw new Error(errMsg);
  }

  const row = rows[targetIndex];
  
  // Extract course code for logging context
  const firstCellText = row.querySelector('td')?.textContent?.trim() || '';
  const courseCodeLog = firstCellText.includes(' - ') ? firstCellText.split(' - ')[0] : firstCellText;

  // Find p-menubar trigger button
  const triggerEl = row.querySelector<HTMLAnchorElement>(
    '.p-menubar a[role="button"][aria-haspopup="true"], a[role="button"][aria-haspopup="true"], .p-menubar a[role="button"]'
  );

  if (!triggerEl) {
    const errMsg = `[smart.ly] Could not find Evaluate trigger menu for row ${targetIndex} (${courseCodeLog})`;
    console.error(errMsg, row);
    throw new Error(errMsg);
  }

  // Click the menubar trigger icon
  triggerEl.click();

  // Wait for menu list to expand (either inside row or overlay appended to body)
  const evaluateLink = await new Promise<HTMLAnchorElement | null>((resolve) => {
    const findEvaluateLink = (): HTMLAnchorElement | null => {
      // Look inside row or globally (in case PrimeVue mounts overlay in body)
      const menuItems = Array.from(
        document.querySelectorAll<HTMLAnchorElement>(
          '.p-menubar-root-list .p-menuitem-link, .p-menuitem-link, a[data-pc-section="action"]'
        )
      );

      for (const item of menuItems) {
        const textEl = item.querySelector('.p-menuitem-text') || item;
        if (textEl.textContent?.trim().toLowerCase() === 'evaluate') {
          return item;
        }
      }
      return null;
    };

    const immediate = findEvaluateLink();
    if (immediate) {
      resolve(immediate);
      return;
    }

    let timer: number | null = null;
    const observer = new MutationObserver(() => {
      const link = findEvaluateLink();
      if (link) {
        if (timer) clearTimeout(timer);
        observer.disconnect();
        resolve(link);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    });

    timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(findEvaluateLink());
    }, 2000);
  });

  if (!evaluateLink) {
    const errMsg = `[smart.ly] Menubar menu opened but "Evaluate" item not found for row ${rowIndex} (${courseCodeLog})`;
    console.error(errMsg);
    throw new Error(errMsg);
  }

  // Click Evaluate action link
  evaluateLink.click();
  console.log(`[smart.ly] Successfully triggered Evaluate for row ${rowIndex} (${courseCodeLog})`);
};
