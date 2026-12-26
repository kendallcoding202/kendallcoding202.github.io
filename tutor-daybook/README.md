# Tutor Daybook

A free web app for one tutor: who is coming today, what each student is working on, practice sheets with answers, and messages home. It is made for a phone and works with no internet.

- **Students' details stay on the tutor's phone.** There is no server and no account. The page's security policy blocks it from sending anything to another site. Never put real students in this repository.
- `practice.js` makes the maths questions. A sheet number such as TA-482 always gives the same questions, so changing a question maker changes the answers to sheets already handed out.
- `content.js` holds the reading passages, spelling words, writing starters, Cook Islands Māori cards and school term dates, with their sources.
- `app.js` draws the screens and keeps the records.
- **After any change, raise `VERSION` in `sw.js`.** Phones keep the old copy until it changes.

Check the answers: `node tutor-daybook/tests/practice.test.js`
