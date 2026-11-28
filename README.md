# Bookie

A social reading tracker that follows you across Quiver channels. Search books
via Literal and Google Books, shelve them (Want to Read / Reading / Read / Haven't
Finished), rate and review them, keep private notes, browse other members'
public shelves, choose between detailed shelf cards and a cover grid, and open
the same library wherever Bookie is installed.

## Data model

Shelves, immutable shelf activity, reviews, and notes are **member-scoped**, so
each person has one source-of-truth library across the whole Quiver instance.
A minimal **quiver-scoped** projection publishes each member's book, shelf
status, and reading progress for the Users tab; it never includes reviews,
private notes, or shelf-transition history. Activity records every move between
shelves, along with initial shelving and removal, so repeated reading attempts
remain available for future statistics. Notes are stored separately from
reviews and are never included in chat shares. Cached book metadata is
**quiver-scoped** and reused by those personal libraries.
Channel-scoped settings remain local because chat links must point back to the
current channel's Bookie panel. Shelf display preferences are member-scoped so
they follow each reader across channels and are editable from Bookie's global
Settings tab. The migrations in `src/migrations/` remove the old channel
identity fields while preserving each member's existing `handle`. See
`src/backend/schema.ts`.

## Book search

`searchBooks` (`src/backend/functions.ts`) is a server-side action that
calls literal.club's GraphQL API (`searchBookV2`) with a bearer token
from the required `LITERAL_TOKEN` env var (`scope: "server"`, never
exposed to the iframe) when Google Books is unavailable or has no matching
results. Google Books is searched first and returns results in relevance order,
using the optional server-side `GOOGLE_BOOKS_API_KEY` for authenticated requests
and project quota.
Google Books volume IDs are prefixed with `google-books:` in the existing
`literalId` field. Search results are ephemeral; a book is only
cached into the `books` table when a member opens its detail page, via
`cacheBookDetails`, or adds it directly to a shelf, via `addToShelf`.

## Chrome extension

The Manifest V3 extension in `extension/` extracts metadata from Amazon,
Goodreads, The StoryGraph, Literal, Barnes & Noble, Bookshop.org, Kobo, Google
Books, Waterstones, AbeBooks, and other pages with compatible structured
metadata. It sends those hints to Bookie’s quiver-wide public route. Configure
it from the channel app’s **Extension** tab, which supplies the endpoint and
creates a revocable member-specific token. The tab also serves a pre-built ZIP
containing the extension’s runtime files, so installation does not require a
source checkout.

The public route stores only a SHA-256 token hash and resolves page metadata
against literal.club server-side. Because anonymous routes cannot enter a
member’s private database scope, it queues a minimal addressed book reference;
the authenticated Bookie UI claims that reference through the same shelving
logic as `addToShelf`. See `extension/README.md` for unpacked installation and
testing instructions.

## Surfaces

- `channel` iframe (`src/app.tsx`) — Discover (search + add), Shelves
  (browse/filter your global library), Users (browse members and their public
  shelves), Extension setup, Book detail (shelf status, activity history,
  progress, private notes, rating/review).
- `global` iframe (`src/global.tsx`) — member-wide shelf display settings.
- `/book <title>` slash command — quick search that posts a book card
  to chat without opening the panel.

## Moving a library between Quivers

Open Bookie's global **Settings** entrypoint in the source Quiver and choose
**Download my library**. In the destination Quiver, open Bookie Settings and
select the downloaded JSON file, then choose **Import into my library**.
Keep the file private: it contains reviews and private notes. The export
includes current shelves, progress and reading dates, past shelf transitions
(including removed books), reviews, and notes. It does not include channel
settings, extension credentials, or other members' public shelves.

Import matches books by their literal.club ID, since database IDs differ
between Quivers. It adds missing shelf entries, reviews, and notes without
replacing existing destination values; historical transitions are merged
without duplicating them when the same file is imported again. Large imports
are sent in batches, so retrying the file after an interruption is safe.
