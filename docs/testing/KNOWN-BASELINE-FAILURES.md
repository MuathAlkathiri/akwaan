# Known baseline failures

The tests that fail on `main` are listed by name in `.github/known-failures/`, one
file per suite, and every pull request is compared with those lists. `TESTING.md`,
"Tests on GitHub", says how to read the result.

A listed test still runs, unless its list says that it is skipped on purpose. None had
its expectations relaxed.

## Rules for the lists

- A failure may only be listed after it has been reproduced on an unchanged tree.
- If a listed failure changes shape (different test, different assertion), treat it
  as a new regression and investigate before updating the list.
- Deleting a line requires the test to pass, not the test to be removed.
