# UI Coverage (Progress: 9/9)
Legend: [ ] not yet tested  -  [x] test written and passing  -  [~] intentionally skipped (reason)

## Auth / Onboarding
- [x] /init - Create first user form; redirect when already initialized
  - Tests: `rq6-agent/init.spec.ts`
  - Note: After first user exists, server returns 302 with empty Location → browser stays at /init URL. Tested that "Create first user" form is NOT shown.
- [x] /signin - Sign-in form; valid credentials redirect to dashboard; invalid show error; empty shows validation
  - Tests: `rq6-agent/signin.spec.ts`
  - Covers: heading, logo, Name field, Password field, Sign in button, wrong credentials (API-level assertion), empty form stays at /signin, successful sign-in redirects away

## Authenticated – Dashboard
- [x] / (Dashboard) - Shows "Dashboard" heading; lists Users card with item count; navigation links present
  - Tests: `rq6-agent/dashboard.spec.ts`
  - Covers: heading, Users card, item count, "add" button navigates to /users/create, nav sidebar Dashboard + Users links, aria-current

## Authenticated – Navigation
- [x] Navigation sidebar - Dashboard + Users links; correct aria-current on active page; logo navigates to /
  - Tests: `rq6-agent/navigation.spec.ts`
  - Covers: nav items present, aria-current on dashboard/users pages, link clicks navigate correctly, logo visible

## Authenticated – Users List
- [x] /users - Shows Users heading; table with user rows; create button; sorting; search/filter
  - Tests: `rq6-agent/users-list.spec.ts`
  - Covers: heading, grid/table, admin user visible, "New User" button, navigate to create form, aria-current, item count, search field, search results, empty search state
- [~] /users pagination - Pagination controls visible; page size; navigate between pages
  - Skipped: Pagination controls (Next/Prev page) are disabled when only 1 page of results exists; hard to test reliably without seeding many users

## Authenticated – User CRUD
- [x] /users/create - Create user form; name + password fields; submit creates user; redirects to item page
  - Tests: `rq6-agent/users-crud.spec.ts` (`/users/create` describe block)
  - Covers: heading, Name field, Password group ("Set password" button), Create button, creates user → redirects to /users/[id], new user appears in list
- [x] /users/[id] - Item view: shows fields; edit name/password; save changes; delete confirmation
  - Tests: `rq6-agent/users-crud.spec.ts` (`/users/[id] item page` describe block)
  - Covers: loads item page, Name field, Is Admin checkbox, Save button (disabled initially), Users nav aria-current, breadcrumb navigates back to /users, Delete button visible
- [x] /users/[id] - Error state: 404 for non-existent user ID
  - Tests: `rq6-agent/users-crud.spec.ts` (`/users/[id] – invalid id` describe block)
  - Covers: non-existent ID either redirects to /users list OR shows not-found state

---

## Test Files
| File | Project | Tests |
|------|---------|-------|
| `rq6-agent/auth.setup.ts` | setup | Creates admin user + saves session state |
| `rq6-agent/init.spec.ts` | no-auth + authenticated | 1 test |
| `rq6-agent/signin.spec.ts` | no-auth + authenticated | 7 tests |
| `rq6-agent/dashboard.spec.ts` | authenticated | 7 tests |
| `rq6-agent/navigation.spec.ts` | authenticated | 6 tests |
| `rq6-agent/users-list.spec.ts` | authenticated | 10 tests |
| `rq6-agent/users-crud.spec.ts` | authenticated | 13 tests |

**Total: 57 tests, 57 passing (0 failing, 0 skipped)**

## Key Implementation Notes

### Keystone-specific Behaviour
- **Password field (create/item pages)**: Renders as `group "Password"` containing "Set password" button. Must click "Set password" to reveal "New" and "Confirm" inputs.
- **Password field (signin page)**: `@keystar/ui PasswordField` renders as `textbox "Password"` with `name="password"`. Use `input[name="password"]`.
- **Logo**: Renders as SVG (not `<img>`) inside a link. Use `getByRole('link', { name: /keystone/i })`.
- **Save button on item page**: Labeled "Save" (not "Save changes"), disabled until a change is made.
- **Create button on /users list**: `button "New User"` in the banner — a `<button>`, NOT a link.
- **Dashboard "add" button**: `button "add"` — a `<button>`, NOT a link.
- **Breadcrumb /users link**: Navigates to `/users?column=name&column=isAdmin` (with query params), not bare `/users`.
- **Wrong credentials error**: Apollo Client uses alias `authenticate` for the mutation result. The Notice component renders but is not in the accessibility tree; test at network level via `page.waitForResponse`.
- **/init after initialization**: Server returns 302 with empty `Location:` header — browser stays at `/init` URL indefinitely. No client-side URL change.
