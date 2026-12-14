# Gila

Gila ("God I Love Applications") is a job application tracker built with React, Vite and Parse on Back4App.

Live version: https://applicationmanagementapp.netlify.app

## How to run it

1. Install Node.js (version 20 or newer), clone the repository and switch to the branch `develop`.
2. Run `npm install`.
3. Copy `.env.example` to a new file named `.env` and fill in the Back4App app ID and JavaScript key. The `.env` file is deliberately not committed.
4. Run `npm run dev` and open the address it prints (http://localhost:5173).

## Where things are

- `src/pages` holds the two screens behind the routes (log in or sign up, and the dashboard).
- `src/components` holds the parts of the dashboard (application form, detail view, lists, share card, settings, confirmation, toast).
- `src/services` holds everything that talks to Parse, one file per class.
- `src/utilities/reminders.js` calculates the reminders.
- `backend/cloud/main.js` is the code that runs on the server (the beforeSave check on ListMember). It is deployed with the Back4App command line tool.