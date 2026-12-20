# Build the Company-Level Playwright Framework with 10 prompts

Copy these prompts, one at a time, into an AI coding assistant (Claude Code, Cursor, Copilot Chat or similar). Each prompt builds one layer of the framework. At the end you have the same project as this repo: 25 tests, Page Object Model, fixtures, API test data, CI and a README with diagrams.

## How to use this guide

1. Create an **empty folder**, open it in VS Code, and open your AI assistant inside it.
2. Paste **Step 0** once. It teaches the assistant the rules of the project.
3. Paste **Prompt 1**, wait until it finishes, run the **Check** at the bottom, then commit.
4. Repeat for Prompts 2 to 10. **Never skip a check.** If a check fails, paste the error back to the assistant and say "fix this".
5. Keep everything in **one conversation**. If you start a new chat, paste Step 0 again first.

| #   | Prompt                 | What you get                                                   |
| --- | ---------------------- | -------------------------------------------------------------- |
| 0   | Ground rules           | The assistant knows the architecture and conventions           |
| 1   | Project foundation     | package.json, TypeScript, Prettier, env config, folders        |
| 2   | Playwright config      | Projects, reporters, slow-mo, login-once setup project         |
| 3   | Core pages             | BasePage, LoginPage, DashboardPage, HeaderComponent            |
| 4   | Components and pages   | Reusable parts plus the rest of the page objects               |
| 5   | Utils and fixtures     | Unique test data, API helpers, fixtures with setup and cleanup |
| 6   | Login and dashboard    | Auth setup, data-driven login tests, dashboard tests           |
| 7   | PIM tests              | Add, search, edit and delete employee                          |
| 8   | Admin, menu, directory | System users, 9 data-driven menu tests, directory              |
| 9   | CI and quality gates   | GitHub Actions, lint, full run in headed slow-mo               |
| 10  | README                 | Full README with Mermaid diagrams                              |

**The application under test** is the public OrangeHRM demo: https://opensource-demo.orangehrmlive.com (login `Admin` / `admin123`). It is a shared public site, so it can be slow. That is why the config has generous timeouts.

---

## Step 0: Ground rules (paste once)

```text
You are helping me build a company-level Playwright test automation framework, step by step, in this empty folder.
I will send 10 prompts. Do only what each prompt asks, then stop and tell me what to run to check it.

Project facts
- Application under test: OrangeHRM public demo, https://opensource-demo.orangehrmlive.com
- Language: TypeScript (strict). Test runner: @playwright/test. Pattern: Page Object Model with OOP.
- Use the latest stable versions of every package.

Rules for all code you write
1. Tests (spec files) contain NO locators. Locators live inside page and component classes.
2. Assertions (expect) stay in the tests, never inside page classes.
3. Page classes keep locators private and expose actions as methods named for what the user does (searchById, deleteEmployee).
   A locator is exposed (public getter) only when a test needs to assert on it.
4. Every page class extends BasePage. Parts shared by many pages are separate component classes that pages contain (composition).
5. Prefer getByRole, getByLabel and getByText. Use CSS locators only when nothing else works.
6. Never hardcode a base URL or credentials in code. Use relative paths (baseURL comes from the config) and the Env class.
7. Every test has a tag: { tag: '@smoke' } for critical paths, { tag: '@regression' } for the rest.
8. Tests import test and expect only from the fixtures folder, never from '@playwright/test'.
9. Add short comments that explain WHY, written so a beginner can follow them.
10. Code style: single quotes, 2 spaces, print width 110, trailing commas (Prettier).
```

---

## Prompt 1: Project foundation

```text
PROMPT 1 OF 10: PROJECT FOUNDATION

Create the project skeleton. Do not create any pages or tests yet.

1. package.json
   - name "playwright-framework", version "1.0.0", private true, description "Playwright + TypeScript test automation framework"
   - scripts:
       test            -> playwright test
       test:smoke      -> playwright test --grep @smoke
       test:regression -> playwright test --grep @regression
       test:chromium   -> playwright test --project=chromium
       test:headed     -> playwright test --headed --project=chromium
       test:ui         -> playwright test --ui
       test:debug      -> playwright test --debug
       report          -> playwright show-report
       codegen         -> playwright codegen
       typecheck       -> tsc --noEmit
       format          -> prettier --write .
       format:check    -> prettier --check .
       lint            -> npm run typecheck && npm run format:check
   - devDependencies: @playwright/test, @types/node, dotenv, prettier, typescript
2. tsconfig.json: target ES2022, module CommonJS, strict true, esModuleInterop true, skipLibCheck true,
   resolveJsonModule true, types ["node"], include ["**/*.ts"], exclude ["node_modules"].
3. .prettierrc.json: { "singleQuote": true, "printWidth": 110, "trailingComma": "all" }
4. .prettierignore: node_modules, playwright-report, test-results, .auth, package-lock.json
5. .gitignore: node_modules/, test-results/, playwright-report/, blob-report/, playwright/.cache/, .auth/, .env, .env.*, and !.env.example
6. .env.example with a comment saying "Copy this file to .env.qa (or .env.dev, .env.staging) and fill in the values",
   a comment about picking the environment with TEST_ENV, then:
       BASE_URL=https://opensource-demo.orangehrmlive.com
       LOGIN_USERNAME=
       LOGIN_PASSWORD=
7. config/env.ts: a class Env with LAZY static getters (read when used, not when the file loads):
     - NAME      -> process.env.TEST_ENV or 'qa'
     - BASE_URL  -> required('BASE_URL')
     - USERNAME  -> required('LOGIN_USERNAME')
     - PASSWORD  -> required('LOGIN_PASSWORD')
   A helper required(name) throws a clear Error if the variable is missing:
   `Missing environment variable "NAME". Copy .env.example to .env.<TEST_ENV> and fill it in.`
8. config/paths.ts: export AUTH_FILE = path.join(__dirname, '..', '.auth', 'user.json')
   (where the logged-in session will be saved)
9. Create empty folders (add a .gitkeep if needed): pages, components, fixtures, utils, test-data, tests.

Then run: npm install, then npx playwright install chromium. Run git init and make the first commit.

Check: `npm run typecheck` runs without errors.
```

**Check:** `npm run typecheck` passes. **Commit:** `git add . && git commit -m "Project foundation"`

---

## Prompt 2: Playwright configuration

```text
PROMPT 2 OF 10: PLAYWRIGHT CONFIGURATION

Create playwright.config.ts and my local environment file.

playwright.config.ts must do the following, with a short comment on each setting:
1. Import dotenv. Pick the environment with TEST_ENV (default 'qa'). Load `.env.<TEST_ENV>` first, then `.env`.
   Values already set by CI must never be overwritten (this is the default dotenv behaviour).
2. const isCI = !!process.env.CI
3. defineConfig:
   - testDir './tests'
   - fullyParallel true
   - forbidOnly isCI
   - retries: isCI ? 2 : 0
   - workers: isCI ? 2 : 3   (few workers, because the demo site is shared and slow)
   - timeout 60_000 and expect.timeout 10_000 (the demo site can be slow)
   - reporter: [[isCI ? 'github' : 'list'], ['html', { open: 'never' }]]
   - use:
       baseURL: process.env.BASE_URL
       launchOptions: { slowMo: Number(process.env.SLOWMO) || 0 }   // SLOWMO=500 makes the browser slow, great for demos
       trace: 'on-first-retry'
       screenshot: 'only-on-failure'
       video: 'retain-on-failure'
   - projects:
       a) name 'setup', testMatch /auth\.setup\.ts/    (logs in once and saves the session)
       b) name 'chromium', use { ...devices['Desktop Chrome'], storageState: AUTH_FILE }, dependencies ['setup']
       c) a COMMENTED-OUT 'webkit' project, same as chromium but devices['Desktop Safari'], so students can switch it on later.
   AUTH_FILE comes from config/paths.ts.

Also create .env.qa (it is git-ignored, so it is safe) with the public demo values:
    BASE_URL=https://opensource-demo.orangehrmlive.com
    LOGIN_USERNAME=Admin
    LOGIN_PASSWORD=admin123

Do not add any tests yet.

Check: `npm run typecheck` passes and `npx playwright test --list` runs without a config error (it may say "No tests found").
```

**Check:** both commands run without a config error. **Commit:** `git add . && git commit -m "Playwright config"`

---

## Prompt 3: Core page objects (BasePage, LoginPage, DashboardPage)

```text
PROMPT 3 OF 10: CORE PAGE OBJECTS

Create these 4 files. This is where the OOP lesson lives, so add beginner-friendly comments naming each concept
(Inheritance, Encapsulation, Abstraction, Polymorphism, Composition).

1. pages/BasePage.ts: class BasePage
   - constructor(protected page: Page)   // protected = visible to child classes, hidden from tests (Encapsulation)
   - async visit(url: string) -> page.goto(url)
   - async waitForPageLoad() -> page.waitForLoadState()
   - protected inputByLabel(label: string): OrangeHRM forms have no good accessible names, so find the text box by its visible label:
       page.locator('.oxd-input-group').filter({ has: page.getByText(label, { exact: true }) }).getByRole('textbox')
   - get toast(): page.locator('.oxd-toast')    // the green/red "Successfully Saved" pop-up

2. components/HeaderComponent.ts: class HeaderComponent (NOT a page: the top bar that appears on many pages)
   - constructor(private page: Page)
   - get userMenu(): page.locator('.oxd-userdropdown-tab')     // public, tests assert on it
   - private logoutOption = () => page.getByRole('menuitem', { name: 'Logout' })
   - async isLoggedIn() -> userMenu.isVisible()
   - async logout() -> click userMenu, then click logoutOption

3. pages/LoginPage.ts: class LoginPage extends BasePage
   - constructor(page) calls super(page)
   - PRIVATE locators as arrow functions: usernameInput (role textbox, name 'Username'), passwordInput (role textbox, name 'Password'),
     loginButton (role button, name 'Login')
   - async visit(): overrides BasePage.visit(url) (Polymorphism). Calls super.visit('/web/index.php/auth/login'). Relative path, baseURL comes from the config.
   - async loginUser(username = Env.USERNAME, password = Env.PASSWORD): fill both fields, click Login. (Abstraction: the test just says "login")
   - async InvalidloginUser(username, password): same 3 steps but both values are required (used by data-driven negative tests)
   - get errorMessage(): page.getByRole('alert')    // exposed so the test can assert on it

4. pages/DashboardPage.ts: class DashboardPage extends BasePage
   - readonly header: HeaderComponent, created in the constructor (Composition: the page HAS a header)
   - async visit(): super.visit('/web/index.php/dashboard/index')
   - get heading(): page.getByRole('heading', { name: 'Dashboard', level: 6 })
   - get userMenu() -> header.userMenu
   - async isLoggedIn() -> header.isLoggedIn()
   - async logout() -> header.logout()

Check: `npm run typecheck` passes.
```

**Check:** `npm run typecheck`. **Commit:** `git add . && git commit -m "Core page objects"`

---

## Prompt 4: Reusable components and the remaining pages

```text
PROMPT 4 OF 10: COMPONENTS AND REMAINING PAGES

Follow the same style as the pages from Prompt 3. Create these 7 files.

COMPONENTS (components/, constructor(private page: Page), no inheritance)
1. ResultsTableComponent.ts: the "(1) Record Found" + table block used on many list pages
   - get recordsFound(): page.getByText(/\(\d+\) Records? Found/)
   - get noRecords(): page.getByText('No Records Found').first()
   - rowWithText(text: string): Locator -> page.getByRole('row').filter({ hasText: text })
   - async editRow(text)   -> rowWithText(text).locator('button:has(.bi-pencil-fill)').click()
   - async deleteRow(text) -> rowWithText(text).locator('button:has(.bi-trash)').click()
2. ConfirmDialogComponent.ts: the "Are you Sure?" pop-up
   - get dialog(): page.getByRole('dialog')
   - async confirm(): click button 'Yes, Delete'
   - async cancel(): click button 'No, Cancel'
3. SideMenuComponent.ts: the left menu
   - async open(menuName: string): page.getByRole('navigation', { name: 'Sidepanel' }).getByRole('link', { name: menuName }).click()

PAGES (pages/, each extends BasePage, each has its own visit() that calls super.visit('<relative path>'))
4. AddEmployeePage.ts  (/web/index.php/pim/addEmployee)
   - get heading(): heading 'Add Employee'
   - async waitUntilLoaded(): the page fills in the next free Employee Id by itself after it opens. Wait for it first
     (expect(inputByLabel('Employee Id')).not.toHaveValue('')), otherwise it would overwrite the id we type.
   - async fillEmployee(employee: Employee): waitUntilLoaded, then fill textbox 'First Name', textbox 'Last Name', and inputByLabel('Employee Id')
   - async save(): click button 'Save'
   - async addEmployee(employee): Promise<number>: fillEmployee, then Promise.all([ waitForResponse(POST to a URL containing '/api/v2/pim/employees'), save() ]);
     read the JSON response and return body.data.empNumber. (The test needs the number to delete the employee afterwards.)
   - get errors(): page.locator('.oxd-input-field-error-message')
   - The Employee type is imported from '../utils/employeeData' (created in Prompt 5, so typecheck may complain until then. That is fine).
5. EmployeeListPage.ts  (/web/index.php/pim/viewEmployeeList)
   - readonly results: ResultsTableComponent and readonly confirmDialog: ConfirmDialogComponent, both created in the constructor
   - visit(): super.visit(...), then await results.recordsFound.waitFor()  (the first list must be fully loaded before we search)
   - get heading(): heading 'Employee Information'
   - async searchById(employeeId): inputByLabel('Employee Id').fill(...), click button 'Search'
   - async deleteEmployee(employeeId): results.deleteRow(employeeId), then confirmDialog.confirm()
6. EmployeeDetailsPage.ts
   - NOT called visit(), because it needs a number: async open(empNumber: number) -> super.visit(`/web/index.php/pim/viewPersonalDetails/empNumber/${empNumber}`)
   - get heading(): heading 'Personal Details'
   - get employeeName(): page.locator('.orangehrm-edit-employee-name h6')
   - get firstName(), get middleName(): textboxes 'First Name' and 'Middle Name'
   - async waitUntilLoaded(): heading.waitFor(), then page.locator('.oxd-form-loader').first().waitFor({ state: 'detached' })
   - async changeMiddleName(name): waitUntilLoaded, fill middleName, then click the 'Save' button inside
     page.locator('form').filter({ hasText: 'Employee Full Name' })
7. AdminUsersPage.ts  (/web/index.php/admin/viewSystemUsers)
   - readonly results: ResultsTableComponent
   - visit(): super.visit(...), then await results.recordsFound.waitFor()
   - get heading(): heading 'System Users'
   - async searchByUsername(username): inputByLabel('Username').fill(...), click button 'Search'
8. DirectoryPage.ts  (/web/index.php/directory/viewDirectory)
   - get filterTitle(): page.locator('.oxd-table-filter-title', { hasText: 'Directory' })
   - get searchButton(): button 'Search'

Check: `npm run typecheck` (the only allowed error is the missing '../utils/employeeData' import, which Prompt 5 creates).
```

**Check:** typecheck shows no errors except the missing `employeeData` import. **Commit:** `git add . && git commit -m "Components and pages"`

---

## Prompt 5: Utils and fixtures

```text
PROMPT 5 OF 10: UTILS AND FIXTURES

Create the test-data helpers and the fixtures. Fixtures hand page objects and test data to the tests, with setup and teardown.

UTILS
1. utils/employeeData.ts
   - export type Employee = { firstName: string; lastName: string; employeeId: string }
   - export function uniqueEmployee(): Employee. It must be unique even when tests run in parallel, so build an id from
     the last 6 digits of Date.now() + a module-level counter + a 2-digit random number, then .slice(0, 10)
     (OrangeHRM's Employee Id allows a maximum of 10 characters). firstName 'Test', lastName `Auto${id}`, employeeId id.
2. utils/employeeApi.ts: creating and deleting data through the API is much faster than clicking through the UI.
   The request context already carries the logged-in session (storageState).
   - const EMPLOYEES = '/web/index.php/api/v2/pim/employees'
   - createEmployeeViaApi(request: APIRequestContext, employee): Promise<number>
       POST EMPLOYEES with data { ...employee, middleName: '', empPicture: null }. If the response is not ok, throw an Error with the
       status and body text. Return body.data.empNumber.
   - deleteEmployeeViaApi(request, empNumber): DELETE EMPLOYEES with data { ids: [empNumber] }. No error if it is already gone.

FIXTURES
3. fixtures/pageFixtures.ts: extend base test with one fixture per page object, so tests never write "new LoginPage(page)".
   Fixture names: loginPage, dashboardPage, addEmployeePage, employeeListPage, employeeDetailsPage, adminUsersPage, directoryPage, sideMenu
   (sideMenu is the SideMenuComponent). Define a type MyPages for them. Re-export expect.
4. fixtures/dataFixtures.ts: extend base test with
   - employee: SETUP: create a uniqueEmployee() through the API; hand the test { ...data, empNumber }; TEARDOWN: delete it through the API,
     so the demo site stays clean.
   - cleanup: { track: (empNumber: number) => void }. For employees that a test creates through the UI. The fixture remembers the numbers
     and deletes all of them after the test, even if the test failed.
5. fixtures/index.ts: the ONE import for every spec file:
       export const test = mergeTests(pageTest, dataTest);
       export { expect } from '@playwright/test';

Check: `npm run typecheck` passes with zero errors.
```

**Check:** `npm run typecheck` has zero errors. **Commit:** `git add . && git commit -m "Utils and fixtures"`

---

## Prompt 6: Login once, login tests, dashboard tests

```text
PROMPT 6 OF 10: AUTH SETUP, LOGIN TESTS, DASHBOARD TESTS

Create these files. Use `import { test, expect } from '../../fixtures'` (adjust the path depth). Never import from '@playwright/test' in a spec.

1. tests/auth.setup.ts: runs ONCE before everything else.
   Import `test as setup` and `expect` from '../fixtures' and AUTH_FILE from '../config/paths'.
   setup('authenticate', ...) uses loginPage, dashboardPage and page: loginPage.visit(), loginPage.loginUser(),
   expect(dashboardPage.heading).toBeVisible(), then page.context().storageState({ path: AUTH_FILE }).
   Comment: every other test starts already logged in, so nobody repeats the login steps.

2. test-data/loginData.json: an array of 3 invalid users:
   { "username": "Admin", "password": "wrong123" }, { "username": "NotAUser", "password": "admin123" }, { "username": "abc", "password": "xyz" }

3. tests/auth/login.spec.ts
   - test.use({ storageState: { cookies: [], origins: [] } }): the login page must be tested while LOGGED OUT, so ignore the saved session.
   - test.afterEach: if dashboardPage.isLoggedIn() then dashboardPage.logout(). (Done here, not in a shared fixture, because logging out in a shared
     fixture would also kill the session that other tests reuse.)
   - test 'user login test' @smoke: visit, loginUser(), expect dashboardPage.heading toHaveText('Dashboard')
   - DATA-DRIVEN: a for loop over loginData.json that creates one test per row, named `invalid login ${i + 1}`, @regression:
     visit, InvalidloginUser(row.username, row.password), expect loginPage.errorMessage toContainText('Invalid credentials')

4. tests/dashboard/dashboard.spec.ts (no login steps; the saved session is used automatically)
   - 'dashboard opens for a logged-in user' @smoke: visit, expect heading visible
   - 'header shows the user as logged in' @regression: visit, expect userMenu visible

Then run: npx playwright test --headed --workers=1 (with SLOWMO=500 so I can watch).
Explain what happened in the "setup" project and why the dashboard tests did not need to log in.

Check: 1 setup test + 6 tests pass.
```

**Check:** `npx playwright test` shows 7 passing (1 setup + 6). **Commit:** `git add . && git commit -m "Auth setup, login and dashboard tests"`

---

## Prompt 7: PIM tests (add, search, edit, delete)

```text
PROMPT 7 OF 10: PIM EMPLOYEE TESTS

Create 4 spec files in tests/pim/. These use the fixtures from Prompt 5: the `employee` fixture gives an employee that already exists
(created through the API, deleted automatically afterwards), and `cleanup.track(empNumber)` deletes employees that the UI created.
Add a one-line comment above each test that explains which fixture it uses and why.

1. addEmployee.spec.ts
   - 'add a new employee' @smoke. Uses addEmployeePage, employeeDetailsPage, page, cleanup.
     const employee = uniqueEmployee() (from utils/employeeData). addEmployeePage.visit(); const empNumber = await addEmployeePage.addEmployee(employee);
     cleanup.track(empNumber) straight away (teardown runs even if a later step fails).
     Assert page URL matches /viewPersonalDetails/empNumber/<empNumber>/ with { timeout: 25_000 } (this page is slow),
     and employeeDetailsPage.employeeName has text `${firstName} ${lastName}`.

2. searchEmployee.spec.ts
   - 'search employee by id' @smoke (uses the employee fixture): visit, heading visible, searchById(employee.employeeId),
     recordsFound toHaveText('(1) Record Found'), and the row with that employeeId toContainText(employee.lastName).
   - 'search with an unknown employee id finds nothing' @regression: searchById('NoSuch123'), results.noRecords visible.

3. editEmployee.spec.ts (both use the employee fixture)
   - 'edit employee middle name' @regression: employeeDetailsPage.open(employee.empNumber), changeMiddleName('Edited'),
     expect toast toContainText('Successfully Updated'). Then reload (open again, waitUntilLoaded) and expect middleName toHaveValue('Edited')
     to prove it was really saved and not just typed in.
   - 'edit an employee from the list' @regression: employeeListPage.visit, searchById, results.editRow(employee.employeeId);
     expect the URL to match /viewPersonalDetails/empNumber/<employee.empNumber>/ and employeeName to have the full name.

4. deleteEmployee.spec.ts (both use the employee fixture)
   - 'delete an employee' @smoke: visit, searchById, expect recordsFound '(1) Record Found', deleteEmployee(employeeId),
     expect toast toContainText('Successfully Deleted') and results.noRecords visible.
   - 'cancel keeps the employee' @regression: visit, searchById, results.deleteRow(employeeId), expect confirmDialog.dialog toContainText('Are you Sure?'),
     confirmDialog.cancel(), expect dialog toBeHidden and rowWithText(employeeId) toBeVisible.

Run: npx playwright test tests/pim --headed --workers=1 with SLOWMO=500.

Check: 7 PIM tests pass.
```

**Check:** 7 PIM tests pass. **Commit:** `git add . && git commit -m "PIM tests"`

---

## Prompt 8: Admin, directory and data-driven navigation tests

```text
PROMPT 8 OF 10: ADMIN, DIRECTORY AND NAVIGATION TESTS

Create these files. All specs use the saved session (no login steps).

1. tests/admin/searchUser.spec.ts (import Env from '../../config/env')
   - 'search system user by username' @smoke: adminUsersPage.visit(), heading visible, searchByUsername(Env.USERNAME),
     recordsFound toHaveText('(1) Record Found'), rowWithText(Env.USERNAME) visible.
   - 'search for an unknown username finds nothing' @regression: searchByUsername('NoSuchUser12345'), results.noRecords visible.

2. tests/directory/directory.spec.ts
   - 'directory page opens with a search form' @regression: directoryPage.visit(), filterTitle visible, searchButton toBeEnabled.

3. test-data/menuItems.json: array of { "menu": "<name>", "urlPart": "/<name lowercase>/" } for
   Admin, PIM, Leave, Time, Recruitment, Performance, Directory, Claim, Buzz   (9 items)

4. tests/navigation/menu.spec.ts: DATA-DRIVEN. A for loop over menuItems.json creating one test per item, named `side menu opens ${menu}`, @regression:
   dashboardPage.visit(), sideMenu.open(menu), expect(page).toHaveURL(new RegExp(urlPart)).
   Add a comment: "one test per menu item, built from menuItems.json: to add a menu check, add a row, not code."

Run: npx playwright test --headed --workers=1 with SLOWMO=500.

Check: 12 new tests pass. The full suite is now 1 setup + 25 tests = 26 results.
```

**Check:** the full suite shows 26 passed. **Commit:** `git add . && git commit -m "Admin, directory and navigation tests"`

---

## Prompt 9: CI pipeline and quality gates

```text
PROMPT 9 OF 10: CI/CD AND QUALITY GATES

1. Run `npm run format` so every file is Prettier-formatted, then run `npm run lint` and make sure it passes.

2. Create .github/workflows/playwright.yml, workflow name "Playwright Tests":
   - Triggers: push and pull_request on branches [main, master]; plus workflow_dispatch with an optional string input `tag`
     ("Run only tests with this tag (e.g. @smoke). Leave empty to run all.", default '').
   - One job `test` on ubuntu-latest, timeout-minutes 30, env:
       CI: true
       TEST_ENV: qa
       BASE_URL: ${{ vars.BASE_URL }}
       LOGIN_USERNAME: ${{ secrets.LOGIN_USERNAME }}
       LOGIN_PASSWORD: ${{ secrets.LOGIN_PASSWORD }}
     (comment: set these in GitHub > Settings > Secrets and variables > Actions)
   - Steps: actions/checkout@v4; actions/setup-node@v4 (node-version lts/*, cache npm); npm ci; npm run lint;
     npx playwright install --with-deps;
     "Run tests": npx playwright test, adding --grep "<tag>" only when the tag input is not empty;
     actions/upload-artifact@v4 with `if: ${{ !cancelled() }}`, name playwright-report, path playwright-report/, retention-days 14.

3. Explain to me, in simple words, the 3 GitHub settings I must add (BASE_URL as a Variable, LOGIN_USERNAME and LOGIN_PASSWORD as Secrets).

4. Finally, run the whole project in headed mode, slowly, one test at a time, so I can watch every test:
       SLOWMO=1000 npx playwright test --headed --workers=1 --project=chromium
   (On Windows PowerShell: $env:SLOWMO='1000'; npx playwright test --headed --workers=1 --project=chromium)
   Then run `npm run report` and tell me where to find the HTML report.

Check: `npm run lint` passes and all 26 results pass.
```

**Check:** `npm run lint` passes, and the full run shows 26 passed. **Commit:** `git add . && git commit -m "CI workflow and formatting"`

---

## Prompt 10: README with diagrams

```text
PROMPT 10 OF 10: README.MD

Write a professional README.md for this project. FIRST read the real code (playwright.config.ts, every file in pages/, components/,
fixtures/, utils/, config/, tests/ and the workflow) so the README describes what really exists. Do not invent anything,
and count the tests from the real spec files.

Use these sections, in this order, with a table of contents that links to each one:
1. Title "Company-Level Playwright Framework (TypeScript + Page Object Model)" with 4 shields.io badges (Playwright, TypeScript strict, Pattern POM, CI GitHub Actions)
   and a 2-3 sentence intro. Say it tests the public OrangeHRM demo.
2. Highlights: a table of Feature | What it gives you (POM, OOP design, reusable components, fixtures, login once, API-based test data,
   multi-environment, tags, data-driven tests, quality tooling, CI ready).
3. Use case diagram: a Mermaid flowchart LR. Actors: QA Engineer, Developer, CI Pipeline, Student. One subgraph for what people do with the framework
   (run full suite, run smoke, run regression, debug, switch environment, add a page and test, view report) and one for the OrangeHRM features the tests cover.
4. Architecture: a Mermaid flowchart TB with layers: Tests -> Fixtures -> Page objects -> Components -> Support (utils, test-data, config), plus the Playwright runner and the application.
5. How a test run works: a Mermaid sequenceDiagram (Tester, config, setup, app, fixtures, spec, API: login once, save session, create employee via API,
   test through the UI, teardown). Under it, a small flowchart of the project dependency order: setup -> chromium -> report.
   (webkit is commented out in the config, so show it as optional.) Mention that login.spec.ts deliberately ignores the saved session.
6. OOP concepts used: a Mermaid classDiagram of BasePage, all page classes and all components (inheritance and composition arrows), then a table
   Concept | Where to see it | How it is used for: class and object, encapsulation, abstraction, inheritance, polymorphism, composition, dependency injection.
7. Folder structure: a tree in a text code block, with one short comment per file.
8. Test catalogue: a table Area | Test | Tag. It must match the real tests exactly (25 tests plus 1 setup).
9. Getting started (prerequisites Node 20+, npm ci, npx playwright install, copy .env.example to .env.qa, the 3 demo values) and Running tests
   (a table of every npm script, plus examples for one file, one test by name, SLOWMO and TEST_ENV, with PowerShell alternatives).
10. Environments and secrets (Mermaid flowchart: TEST_ENV -> .env file -> process.env -> Env -> pages; CI secrets also feed process.env).
11. Test data strategy (Mermaid flowchart: employee fixture creates via API -> test -> teardown deletes; cleanup.track path).
12. CI/CD (Mermaid flowchart of the workflow steps and a table of the 3 GitHub variables and secrets).
13. How to add a new page and test (5 numbered steps with a short code sample).
14. Conventions (the 8 rules from Step 0 as a bullet list).
15. Troubleshooting: a table Problem | Fix (missing env variable, browser not installed, stale .auth session, slow demo site, cannot find module, how to see a failed test).
16. Tech stack: one line.

Mermaid rules: every diagram must render on GitHub (use <br/> for line breaks inside labels, quote labels that contain brackets or colons).
Format the file with Prettier (npm run format) and make sure `npm run lint` still passes.

Check: open README.md in the VS Code Markdown preview or on GitHub and confirm all 8 diagrams render.
```

**Check:** the README previews correctly and every diagram renders. **Commit:** `git add . && git commit -m "README"`

---

## Final checklist

- [ ] `npm run lint` passes
- [ ] `npx playwright test` shows **26 passed** (1 setup + 25 tests)
- [ ] `npm run report` opens the HTML report
- [ ] `.env.qa` and `.auth/` are **not** committed (check `git status`)
- [ ] The GitHub Actions run is green after you add the variable and secrets

## Ideas to practise after the 10 prompts

1. Add a **Leave** page object and a test, following "How to add a new page and test" in the README.
2. Switch on the WebKit project in `playwright.config.ts` and run both browsers.
3. Add a `dev` environment: create `.env.dev` and run `TEST_ENV=dev npm test`.
4. Add a `required fields` test to the Add Employee page using `addEmployeePage.errors`.
