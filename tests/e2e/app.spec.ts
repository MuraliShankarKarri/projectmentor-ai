import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { SAMPLE_VISION_PULSE_BLUEPRINT } from '../../src/data/sampleBlueprint';

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 700 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-425', width: 425, height: 812 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

test.describe('ProjectMentor AI — E2E, Accessibility & Responsiveness Suite', () => {
  test('homepage loads with valid SEO metadata, zero console errors, and working showcase tabs', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/AI Project Mentor/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /capstone/i);
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      /AI Project Mentor/
    );

    // Switch sample blueprint tabs
    await page.getByRole('tab', { name: 'Architecture' }).click();
    await expect(page.getByText('System Architecture Specification')).toBeVisible();
    await page.getByRole('tab', { name: 'Roadmap' }).click();
    await expect(page.getByText(/Phase 1: Literature Review/i)).toBeVisible();
    await page.getByRole('tab', { name: 'Viva Q&A' }).click();
    await expect(page.getByText(/Quadratic Weighted Kappa/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('direct URL navigation, route guard, and page refresh work cleanly', async ({ page }) => {
    await page.goto('/generator');
    await expect(page.getByRole('heading', { name: /Capstone Idea & Blueprint Generator/i })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: /Capstone Idea & Blueprint Generator/i })).toBeVisible();

    await page.goto('/blueprint');
    await expect(page.getByText('16-Section Engineering Blueprint')).toBeVisible();

    // Unauthenticated /dashboard redirects safely to home
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Structured engineering blueprints/i })).toBeVisible();
  });

  test('7-step generator validation, API failure retry banner, and blueprint generation', async ({
    page,
  }) => {
    let attempt = 0;
    await page.route('**/api/generate-ideas', async (route) => {
      attempt += 1;
      if (attempt === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Simulated upstream timeout for retry test' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ideas: [
            {
              ...SAMPLE_VISION_PULSE_BLUEPRINT,
              id: 'e2e-generated-proj-1',
              title: 'AgroScan: Edge Leaf Blight Triage',
              domain: 'Agriculture',
            },
          ],
        }),
      });
    });

    await page.goto('/generator');

    // Step 1 -> Step 2
    await page.getByRole('button', { name: 'Agriculture' }).click();
    await page.getByRole('button', { name: /Next Step/i }).click();

    // Step 2 empty check -> Next Step disabled until interests provided
    const nextBtn = page.getByRole('button', { name: /Next Step/i });
    await expect(nextBtn).toBeDisabled();
    await page.getByRole('button', { name: '+ Crop Disease Detection' }).click();
    await expect(nextBtn).toBeEnabled();
    await nextBtn.click();

    // Step 3 empty check -> Next Step disabled until skills provided
    await expect(nextBtn).toBeDisabled();
    await page.getByRole('button', { name: '+ Python, FastAPI, PostgreSQL' }).click();
    await nextBtn.click();

    // Steps 4 -> 7
    await nextBtn.click(); // to Step 5
    await nextBtn.click(); // to Step 6
    await nextBtn.click(); // to Step 7

    await page.getByRole('button', { name: /Generate 3 Blueprints/i }).click();
    await expect(
      page.getByRole('main').getByText('Simulated upstream timeout for retry test')
    ).toBeVisible();

    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText('AgroScan: Edge Leaf Blight Triage')).toBeVisible();

    // Inspect generated blueprint
    await page.getByRole('button', { name: 'Inspect Blueprint' }).click();
    await expect(
      page.getByRole('heading', { name: 'AgroScan: Edge Leaf Blight Triage' })
    ).toBeVisible();
  });

  test('blueprint checklist persistence, AI mentor chat history, and auth modal guard', async ({
    page,
  }) => {
    await page.route('**/api/mentor-chat', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          reply: '## Getting Started\nBegin with `OpenCV` CLAHE preprocessing and patient-stratified splits.',
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Inspect 16-Section Blueprint' }).click();

    // Toggle task in roadmap tab
    await page.getByRole('tab', { name: /Visual Roadmap & Checklist/i }).click();
    const firstTask = SAMPLE_VISION_PULSE_BLUEPRINT.developmentRoadmap[0].tasks[0];
    await page.getByRole('button', { name: firstTask }).click();
    await expect(page.getByRole('progressbar', { name: 'Implementation Progress' })).toHaveAttribute(
      'aria-valuenow',
      /^[1-9]/
    );

    // Consult AI Mentor & verify localStorage persistence across reload
    await page.getByRole('button', { name: 'Consult AI Mentor' }).click();
    await page.getByRole('button', { name: 'How should I start?' }).click();
    const mentorDialog = page.getByRole('dialog');
    await expect(mentorDialog.getByText(/Getting Started/i)).toBeVisible();
    await expect(mentorDialog.getByText(/Begin with/i)).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Consult AI Mentor' }).click();
    await expect(page.getByRole('dialog').getByText(/Begin with/i)).toBeVisible();

    // Clear History with confirmation
    await page.getByRole('button', { name: 'Clear History' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByText(/Ask anything about/i)).toBeVisible();
    await page.keyboard.press('Escape');

    // Unauthenticated Save opens AuthModal + validation check
    await page.getByRole('button', { name: 'Save Project' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Sign In' }).last().click();
    await expect(page.getByRole('alert')).toHaveText(/Please enter a valid email address/i);
    await page.keyboard.press('Escape');
  });

  test('passes WCAG 2.2 AA accessibility scans on Home, Generator, and Blueprint views', async ({
    page,
  }) => {
    await page.goto('/');
    const homeScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(homeScan.violations).toEqual([]);

    await page.goto('/generator');
    const genScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(genScan.violations).toEqual([]);

    await page.goto('/blueprint');
    const bpScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(bpScan.violations).toEqual([]);
  });

  test('renders cleanly with zero horizontal overflow across 320px to 1920px and mobile nav works', async ({
    page,
  }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(0);
    }

    // Mobile drawer navigation at 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
    await page.getByRole('button', { name: 'Idea Generator' }).last().click();
    await expect(page.getByRole('heading', { name: /Capstone Idea & Blueprint Generator/i })).toBeVisible();
  });
});
