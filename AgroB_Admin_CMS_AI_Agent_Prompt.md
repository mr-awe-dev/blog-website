# AI Agent Task: Build a Fully Customizable Admin CMS for AgroB Website

## 1. Objective

Transform the existing AgroB website into a **fully content-manageable
website** by building a secure Admin Dashboard / Content Management
System (CMS).

The current public website design is provided as a visual reference in
the attached screenshot. Preserve its existing visual identity and
layout unless a change is explicitly required for content management.

The main objective is simple:

> An authorized admin must be able to manage, create, edit, delete,
> reorder, publish, and configure all website content from the Admin
> Dashboard without modifying source code.

The public website must render its content dynamically from the
application's content data source instead of relying on hardcoded text,
images, navigation items, or section configuration.

## 2. Important Instructions Before Implementation

Before writing or changing code:

1.  Inspect the entire existing repository and understand its
    architecture.
2.  Identify the frontend framework, backend framework, database,
    ORM/query layer, authentication mechanism, file storage solution,
    and existing API conventions.
3.  Review the current public website implementation and map every
    visible section and content element.
4.  Identify which content is currently hardcoded and where it is
    rendered.
5.  Reuse the existing stack, conventions, components, and dependencies
    whenever reasonable.
6.  Do not introduce a new framework, database, or architectural pattern
    without a clear technical reason.
7.  Do not break existing public website behavior, routes,
    responsiveness, or styling.
8.  Do not replace the existing website with a generic template or
    redesign it unnecessarily.
9.  If an important implementation detail is unclear, inspect the
    codebase and existing patterns before making assumptions.

Do not stop after producing a plan. After the analysis, implement the
feature end-to-end, including database changes, backend/API, admin UI,
and public website integration.

## 3. Website Content Scope

Use the supplied screenshot as the initial content structure. The
following areas must be manageable through the CMS.

### 3.1 Global Website Settings

Provide a settings area for global website configuration:

-   Website name and brand name.
-   Logo and favicon.
-   Website description.
-   Contact email and contact information.
-   Social media links.
-   Default SEO title and description.
-   Default/share preview image.
-   Theme colors and relevant design tokens, if supported by the
    existing architecture.
-   Footer copyright text.
-   Other global settings currently hardcoded in the public website.

Changes to global settings must be reflected wherever the corresponding
values are used.

### 3.2 Navigation / Header

Allow admins to manage:

-   Logo.
-   Navigation menu items.
-   Menu labels.
-   Menu destination (internal route or external URL).
-   Menu order.
-   Visibility of each menu item.
-   Header contact button label and destination.
-   Header action links or icons, where applicable.

Admins must be able to add, edit, delete, hide, show, and reorder menu
items.

### 3.3 Hero Section / Main Banner

The hero section contains the main heading, supporting description, CTA,
and large banner/slider image.

Allow admins to manage:

-   Main heading.
-   Supporting description.
-   CTA label and URL.
-   Hero images.
-   Image alternative text.
-   Slider items and their order.
-   Slider autoplay configuration, if the current implementation
    supports it.
-   Slider interval and visibility of navigation controls, if
    applicable.
-   Visibility of the hero section.

Each slider item should be independently editable.

### 3.4 Trending Articles Section

The screenshot contains a section titled "Our Trending Article" with
multiple article cards.

Build complete article content management:

-   Create an article.
-   Edit an article.
-   Delete an article.
-   Upload or replace the article thumbnail.
-   Set image alternative text.
-   Set article title.
-   Set article excerpt/description.
-   Set article body/content if the website supports an article detail
    page.
-   Configure the article URL or slug.
-   Set publication date.
-   Set author, if applicable.
-   Set category or tags, if applicable.
-   Set featured/trending status.
-   Set publication status: Draft or Published.
-   Reorder articles.
-   Hide or show an article on the public website.

The number of article cards must not be fixed to the number currently
visible in the screenshot. The public website should render the
available published articles according to the existing layout and any
configurable display limit.

### 3.5 FAQ / Questions Section

The screenshot contains an FAQ section with accordion-style items.

Allow admins to:

-   Create FAQ items.
-   Edit questions.
-   Edit answers.
-   Delete FAQ items.
-   Reorder FAQ items.
-   Enable or disable individual items.
-   Configure which FAQ item is expanded by default, if supported.
-   Configure section heading and description.
-   Hide or show the entire FAQ section.

FAQ content should support the formatting needed by the current public
design, while preventing unsafe HTML or script injection.

### 3.6 Footer

Allow admins to manage all footer content:

-   Brand logo.
-   Brand description.
-   Contact email and other contact information.
-   Company links.
-   Support links.
-   Newsletter section heading and description.
-   Newsletter input placeholder and button label.
-   Social media links and icons.
-   Copyright text.
-   Terms of Service and Privacy/Cookie Policy links.
-   Footer column titles and their menu items.
-   Visibility and order of footer elements.

Footer content must be dynamically rendered from CMS data.

### 3.7 Other Website Sections and Content

Do not limit the CMS to only the sections explicitly listed above.

Audit the complete public website and identify every user-visible
content element that an admin may reasonably need to update, including:

-   Section headings and subtitles.
-   Descriptions and paragraphs.
-   Images and image captions.
-   Buttons, labels, and CTA destinations.
-   Links.
-   Cards and repeated content.
-   Contact details.
-   Empty states or fallback content.
-   SEO metadata.

Create a content-management solution for these elements as well.

Do not make the CMS unnecessarily complicated by exposing purely
decorative implementation details that do not need content management.
Separate content configuration from code-level design and behavior.

## 4. Admin Dashboard Requirements

Create a dedicated and protected admin area.

Suggested route structure:

-   `/admin/login`
-   `/admin`
-   `/admin/website`
-   `/admin/navigation`
-   `/admin/hero`
-   `/admin/articles`
-   `/admin/faq`
-   `/admin/footer`
-   `/admin/settings`

Adapt these routes to the existing routing conventions.

### 4.1 Dashboard Overview

The dashboard should provide a clear overview of website content, such
as:

-   Total articles.
-   Published articles.
-   Draft articles.
-   Total FAQ items.
-   Active hero slides.
-   Quick links to content-management modules.
-   Recent content updates, if activity tracking is implemented.

Only show metrics that can be calculated from actual application data.

### 4.2 Admin Layout

Build a professional admin interface with:

-   Sidebar navigation.
-   Top navigation/header.
-   Main content area.
-   Clear page titles and descriptions.
-   Breadcrumbs where useful.
-   Responsive layout for desktop, tablet, and mobile.
-   Loading, empty, success, and error states.
-   Confirmation dialogs for destructive actions.
-   Toast or inline feedback after operations.

The admin interface should have its own visual system while remaining
consistent with the AgroB brand.

### 4.3 Content Editing Experience

Prioritize usability and efficient content editing.

Requirements:

-   Use clear forms with appropriate labels.
-   Show image previews before saving.
-   Support image replacement and removal.
-   Provide validation and meaningful error messages.
-   Provide a cancel action without accidentally losing data.
-   Warn users about unsaved changes when appropriate.
-   Support reordering repeated content through drag-and-drop or an
    accessible alternative.
-   Provide clear Draft, Published, Active, and Inactive status
    indicators where relevant.
-   Make delete operations explicit and require confirmation.

For long-form content, use an appropriate editor that matches the
existing project capabilities. Avoid introducing a heavy editor
dependency without justification.

## 5. Authentication and Authorization

The admin area must not be publicly accessible.

Implement or reuse the existing authentication system.

Minimum requirements:

-   Admin login.
-   Protected admin routes.
-   Server-side authorization for all admin APIs.
-   Secure password handling using the existing project's accepted
    security practices.
-   Session/token handling consistent with the current architecture.
-   Logout.
-   Appropriate handling of expired or invalid sessions.
-   Prevent unauthorized users from creating, updating, deleting, or
    publishing content.

Do not rely only on hiding admin UI elements. Every protected backend
operation must independently verify authorization.

If role-based access control already exists, integrate with it.
Otherwise, implement a minimal and secure admin authorization model
without unnecessarily expanding the scope.

Never hardcode production credentials or secrets.

## 6. Backend and API Requirements

Design the backend according to the existing architecture.

Create or extend the required content-management APIs for:

-   Global website settings.
-   Navigation items.
-   Hero slides.
-   Articles.
-   FAQ items.
-   Footer configuration.
-   Other identified content sections.

Expected capabilities:

-   List content.
-   Retrieve content by ID.
-   Create content.
-   Update content.
-   Delete content.
-   Change publication/visibility status.
-   Update display order.
-   Upload and remove media.

Use consistent request/response formats and existing project
error-handling conventions.

Important:

-   Validate all incoming data on the backend.
-   Enforce authorization on every mutation endpoint.
-   Use database transactions where multiple related changes must
    succeed together.
-   Prevent invalid or duplicate slugs where applicable.
-   Handle missing records and invalid IDs correctly.
-   Avoid exposing internal errors, secrets, or sensitive data to
    clients.
-   Add pagination and filtering for content collections when
    appropriate.
-   Avoid N+1 queries and unnecessary database calls.
-   Keep API behavior predictable and documented.

Do not create unnecessary endpoints if the existing API architecture
already provides a suitable pattern.

## 7. Database and Content Model

Design a maintainable data model based on the existing database and
ORM/query conventions.

Potential content entities include:

-   `website_settings`
-   `navigation_items`
-   `hero_slides`
-   `articles`
-   `faqs`
-   `footer_sections`
-   `footer_links`
-   `media_assets`

These are conceptual suggestions, not mandatory table names. Adjust them
to the existing project architecture.

Data-model requirements:

-   Use stable identifiers.
-   Store content separately from frontend presentation code.
-   Support display ordering.
-   Support visibility and publication status.
-   Store timestamps such as created and updated dates.
-   Add appropriate constraints and indexes.
-   Use migrations consistent with the existing project.
-   Define sensible deletion behavior and avoid orphaned records.
-   Do not store uploaded image binaries directly in relational database
    columns unless the existing architecture specifically requires it.
    Store media metadata and a storage reference instead.

Avoid creating one oversized JSON configuration table for every content
type if it would make validation, querying, relationships, and future
maintenance difficult.

Choose a normalized or appropriately structured model based on the
actual content requirements.

## 8. Media and Image Management

Images are an important part of the current AgroB website.

Build a reliable media-management flow:

-   Upload image files.
-   Preview images.
-   Replace images.
-   Remove unused images safely.
-   Store the resulting media URL or storage reference.
-   Store alternative text.
-   Validate file type and file size.
-   Prevent executable or unsafe file uploads.
-   Handle upload failures.
-   Ensure public images can be accessed by the frontend.

Inspect the current infrastructure before choosing local storage, object
storage, or an existing media provider.

Do not assume that a local filesystem is suitable for production
deployments.

If the project already integrates with cloud/object storage, reuse that
integration.

## 9. Public Website Integration

This is a critical requirement.

The public website must consume CMS-managed content dynamically.

Expected behavior:

1.  Admin updates content in the dashboard.
2.  Backend validates and persists the changes.
3.  Public website retrieves the updated content.
4.  The corresponding public section displays the new content.

Ensure that:

-   Published and active content is displayed publicly.
-   Draft and inactive content is not exposed publicly.
-   Admin changes do not require source-code edits.
-   The frontend handles missing or empty content gracefully.
-   Images use valid media references.
-   Existing public routes remain functional.
-   The current visual design is preserved.
-   Responsive behavior remains intact.

If caching, static generation, or server-side rendering is used,
implement an appropriate invalidation or revalidation strategy so
published changes become visible without requiring an unnecessary manual
redeployment.

Do not expose admin-only data through public APIs.

## 10. UI/UX and Design Direction

Use the supplied AgroB screenshot as the primary visual reference.

### Public Website

Preserve the existing design characteristics:

-   Dark navy/near-black background.
-   Green accent color.
-   Rounded content containers and cards.
-   Clean typography and clear visual hierarchy.
-   Large hero/banner imagery.
-   Article card grid.
-   Accordion-style FAQ.
-   Structured footer.
-   Responsive spacing and layout.

Do not redesign the public website just to accommodate the CMS.

Content should be editable without allowing admins to accidentally
destroy the established visual identity.

### Admin Dashboard

The dashboard should feel like a polished, production-ready CMS rather
than a generic CRUD generator.

Design direction:

-   Clean and modern.
-   Consistent spacing and typography.
-   Clear navigation hierarchy.
-   Strong readability.
-   Subtle borders and restrained shadows.
-   Thoughtful hover, focus, loading, and transition states.
-   No unnecessary gradients, excessive glassmorphism, or decorative
    effects.
-   Avoid generic "AI-generated dashboard" aesthetics.

Use the existing design system and component library where possible.

## 11. Preview and Publishing Workflow

Implement a sensible content lifecycle.

At minimum:

-   Draft: content is saved but not publicly visible.
-   Published: content is visible on the public website.
-   Inactive: content is hidden without deleting it, where applicable.

If practical within the existing architecture, provide a preview
capability so admins can inspect content before publishing.

Publishing and unpublishing must update public content visibility
correctly.

Do not expose draft content through public endpoints, even if someone
knows its ID or slug.

## 12. SEO and Accessibility

Where relevant, allow admins to manage:

-   Page title.
-   Meta description.
-   Slug.
-   Open Graph title.
-   Open Graph description.
-   Open Graph image.
-   Image alternative text.

Maintain:

-   Semantic HTML.
-   Accessible form labels.
-   Keyboard-accessible navigation and controls.
-   Appropriate heading hierarchy.
-   Useful focus states.
-   Accessible accordion behavior.
-   Descriptive button labels.

Do not sacrifice accessibility for visual effects.

## 13. Testing and Quality Requirements

Implement tests that match the project's existing testing conventions.

At minimum, verify:

### Authentication and Authorization

-   Unauthenticated users cannot access protected admin pages or APIs.
-   Non-admin users cannot mutate website content.
-   Authorized admins can perform permitted operations.

### Content Management

-   Admin can create, read, update, and delete each supported content
    type.
-   Validation rejects invalid input.
-   Display ordering works correctly.
-   Draft and inactive content are not publicly visible.
-   Published content appears on the public website.

### Media

-   Valid uploads are accepted.
-   Invalid file types and oversized files are rejected.
-   Upload and deletion failures are handled safely.

### Public Website

-   Existing sections render from CMS data.
-   Missing content does not crash the page.
-   Existing public navigation and routes continue to work.
-   Responsive layout remains functional.

Run the available linting, type checks, unit tests, integration tests,
and production build. Fix regressions introduced by the implementation.

Do not claim that a test passed unless it was actually executed and
passed.

## 14. Implementation Strategy

Work in the following phases.

### Phase 1: Repository Audit

-   Inspect the project structure.
-   Identify the current architecture and stack.
-   Map all public website sections.
-   Identify hardcoded content.
-   Review authentication, database, API, and media infrastructure.
-   Document the implementation approach.

### Phase 2: Data and Backend Foundation

-   Define content models.
-   Create database migrations.
-   Implement content APIs.
-   Implement authorization.
-   Implement media upload integration.
-   Add backend validation and error handling.

### Phase 3: Admin Dashboard

-   Build the admin layout.
-   Implement dashboard overview.
-   Implement global website settings.
-   Implement navigation management.
-   Implement hero management.
-   Implement article management.
-   Implement FAQ management.
-   Implement footer management.
-   Implement other content modules discovered during the repository
    audit.

### Phase 4: Public Website Integration

-   Replace hardcoded content with CMS data.
-   Connect each public section to the appropriate API/data source.
-   Implement loading and fallback states.
-   Implement cache invalidation/revalidation where necessary.
-   Preserve the existing design and responsive behavior.

### Phase 5: Verification

-   Test authentication and authorization.
-   Test CRUD operations.
-   Test media handling.
-   Test publication visibility.
-   Test public website rendering.
-   Run lint, type checks, tests, and production build.
-   Fix discovered regressions.

## 15. Definition of Done

The task is complete only when all applicable criteria below are
satisfied:

-   [ ] Admin can securely log in and log out.
-   [ ] Admin routes and APIs are protected.
-   [ ] Admin can manage global website settings.
-   [ ] Admin can manage header and navigation.
-   [ ] Admin can manage hero content and slider images.
-   [ ] Admin can manage all article cards and article content.
-   [ ] Admin can manage FAQ questions and answers.
-   [ ] Admin can manage footer content and links.
-   [ ] Admin can manage other relevant public content identified in the
    audit.
-   [ ] Admin can upload, preview, replace, and remove images.
-   [ ] Admin can reorder repeated content.
-   [ ] Admin can save drafts and publish/unpublish content.
-   [ ] Public website displays the CMS-managed content.
-   [ ] Public website retains its existing visual identity.
-   [ ] Published changes become visible without requiring a code change
    or redeployment.
-   [ ] Draft and inactive content remain hidden from public users.
-   [ ] Backend authorization and validation are enforced.
-   [ ] Relevant tests pass.
-   [ ] Production build succeeds.

## 16. Final Instructions to the AI Agent

Treat this as a real production feature, not a UI mockup or
demonstration.

Do not:

-   Build only a static admin dashboard.
-   Use mock data as the final implementation.
-   Leave CRUD buttons without working backend behavior.
-   Hardcode content that is supposed to be editable.
-   Store secrets in source code.
-   Expose unpublished content publicly.
-   Break the existing public website.
-   Rewrite unrelated modules without a clear need.
-   Add unnecessary dependencies.
-   Mark unfinished features as completed.

Prioritize correctness, maintainability, security, performance, and a
consistent user experience.

After implementation, provide a concise completion report containing:

1.  Repository architecture and existing stack discovered.
2.  Features implemented.
3.  Database tables/entities and migrations added or changed.
4.  API endpoints added or changed.
5.  Admin routes and modules created.
6.  Public website sections connected to CMS data.
7.  Media storage approach.
8.  Tests and build commands executed, including their actual results.
9.  Any remaining limitations or tasks requiring manual configuration.

**Final expected result:** AgroB becomes a fully customizable,
database-driven website where an authorized admin can manage the
website's content through a dedicated dashboard, while the public
website automatically reflects those changes and retains its established
design.


## 17. Mandatory Deployment Architecture: Cloudflare + Neon

The application must be designed and implemented for production deployment using:

- **Cloudflare Pages** for hosting and delivering the public website and Admin Dashboard frontend.
- **Cloudflare Workers** for backend API execution and server-side application logic.
- **Neon** as the managed PostgreSQL database.

This deployment target is mandatory. Do not design the final application around a traditional always-on Node.js server, a local PostgreSQL instance, or a VPS unless a clearly documented technical limitation makes it unavoidable.

### 17.1 Target Architecture

Use the following logical architecture:

```text
Users / Admin
     |
     v
Cloudflare Pages
(Public Website + Admin Dashboard)
     |
     | HTTPS API requests
     v
Cloudflare Workers
(Backend API + Business Logic + Authorization)
     |
     | Neon-compatible serverless database connection
     v
Neon PostgreSQL
(Persistent Application Data)
```

The exact project structure and integration method must follow the existing repository and the selected framework's supported Cloudflare deployment model.

### 17.2 Cloudflare Pages Requirements

Deploy the frontend to Cloudflare Pages.

Requirements:

- Build and deploy the public website and Admin Dashboard using the existing frontend framework.
- Configure the correct build command and output directory based on the actual project.
- Configure environment-specific API base URLs.
- Ensure client-side routing works correctly after direct navigation or page refresh.
- Ensure public pages and admin routes work on the deployed domain.
- Configure custom domains and HTTPS when domain information is available.
- Do not expose server-side secrets in frontend environment variables.
- Keep preview/staging and production configuration separate where practical.

If the chosen frontend framework requires a Cloudflare adapter or specific build configuration, install and configure the compatible adapter.

### 17.3 Cloudflare Workers Requirements

Deploy backend API and server-side logic to Cloudflare Workers.

Requirements:

- Use APIs and runtime features supported by the Cloudflare Workers runtime.
- Configure the required Worker entry point and deployment settings.
- Use `wrangler` and a suitable `wrangler.toml` or `wrangler.jsonc` configuration according to current project conventions.
- Define routes and API base paths consistently.
- Implement CORS correctly for the deployed frontend origins.
- Validate request payloads and enforce authentication/authorization in the Worker.
- Handle errors without leaking secrets or internal implementation details.
- Use Worker bindings and environment configuration appropriately.
- Avoid relying on unsupported Node.js APIs or traditional server capabilities.
- Avoid assumptions about persistent local filesystem access or long-lived in-memory state.
- Do not store application state in Worker memory because Worker instances are not durable application storage.

If the existing backend framework cannot run natively in Workers, do not blindly port it. Evaluate a compatible approach and document the required changes before implementation. Preserve business logic and API contracts wherever possible.

### 17.4 Neon PostgreSQL Requirements

Use Neon as the application's PostgreSQL database.

Requirements:

- Provision and configure Neon as the persistent database provider.
- Use PostgreSQL-compatible schemas, constraints, indexes, and migrations.
- Connect from Cloudflare Workers using a Neon-supported serverless connection method and driver compatible with the selected runtime.
- Prefer Neon serverless HTTP or another officially supported connection approach suitable for Workers.
- Use a pooled connection strategy where appropriate.
- Do not assume traditional persistent TCP connections are available in the Workers runtime.
- Keep database credentials and connection strings in secure environment configuration.
- Never commit production database credentials to Git.
- Separate development/staging and production database configuration.
- Use the project's existing ORM or query layer only if it supports the selected Cloudflare runtime and Neon connection method.
- If the existing ORM or driver is incompatible, choose a compatible alternative and explain the trade-offs before replacing it.
- Implement database migrations as a repeatable deployment process.
- Do not rely on manually editing the production database schema.
- Ensure indexes and query patterns are appropriate for the CMS content workload.
- Handle database connection errors and transient failures safely.

Use Neon branching where useful to isolate development, preview, and production database environments. Do not let preview deployments accidentally write to production data.

### 17.5 Media Storage

Do not store uploaded images as permanent files inside the Cloudflare Worker runtime.

Evaluate **Cloudflare R2** as the preferred object-storage option for CMS media assets.

If R2 is used:

- Store image files in R2.
- Store the object key, public URL or delivery reference, alternative text, MIME type, size, and relevant metadata in Neon.
- Configure safe public image delivery using an appropriate custom domain or controlled delivery mechanism.
- Validate upload type and size.
- Prevent unauthorized uploads and deletion.
- Avoid deleting an asset while it is still referenced by published content.
- Define a safe cleanup strategy for unused assets.
- Keep R2 credentials/bindings and configuration out of public frontend code.

R2 is an optional supporting service, but the final media-storage approach must be production-compatible with Cloudflare Workers.

### 17.6 Secrets and Environment Configuration

Define and document the environment variables and bindings required by each deployment target.

Examples of configuration categories:

**Cloudflare Pages**
- Public API base URL.
- Public website configuration that is safe to expose.
- Other frontend build-time variables required by the existing framework.

**Cloudflare Workers**
- Neon database connection configuration.
- Authentication/session secrets.
- Allowed frontend origins.
- Media storage bindings and configuration, if R2 is used.
- Other server-side integration secrets.

Rules:

- Use Cloudflare secrets or secure environment configuration for sensitive values.
- Never place database URLs, passwords, signing keys, or private API credentials in frontend variables.
- Provide an `.env.example` containing placeholders only.
- Do not commit `.env` files containing real secrets.
- Document which values are build-time variables and which are runtime bindings.
- Ensure local development can use separate credentials from production.

### 17.7 Deployment and CI/CD

Prepare a repeatable deployment workflow.

Requirements:

- Document local development setup.
- Document frontend build and deployment.
- Document Worker build and deployment.
- Document Neon database setup and migrations.
- Configure required Cloudflare project settings.
- Provide deployment scripts where useful.
- Use Git-based deployment or GitHub Actions where appropriate to the existing repository.
- Ensure production deployment does not accidentally run destructive database operations.
- Run required tests and build checks before deployment.
- Keep staging/preview and production configuration isolated.

Do not assume that deployment has succeeded simply because configuration files were created. Verify deployment using the available tools and actual deployment results. If credentials or account access are unavailable, provide exact manual deployment instructions and clearly state what remains unverified.

### 17.8 Cloudflare and Neon Compatibility Verification

Before finalizing the implementation, verify compatibility between:

- The frontend framework and Cloudflare Pages.
- The backend framework and Cloudflare Workers.
- The database driver/ORM and Neon.
- The authentication/session strategy and the Workers runtime.
- The media upload flow and Cloudflare storage.
- The build process and deployment configuration.

Do not add an incompatible dependency and attempt to work around it with unsupported runtime APIs.

Document any architectural changes required to make the existing application compatible with this deployment target.

## 18. Additional Deployment Definition of Done

The deployment portion is complete only when the applicable criteria below are satisfied:

- [ ] Frontend has a valid Cloudflare Pages build configuration.
- [ ] Backend has a valid Cloudflare Workers configuration.
- [ ] Backend database access uses a Neon-compatible connection method.
- [ ] Neon PostgreSQL schema and migrations are defined.
- [ ] Database secrets are not exposed to the frontend or committed to Git.
- [ ] Development and production configuration are separated.
- [ ] Media storage uses a production-compatible solution.
- [ ] Public frontend can communicate with the deployed Worker API.
- [ ] CORS and authentication work with the deployed domains.
- [ ] Client-side routes work on direct navigation and refresh.
- [ ] Deployment instructions are documented.
- [ ] Actual deployment is verified, or remaining manual deployment steps are explicitly documented.

