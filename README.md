# DateDeck

# Team Members

- Rychen Jones
- Riley Cluff
- Gabriel Wargha
- Talmage Trebilcock

# Software Description

DateDeck is a full-stack application designed to improve the dating scene in Rexburg, ID. With students going on frequent dates, coming up with new and interesting ideas can become difficult, often leading to repetitive dates or simply "hanging out." DateDeck addresses this problem by providing an extensive database of date ideas in and around Rexburg that can be filtered by factors such as location and price to help users plan the perfect date night.

DateDeck shows date ideas one at a time, like a deck of cards: swipe right to **save** an idea, swipe left to **hide** it. The DateDeck database is continuously expanding, allowing users to submit their own date ideas and contribute new recommendations to the community.

# Architecture

| Layer           | Choice                                                                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Language        | JavaScript (`.jsx`), HTML, CSS                                                                                                               |
| Frontend        | React 19 (function components and hooks), built with Vite                                                                                    |
| Styling         | Plain CSS with design-token variables (see [`docs/STYLE_GUIDE.md`](docs/STYLE_GUIDE.md)); no CSS framework                                   |
| Backend         | PocketBase (REST API, file storage, and sign-in in sprint 3), using the `pocketbase` JavaScript SDK                                          |
| Data storage    | PocketBase SQLite database: `dates` collection for ideas, `favorites` and `users` for accounts; schema committed in `backend/pb_migrations/` |
| Browser storage | `localStorage` (`datedeck.swipes`) for saved and hidden ideas until accounts arrive in sprint 3                                              |
| Testing         | Vitest and React Testing Library (PocketBase is mocked)                                                                                      |
| Code quality    | ESLint and Prettier                                                                                                                          |
| Hosting         | Netlify (frontend) and AWS (PocketBase)                                                                                                      |
| Project tools   | GitHub (code, pull requests to a protected `main`), Trello (sprint board), Discord (team chat)                                               |

```
datedeck/
├── frontend/   React + Vite app (components/, hooks/, pages/, lib/pocketbase.js, styles/)
├── backend/    PocketBase (pb_migrations/, pb_hooks/)
└── docs/       STYLE_GUIDE.md and design notes
```

# Software Features

- [x] Browse date ideas one at a time, like a deck of cards
- [x] Swipe right to save (like) an idea and left to hide it, by dragging with a mouse or finger, with the keyboard, or with buttons
- [x] Undo the last swipe and shuffle the deck
- [x] Open an idea's details: photo, description, place, address, price, duration and an Open in Maps link
- [x] Filter ideas by location area, price and category, and search them by title, description or place
- [x] Browse all ideas in a grid
- [x] Liked and Hidden lists, with buttons to remove or bring back an idea
- [x] Mark a liked idea as a date you went on
- [x] Add a new date idea with a form (signed-in users)
- [x] Sign up and sign in
- [x] 30 real Rexburg date ideas with photos
- [x] Mobile-friendly layout
- [x] Friendly screens when you're offline or a page isn't found
- [x] Live online: the React app on Netlify and PocketBase on a cloud server
- [ ] "Pick one for us" from your saved idea
- [x] AI search: describe the date you want and get up to 3 matching ideas (only for allowed accounts)

# AI search (DD-19)

The AI search runs in `backend/pb_hooks/ask_ai.pb.js`, so the Anthropic API key stays on the server. It is off for everyone except the accounts in the `ASK_AI_ALLOWED_EMAILS` server setting, a comma-separated list of emails. Everyone else does not see the search box, and the server rejects their requests. Each allowed person gets 10 questions an hour, and everyone together 300 a day. It uses `claude-haiku-5-5`.

**Never put the key in the code, in a commit, in `pb_hooks`, in `frontend/.env`, or in a `VITE_` variable.** Without a key, the rest of the app works and the search says it is not available.

- **On your computer (optional):** use your own key, not a teammate's. Run `read -s ANTHROPIC_API_KEY && export ANTHROPIC_API_KEY`, paste the key (it stays hidden), press Enter, then run `ASK_AI_ALLOWED_EMAILS="you@example.com" ./pocketbase serve` in that terminal, using the email of your DateDeck account.
- **On the live server:** copy `ask_ai.pb.js` and `ask_ai_lib.js` into the `pb_hooks/` folder next to the `pocketbase` binary, set `ANTHROPIC_API_KEY` and `ASK_AI_ALLOWED_EMAILS` as environment variables for the PocketBase service (for example with `sudo systemctl edit pocketbase`), then restart it. Use a key made only for DateDeck, with a low monthly spend limit.

# Team Communication

- **Discord** for day-to-day chat and questions
- **Trello** board for sprint stories and who owns each one
- **GitHub** pull requests for code review; a teammate reviews every pull request before it is merged into `main`
- Team meetings are led by Riley Cluff

# Team Responsibilities

| Team member        | Development track              | Team role                                 |
| ------------------ | ------------------------------ | ----------------------------------------- |
| Rychen Jones       | PocketBase and data            | GitHub management, submitting assignments |
| Riley Cluff        | Deck and swiping               | Conducting meetings                       |
| Gabriel Wargha     | Forms, filters and React setup | Team assignment list                      |
| Talmage Trebilcock | Design, lists and quality      | Documentation, presentations              |

# Reflections

### What the team learned

- How to build a full-stack app with React on the front end and PocketBase for the database, file storage and sign-in.
- How to work as a team on one GitHub repo: a branch per story, pull requests and a teammate's review before anything reaches `main`.
- How to split work into small stories with clear acceptance criteria, so everyone knows when a story is done.
- How to use AI to code.

### What can be improved

- Merge `main` into our branches more often and keep pull requests small, so we spend less time fixing merge conflicts.
- Plan setup work like hosting and the cloud database earlier, instead of leaving it for the end of the project.
- Estimate stories more carefully, so planned features don't slip into the next sprint.
- Agree on naming for branches and commit messages from day one and stick to it.

### Future plans for this project

- Keep saved, hidden and done ideas in each user's account, so they follow you to any device.
- Add "Pick one for us" to choose a date at random from your saved ideas.
- Let people edit and remove their own ideas, and add an approval step before new ideas go live.
- Finish an accessibility and polish pass, and grow the list of Rexburg date ideas with help from users.
