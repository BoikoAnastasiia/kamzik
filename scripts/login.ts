// Opens a visible browser at the slovake.eu login page and waits while you
// log in by hand. Your password is typed only into the site itself; this
// script never reads or stores it. After login it saves the session
// (cookies + localStorage) to .auth/state.json, which is gitignored.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const STATE = '.auth/state.json';
const LOGIN_URL = 'https://slovake.eu/login?hl=ru';
const TIMEOUT_MS = 10 * 60 * 1000;

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext();
const page = await context.newPage();
await page.goto(LOGIN_URL);
console.log('Log in in the opened browser window. Waiting up to 10 minutes…');

// Logged in = we left /login and the header no longer offers "Log in".
await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: TIMEOUT_MS });
await page.waitForLoadState('domcontentloaded');

await mkdir('.auth', { recursive: true });
await context.storageState({ path: STATE });
console.log(`Session saved to ${STATE}`);
await browser.close();
