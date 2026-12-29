# Notes for Claude

The website of the AoW 4 Evolved mod. **Read [EVOLVED.md](EVOLVED.md) before changing something**: its Rules, How a page works, and the
part on the menu you work on.

- Never edit by hand what a script writes: `Data/EN`, `Data/GEN`, `HTML/Changes.html`, `Style/tmlicons.css`, `Icons/TML`. Fix the script in
  the `aow4_diff_tools` repository (its `CLAUDE.md` says which), run it, and read the `git diff`.
- Data comes from the game with the mod, as released. Don't type game data into a page, and ask before removing a list the
  maintainer keeps.
- Check a change in a browser: pages need a server on the parent folder (`/evolved/...`). Look at every page that shares the code you
  changed, Search and tooltips included, and at a phone's width.
- Sizes, gaps and icon places were tuned with the maintainer: change only what was asked.
- Commit to `main`; push only when asked, together with aow4_diff_tools. This repository is public: no personal details.
- Keep the notes short: how it works now, rules and traps. What changed and why belongs in the commit message.
