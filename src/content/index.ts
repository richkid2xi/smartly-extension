import { getLecturerList, triggerEvaluate } from './listParser';
import { getCurrentView, onRouteChange, ViewType } from './routeWatcher';
import { fillEvaluationForm, TierPreference, setActiveFormContext } from './formFiller';
import { getStorageData, setStorageData } from '../shared/storage';
import { AssistantWidget } from './assistantWidget';

// ─── Security: strict origin allow-list ───────────────────────────────────────
const ALLOWED_ORIGIN = 'https://gctusip.gctu.edu.gh';

function isAllowedOrigin(): boolean {
  return (
    location.origin === ALLOWED_ORIGIN ||
    location.hostname === 'gctusip.gctu.edu.gh'
  );
}

// ─── Security: sanitize string input from messages ────────────────────────────
function sanitizeString(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>"'`]/g, '').substring(0, maxLen).trim();
}

function sanitizeNumber(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

if (!isAllowedOrigin()) {
  console.warn('[smart.ly] Content script blocked: not on allowed origin.');
} else {

  console.log('[smart.ly] Content script loaded on page:', location.hash);

  // ─── Assistant Widget ─────────────────────────────────────────────────────────
  const widget = new AssistantWidget();

  // ─── Route Listener & Broadcaster ─────────────────────────────────────────────
  onRouteChange((view, isContentUpdate) => {
    // Update widget state based on route
    widget.setState(view);

    // Attempt to broadcast to popup so it can auto-refresh
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ action: 'VIEW_CHANGED', view, isContentUpdate }).catch(() => {
        // Ignore errors if popup is closed
      });
    }
  });

  // Default tier configuration fallback
  const DEFAULT_TEST_CONFIG: TierPreference = {
    preferredLabels: ['Good', 'Excellent', 'Average', 'Fair', 'Poor'],
    yesNoPreference: 'Yes',
    lecturerName: '',
    commentPresets: [
      'Punctual, structured lectures, and responsive outside class.',
      'Clear presentation of course outline and practical examples.',
      'None, the face-to-face learning environment was interactive.',
      'None.',
      'Face-to-face teaching because it allows direct engagement.',
      'Keep providing timely feedback on assignments and quizzes.',
    ],
  };

  const smartlyHelpers = {
    getLecturerList,
    triggerEvaluate,
    getCurrentView,
    onRouteChange,
    fillEvaluationForm: (config?: TierPreference) =>
      fillEvaluationForm(config || DEFAULT_TEST_CONFIG),
  };

  // Expose for DevTools debugging (read-only helpers only)
  (window as unknown as { smartly?: object }).smartly = Object.freeze(smartlyHelpers);

  // ─── Sync courses to storage (on evaluation list view only) ────────────────

  const syncLecturersToStorage = async () => {
    if (getCurrentView() !== 'list') return;
    try {
      const freshEntries = await getLecturerList();
      if (freshEntries.length === 0) return;

      const storage = await getStorageData();
      const existingMap = new Map(storage.courses.map((c) => [c.courseCode, c]));

      const updatedCourses = freshEntries.map((entry, idx) => {
        const existing = existingMap.get(entry.courseCode);
        return {
          id: entry.courseCode || `row_${idx}`,
          courseCode: entry.courseCode,
          courseTitle: entry.courseTitle,
          lecturerName: entry.lecturerName,
          hashId: '',
          rowIndex: entry.rowIndex,
          status: existing?.status || ('Not Started' as const),
          selectedTier: existing?.selectedTier || 'Good',
        };
      });

      await setStorageData({ courses: updatedCourses, lastUpdated: Date.now() });
      console.log('[smart.ly] Synced', updatedCourses.length, 'courses to storage.');
    } catch (err) {
      console.error('[smart.ly] Failed syncing courses to storage:', err);
    }
  };

  // Handle route transitions
  onRouteChange(async (view: ViewType) => {
    if (view === 'list') {
      await syncLecturersToStorage();
    }
  });

  // ─── Message Listener ───────────────────────────────────────────────────────

  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      // Security: only accept messages from our own extension
      if (sender.id !== chrome.runtime.id) {
        console.warn('[smart.ly] Blocked message from unknown sender:', sender.id);
        return false;
      }

      const action = sanitizeString(message?.action, 50);
      const payload = message?.payload || {};

      if (action === 'GET_VIEW') {
        sendResponse({ view: getCurrentView() });
        return true;
      }

      if (action === 'PARSE_LECTURERS') {
        // Only return data if we're actually on the evaluation page
        if (getCurrentView() === 'none') {
          sendResponse({ lecturers: [], notOnPage: true });
          return true;
        }
        getLecturerList().then((lecturers) => {
          sendResponse({ lecturers });
        }).catch((err) => {
          console.error('[smart.ly] PARSE_LECTURERS error:', err);
          sendResponse({ lecturers: [] });
        });
        return true;
      }

      if (action === 'GO_AND_FILL') {
        const rowIndex = sanitizeNumber(payload.rowIndex);
        if (rowIndex === null) {
          sendResponse({ success: false, error: 'Invalid rowIndex' });
          return true;
        }

        // Validate tierConfig inputs
        const rawConfig = payload.tierConfig || {};
        const tierConfig: TierPreference = {
          preferredLabels: Array.isArray(rawConfig.preferredLabels)
            ? (rawConfig.preferredLabels as unknown[])
                .map((l) => sanitizeString(l, 50))
                .filter(Boolean)
            : ['Good'],
          yesNoPreference:
            rawConfig.yesNoPreference === 'No' ? 'No' : 'Yes',
          lecturerName: sanitizeString(rawConfig.lecturerName, 150),
          courseCode: sanitizeString(rawConfig.courseCode, 50),
          commentPresets: Array.isArray(rawConfig.commentPresets)
            ? (rawConfig.commentPresets as unknown[])
                .map((c) => sanitizeString(c, 500))
            : DEFAULT_TEST_CONFIG.commentPresets,
        };

        (async () => {
          try {
            console.log(`[smart.ly] GO_AND_FILL for row ${rowIndex}, lecturer: "${tierConfig.lecturerName}"`);
            
            setActiveFormContext({ lecturerName: tierConfig.lecturerName || '', courseCode: tierConfig.courseCode || '' });

            if (getCurrentView() === 'form') {
              console.log(`[smart.ly] Already on form page. Filling directly without navigation.`);
            } else {
              // Step 1: Click Evaluate menu link for row (fallback to courseCode match if index changes)
              try {
                await triggerEvaluate(rowIndex, tierConfig.courseCode);
              } catch (err: any) {
                if (err.message?.includes('Invalid rowIndex') || err.message?.includes('Total rows available')) {
                  sendResponse({ success: false, error: 'Course not found in table. Please refresh the page or go back to the course list.' });
                  return;
                }
                throw err;
              }

              // Wait for navigation
              let waitAttempts = 0;
              while (getCurrentView() !== 'form' && waitAttempts < 20) {
                await new Promise((r) => setTimeout(r, 250));
                waitAttempts++;
              }

              if (getCurrentView() !== 'form') {
                sendResponse({ success: false, error: 'Navigation to form view timed out' });
                return;
              }

              // Small buffer after route change
              await new Promise((r) => setTimeout(r, 800));
            }

            // Step 2: Fill the form
            // Merge autoSubmitEnabled into config so formFiller knows whether to submit
            const fillRes = await fillEvaluationForm({ ...tierConfig, autoSubmitEnabled: !!payload.autoSubmitEnabled } as any);
            setActiveFormContext(null);

            // Step 5: Persist fill result to storage immediately
            try {
              const data = await getStorageData();
              const targetCourse = data.courses[rowIndex];
              if (targetCourse) {
                // Determine new status based on skips and autoSubmit result
                const isSkipped = (fillRes.skipped || []).length > 0;
                let newStatus = 'Filled';
                if ((fillRes as any).submitted) newStatus = 'Submitted';
                else if (isSkipped) newStatus = 'Filled (needs review)';

                const updatedCourses = [...data.courses];
                updatedCourses[rowIndex] = {
                  ...targetCourse,
                  status: newStatus as any,
                  lastFillResult: {
                    total: fillRes.total,
                    filled: fillRes.filled,
                    skipped: (fillRes.skipped || []).map((s: any) => ({
                      questionLabel: s.questionLabel,
                      reason: s.reason,
                    })),
                  },
                };
                await setStorageData({ courses: updatedCourses });
                console.log(`[smart.ly] Persisted ${newStatus} status for row ${rowIndex}`);
              }
            } catch (storageErr) {
              console.error('[smart.ly] Failed writing fill result to storage:', storageErr);
            }

            sendResponse({ success: true, result: fillRes });
          } catch (err) {
            console.error('[smart.ly] GO_AND_FILL error:', err);
            setActiveFormContext(null);
            sendResponse({ success: false, error: String(err) });
          }
        })();

        return true;
      }

      if (action === 'FILL_CURRENT_FORM') {
        const rawConfig = payload.tierConfig || {};
        const fillConfig: TierPreference = {
          ...DEFAULT_TEST_CONFIG,
          lecturerName: sanitizeString(rawConfig.lecturerName, 150),
          preferredLabels: Array.isArray(rawConfig.preferredLabels)
            ? (rawConfig.preferredLabels as unknown[]).map((l) => sanitizeString(l, 50)).filter(Boolean)
            : DEFAULT_TEST_CONFIG.preferredLabels,
          yesNoPreference: rawConfig.yesNoPreference === 'No' ? 'No' : 'Yes',
        };
        fillEvaluationForm(fillConfig)
          .then((result) => sendResponse({ success: true, result }))
          .catch((err) => sendResponse({ success: false, error: String(err) }));
        return true;
      }

      return false;
    });
  }

} // end isAllowedOrigin guard
