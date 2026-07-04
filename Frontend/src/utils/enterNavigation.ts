/**
 * Utility to implement Enter Key Focus Navigation globally inside forms.
 */

// Helper to determine if an element is visible
function isVisible(el: HTMLElement): boolean {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') {
        return false;
    }
    // If the element has 0 width or height, and no layout rectangles, it's not visible
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
}

// Helper to find the primary Submit or Save button in a container
function findPrimarySubmitButton(container: HTMLElement): HTMLElement | null {
    const buttons = Array.from(
        container.querySelectorAll('button, input[type="submit"], input[type="button"]')
    ) as HTMLElement[];

    const activeButtons = buttons.filter((btn) => {
        const isButtonDisabled = (btn as any).disabled || btn.getAttribute('disabled') !== null;
        return !isButtonDisabled && isVisible(btn);
    });

    if (activeButtons.length === 0) {
        return null;
    }

    // 1. Look for type="submit"
    const submitBtn = activeButtons.find((btn) => btn.getAttribute('type') === 'submit');
    if (submitBtn) {
        return submitBtn;
    }

    // 2. Look for primary texts
    const primaryTextBtn = activeButtons.find((btn) => {
        const text = (btn.textContent || (btn as HTMLInputElement).value || '').toLowerCase().trim();
        // Exclude cancel/back buttons
        const isSecondary = /cancel|back|delete|remove|close|reset|clear|discard|prev|next|skip/i.test(text);
        if (isSecondary) return false;
        return /save|submit|create|update|confirm|login|sign\s*in|verify|pay|ok|add|send/i.test(text);
    });
    if (primaryTextBtn) {
        return primaryTextBtn;
    }

    // 3. Look for classes indicating primary action
    const classBtn = activeButtons.find((btn) => {
        const className = btn.className || '';
        return /bg-(?:blue|indigo|orange|green|emerald|primary|theme)/.test(className);
    });
    if (classBtn) {
        return classBtn;
    }

    // 4. Default to the last button (since submit/primary is usually on the right/end)
    // provided it doesn't say "cancel" or "back"
    const lastNonCancelBtn = [...activeButtons].reverse().find((btn) => {
        const text = (btn.textContent || (btn as HTMLInputElement).value || '').toLowerCase().trim();
        return !/cancel|back|close|discard/i.test(text);
    });
    if (lastNonCancelBtn) {
        return lastNonCancelBtn;
    }

    // 5. Fallback to the first active button
    return activeButtons[0] || null;
}

export function setupEnterNavigation(): () => void {
    const handleKeyDown = (event: KeyboardEvent) => {
        // Only intercept 'Enter' key
        if (event.key !== 'Enter') {
            return;
        }

        // Do not interfere with keyboard shortcuts (Ctrl+Enter, Shift+Enter, Alt+Enter, Meta+Enter)
        if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
            return;
        }

        const activeElement = document.activeElement as HTMLElement | null;
        if (!activeElement) {
            return;
        }

        // Preserve multiline text areas where Enter is intended to create a new line
        if (activeElement.tagName === 'TEXTAREA') {
            return;
        }

        // Skip custom dropdowns/comboboxes that are currently open/expanded
        const isDropdownExpanded =
            activeElement.getAttribute('aria-expanded') === 'true' ||
            activeElement.closest('[aria-expanded="true"]') !== null;
        if (isDropdownExpanded) {
            return;
        }

        const tagName = activeElement.tagName;
        const isInput = tagName === 'INPUT';
        const isSelect = tagName === 'SELECT';
        const isButton = tagName === 'BUTTON';

        // Find closest container to search inside
        let container = activeElement.closest('form') as HTMLElement | null;
        if (!container) {
            // Look for a modal or panel/card wrapper
            container = activeElement.closest(
                '.modal-content, [role="dialog"], .p-6, .rounded-2xl, .bg-white, .bg-slate-900'
            ) as HTMLElement | null;
        }
        if (!container) {
            container = document.body;
        }

        // Find all focusable input controls in the container
        const selectors = [
            'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"])',
            'select',
            'textarea',
        ];

        const allElements = Array.from(container.querySelectorAll(selectors.join(', '))) as HTMLElement[];

        // Filter elements to get only enabled, visible, read-only-free focusable elements
        const editableElements = allElements.filter((el) => {
            const inputEl = el as HTMLInputElement;
            if (inputEl.disabled || inputEl.readOnly) {
                return false;
            }
            if (el.tabIndex < 0) {
                return false;
            }
            if (!isVisible(el)) {
                return false;
            }
            return true;
        });

        const currentIndex = editableElements.indexOf(activeElement);
        if (currentIndex !== -1) {
            // Prevent default form submission or normal Enter key behavior
            event.preventDefault();

            if (currentIndex < editableElements.length - 1) {
                // Move focus to the next input field
                const nextElement = editableElements[currentIndex + 1];
                nextElement.focus();
                if (typeof (nextElement as any).select === 'function') {
                    try {
                        (nextElement as any).select();
                    } catch (e) {
                        // Ignore if select() fails (e.g. on input type="date" in some browsers)
                    }
                }
            } else {
                // Move focus to primary Submit/Save button
                const primaryButton = findPrimarySubmitButton(container);
                if (primaryButton) {
                    primaryButton.focus();
                    primaryButton.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            }
            return;
        }

        // If activeElement is a button (or a submit/button input) and is the primary button
        if (
            isButton ||
            (isInput &&
                ['submit', 'button'].includes((activeElement as HTMLInputElement).type.toLowerCase()))
        ) {
            const primaryButton = findPrimarySubmitButton(container);
            if (activeElement === primaryButton) {
                // Let Enter key click the primary button
                event.preventDefault();
                activeElement.click();
            }
        }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
        document.removeEventListener('keydown', handleKeyDown);
    };
}